"""Pre-render blurred layers so the battles never re-blur them while they move.

1. The oni battle's smoke banks with their CSS blur already applied. Each image
   reproduces one .oni-smoke-wisp exactly as oniBattle.css drew it (three
   radial-gradients in premultiplied sRGB, border-radius: 45%, then filter: blur,
   and brightness for the dark bank), at a typical phone battle screen. The stage
   stretches it with the element, like the magic show's bank.
2. American Boy's counter punch: the shadow and glow that
   filter: drop-shadow(0 5px 2px #331a19) drop-shadow(0 0 26px #faba4744)
   cast around his body and his punching arm, as two shadow-only layers per side.
   The arm layer turns with the arm, under the body art, so the moving arm no
   longer re-runs both drop-shadows every frame. The page stretches the layers
   with the fighter, so they are drawn for a few fighter widths and the page
   uses the nearest; their boxes go to american-boy-shadows.json.

  python3 tools/make_oni_smoke.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, shift

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'oni-smoke'
# Battle screen (CSS px) the banks are drawn for; each bank is 180% of its width.
SCREEN = (390, 740)
# The blur leaves no detail finer than ~15 CSS px, so half a pixel per CSS px is plenty.
OUT_SCALE = .5


def rgba(color):
    if color == 'transparent':
        return (0.0, 0.0, 0.0, 0.0)
    h = color.lstrip('#')
    if len(h) in (3, 4):
        h = ''.join(c * 2 for c in h)
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def gradient(t, stops):
    """CSS color stops, interpolated in premultiplied sRGB. Returns premultiplied RGBA."""
    pre = [(pos, np.array([c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]])) for pos, c in stops]
    out = np.zeros(t.shape + (4,))
    out[...] = pre[0][1]
    for (p0, c0), (p1, c1) in zip(pre, pre[1:]):
        w = np.clip((t - p0) / (p1 - p0), 0, 1)[..., None]
        out = np.where((t >= p0)[..., None], c0 + (c1 - c0) * w, out)
    out[t >= pre[-1][0]] = pre[-1][1]
    return out


def ellipse_rect_mask(xs, ys, w, h, rx, ry, step_x, step_y, ss=4):
    """Coverage of a [0,w]x[0,h] box whose four corners are elliptical arcs (rx, ry), supersampled."""
    acc = np.zeros(np.broadcast(xs, ys).shape)
    for i in range(ss):
        for j in range(ss):
            x = xs + ((i + .5) / ss - .5) * step_x
            y = ys + ((j + .5) / ss - .5) * step_y
            inside = (x >= 0) & (x <= w) & (y >= 0) & (y <= h)
            # Distance into the nearest corner box, measured from the arc's centre.
            dx = np.maximum(np.maximum(rx - x, x - (w - rx)), 0) / rx
            dy = np.maximum(np.maximum(ry - y, y - (h - ry)), 0) / ry
            acc += inside & (dx * dx + dy * dy <= 1)
    return acc / (ss * ss)


# CSS lists the topmost layer first; these are bottom to top.
WISP_LAYERS = [
    ((.77, .58), [(0, rgba('#ddd')), (.18, rgba('#ccc7')), (.39, rgba('transparent'))]),
    ((.47, .38), [(0, rgba('#f5f5f5d9')), (.17, rgba('#d5d5d580')), (.41, rgba('transparent'))]),
    ((.19, .62), [(0, rgba('#eee')), (.16, rgba('#ddd9')), (.38, rgba('transparent'))]),
]


def render_wisp(w, h, blur, brightness=1.0):
    pad = 3 * blur
    ext_x, ext_y = w + 2 * pad, h + 2 * pad
    out_x, out_y = round(ext_x * OUT_SCALE), round(ext_y * OUT_SCALE)
    n_x, n_y = out_x * 2, out_y * 2  # render at ~1 sample per CSS px, then halve
    step_x, step_y = ext_x / n_x, ext_y / n_y
    xs = (np.arange(n_x)[None, :] + .5) * step_x - pad
    ys = (np.arange(n_y)[:, None] + .5) * step_y - pad
    image = np.zeros((n_y, n_x, 4))
    for (fx, fy), stops in WISP_LAYERS:
        cx, cy = fx * w, fy * h
        # ellipse farthest-corner: farthest-side aspect ratio, scaled through the farthest corner
        rx, ry = max(cx, w - cx) * np.sqrt(2), max(cy, h - cy) * np.sqrt(2)
        layer = gradient(np.sqrt(((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2), stops)
        image = layer + image * (1 - layer[..., 3:4])
    image *= ellipse_rect_mask(xs, ys, w, h, .45 * w, .45 * h, step_x, step_y)[..., None]
    image = np.stack([gaussian_filter(image[..., k], (blur / step_y, blur / step_x), mode='constant', cval=0) for k in range(4)], -1)
    image = image.reshape(out_y, 2, out_x, 2, 4).mean(axis=(1, 3))
    a = image[..., 3:4]
    rgb = np.where(a > 1e-6, image[..., :3] / np.maximum(a, 1e-6), 0) * brightness
    out = np.concatenate([rgb, a], -1)
    return Image.fromarray(np.clip(np.round(out * 255), 0, 255).astype(np.uint8), 'RGBA'), pad


# name: (height as a share of the screen, blur, brightness), as in oniBattle.css
WISPS = {
    'far': (.30, 15, 1.0),
    'dark': (.30, 20, .22),
    'front': (.24, 15, 1.0),
    'low': (.20, 15, 1.0),
    'commands': (.19, 15, 1.0),
}

ROOT = Path(__file__).resolve().parent.parent
# The fighter is min(72vw, 46dvh, 420px) wide (about 250-310px on phones held upright, up to 420px on
# desktops and tablets) and 43dvh on landscape phones (about 130-215px). Shadows are drawn for these
# widths (CSS px), each with its own downscale (art px per image px), about 1-1.5 image px per CSS px.
# Compared in Chrome with the live drop-shadows, a set stretched up to 1.4x stays as close as at its
# own width, while shrinking it widens the gap, so each set sits near the low end of its range.
FIGHTERS = {150: 5, 270: 3, 360: 3}
# Arm cut-outs in AmericanBoyCounterAttack.tsx (the same paths, in the 1086x1449 art).
ARMS = {
    'left': [(0, 380), (240, 380), (240, 546), (312, 553), (344, 601), (348, 755), (0, 755)],
    'right': [(1086, 404), (870, 404), (870, 567), (795, 579), (778, 628), (773, 774), (1086, 774)],
}


def american_boy_shadows(fighter, scale):
    art = np.asarray(Image.open(ROOT / 'src' / 'assets' / 'american-boy.png').convert('RGBA')).astype(float) / 255
    h, w = art.shape[:2]
    k = w / fighter  # art px per CSS px
    pad = int(np.ceil(3 * 26 * k / scale)) * scale
    alpha = np.zeros((h + 2 * pad, w + 2 * pad))
    alpha[pad:pad + h, pad:pad + w] = art[..., 3]
    dark, glow = rgba('#331a19'), rgba('#faba4744')
    boxes = {}
    for side, points in ARMS.items():
        ss = 4
        mask = Image.new('L', ((w + 2 * pad) * ss, (h + 2 * pad) * ss), 0)
        ImageDraw.Draw(mask).polygon([((x + pad) * ss, (y + pad) * ss) for x, y in points], fill=255)
        arm = np.asarray(mask).astype(float).reshape(h + 2 * pad, ss, w + 2 * pad, ss).mean(axis=(1, 3)) / 255
        boxes[side] = {}
        for part, a in (('body', alpha * (1 - arm)), ('arm', alpha * arm)):
            # drop-shadow(0 5px 2px #331a19), then drop-shadow(0 0 26px #faba4744) of that result.
            s_alpha = gaussian_filter(shift(a, (5 * k, 0), order=1, mode='constant'), 2 * k) * dark[3]
            g_alpha = gaussian_filter(a + s_alpha * (1 - a), 26 * k) * glow[3]
            # Shadow-only layer: the dark shadow over the glow (the art itself is drawn on top by the page).
            out_a = s_alpha + g_alpha * (1 - s_alpha)
            pre = np.stack([dark[c] * s_alpha + glow[c] * g_alpha * (1 - s_alpha) for c in range(3)] + [out_a], -1)
            ys, xs = np.nonzero(out_a * 255 >= .5)
            y0, x0 = ys.min() // scale * scale, xs.min() // scale * scale
            y1, x1 = -(-(ys.max() + 1) // scale) * scale, -(-(xs.max() + 1) // scale) * scale
            crop = pre[y0:y1, x0:x1]
            crop = crop.reshape(crop.shape[0] // scale, scale, crop.shape[1] // scale, scale, 4).mean(axis=(1, 3))
            ca = crop[..., 3:4]
            rgb = np.where(ca > 1e-6, crop[..., :3] / np.maximum(ca, 1e-6), 0)
            image = Image.fromarray(np.clip(np.round(np.concatenate([rgb, ca], -1) * 255), 0, 255).astype(np.uint8), 'RGBA')
            name = f'american-boy-{fighter}-{side}-{part}-shadow.webp'
            image.save(OUT / name, 'WEBP', lossless=True, method=6)
            # Placement in the art box, as percentages (left, top, width, height).
            boxes[side][part] = [round(float(v), 3) for v in ((x0 - pad) / w * 100, (y0 - pad) / h * 100, (x1 - x0) / w * 100, (y1 - y0) / h * 100)]
            print(name, image.size, 'box %', boxes[side][part])
    return boxes


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    boxes = {str(fighter): american_boy_shadows(fighter, scale) for fighter, scale in FIGHTERS.items()}
    (OUT / 'american-boy-shadows.json').write_text(json.dumps(boxes, separators=(',', ':')) + '\n')
    w = 1.8 * SCREEN[0]
    for name, (share, blur, brightness) in WISPS.items():
        h = share * SCREEN[1]
        image, pad = render_wisp(w, h, blur, brightness)
        image.save(OUT / f'wisp-{name}.webp', 'WEBP', lossless=True, method=6)
        # The ::before inset that maps the padded image back onto the element box.
        print(f'wisp-{name}.webp', image.size, f'inset: {-pad / h * 100:.3f}% {-pad / w * 100:.3f}%')
