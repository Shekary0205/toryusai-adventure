"""Pre-render the great-dragon battle's soft shadows, glows, smoke and searchlight beam.

Each image reproduces what a CSS filter used to compute every frame (drop-shadow /
blur on moving elements), so the battle can show a still image that only moves
with transform instead. Browsers treat drop-shadow()'s third length as the
Gaussian standard deviation, and blur() likewise.

  python3 tools/make_dragon_assets.py

Prints the margins that dragonStory.css / dragonBattle.css / dragonRuins.css use
to line each image up with the element it decorates.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, shift as nd_shift

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'assets' / 'dragon-fx'
STANDING = ROOT / 'src' / 'assets' / 'gyoretsu-dragon-standing.png'
FLIGHT = ROOT / 'src' / 'assets' / 'gyoretsu-dragon-flight.png'
EPS = .5 / 255  # alpha below half a step is invisible after 8-bit output


def rgba(hex_color):
    h = hex_color.lstrip('#')
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return np.array([int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255]), a


def blur(a, sigma):
    return gaussian_filter(a, sigma, mode='constant', cval=0)


def layer(alpha, color, opacity):
    """Premultiplied RGBA of a flat color under an alpha mask."""
    c, a = color if isinstance(color, tuple) else rgba(color)
    al = alpha * a * opacity
    return np.concatenate([c[None, None, :] * al[..., None], al[..., None]], -1)


def over(top, bottom):
    return top + bottom * (1 - top[..., 3:4])


def crop_box(images, symmetric_x=True):
    a = np.maximum.reduce([im[..., 3] for im in images])
    ys, xs = np.where(a >= EPS)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if symmetric_x:
        w = a.shape[1]
        side = min(x0, w - x1)
        x0, x1 = side, w - side
    return y0, y1, x0, x1


def save(image, name):
    a = image[..., 3:4]
    rgb = np.where(a > 1e-6, image[..., :3] / np.maximum(a, 1e-6), 0)
    out = np.clip(np.round(np.concatenate([rgb, a], -1) * 255), 0, 255).astype(np.uint8)
    path = OUT / name
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', lossless=True, method=6)
    edge = max(out[0, :, 3].max(), out[-1, :, 3].max(), out[:, 0, 3].max(), out[:, -1, 3].max())
    print(f'{name}: {out.shape[1]}x{out.shape[0]} {path.stat().st_size}B edge-alpha {edge}')


def art_alpha(path, width, height, pad_x, pad_top, pad_bottom):
    """The artwork's coverage resampled to the frame, inside transparent padding."""
    src = Image.open(path).getchannel('A').resize((width, height), Image.BOX)
    a = np.zeros((pad_top + height + pad_bottom, pad_x * 2 + width))
    a[pad_top:pad_top + height, pad_x:pad_x + width] = np.asarray(src, float) / 255
    return a


def enemy(k, scale=.5):
    """Underlays for the battle portrait. Frame = the fitted 3:4 image, 3k x 4k CSS px."""
    fw, fh = round(3 * k * scale), round(4 * k * scale)
    pad = round(170 * scale)
    a = art_alpha(STANDING, fw, fh, pad, pad, pad)
    s = scale
    # .battle-enemy: drop-shadow(0 12px 16px #020c1599)
    shade = layer(nd_shift(blur(a, 16 * s), (12 * s, 0), order=1, cval=0), '#020c1599', 1)
    # trusted: drop-shadow(0 0 22px #f1dc8a2e) drop-shadow(0 12px 16px #020c1599); the second one also shadows the glow.
    gold = layer(blur(a, 22 * s), '#f1dc8a2e', 1)
    lit = a + gold[..., 3] * (1 - a)
    trust = over(gold, layer(nd_shift(blur(lit, 16 * s), (12 * s, 0), order=1, cval=0), '#020c1599', 1))
    # casting: drop-shadow(0 0 20px #b3ffe2bb) brightness(1.25); the image itself gets brightness() in CSS.
    cyan, cyan_a = rgba('#b3ffe2bb')
    cast = layer(blur(a, 20 * s), (np.minimum(cyan * 1.25, 1), cyan_a), 1)
    y0, y1, x0, x1 = crop_box([shade, trust, cast])
    for image, name in ((shade, 'shadow'), (trust, 'trust'), (cast, 'cast')):
        save(image[y0:y1, x0:x1], f'enemy-{name}-{k}.webp')
    mx, mt, mb = (pad - x0) / fw, (pad - y0) / fh, (y1 - pad - fh) / fh
    print(f'enemy {k}: --fx-mx {mx:.4f} --fx-mt {mt:.4f} --fx-mb {mb:.4f}',
          *(f'o{round(f * 100)} {(f + mt) / (1 + mt + mb) * 100:.3f}% + {12 * f - 6:.1f}px' for f in (.8, .85)))


def flight(width, scale=1.0):
    """Rim and glow under the breath silhouette: brightness(0) drop-shadow(0 0 2px #d6ffe7) drop-shadow(0 0 12px #64cbb1aa)."""
    fw, fh = round(width * scale), round(width / 3 * scale)
    pad = round(60 * scale)
    a = art_alpha(FLIGHT, fw, fh, pad, pad, pad)
    rim = layer(blur(a, 2 * scale), '#d6ffe7', 1)
    body = a + rim[..., 3] * (1 - a)
    glow = over(rim, layer(blur(body, 12 * scale), '#64cbb1aa', 1))
    y0, y1, x0, x1 = crop_box([glow], symmetric_x=False)
    save(glow[y0:y1, x0:x1], f'flight-glow-{width}.webp')
    print(f'flight {width}: inset {(pad - y0) / fh * 100:.3f}% {(x1 - pad - fw) / fw * 100:.3f}% {(y1 - pad - fh) / fh * 100:.3f}% {(pad - x0) / fw * 100:.3f}% (top right bottom left, of the body box)')


def gradient(t, stops):
    """CSS color stops interpolated in premultiplied sRGB; returns premultiplied RGBA."""
    pre = [(p, np.append(c * a, a)) for p, (c, a) in stops]
    out = np.zeros(t.shape + (4,))
    out[...] = pre[0][1]
    for (p0, c0), (p1, c1) in zip(pre, pre[1:]):
        w = np.clip((t - p0) / (p1 - p0), 0, 1)[..., None]
        out = np.where((t >= p0)[..., None], c0 + (c1 - c0) * w, out)
    out[t >= pre[-1][0]] = pre[-1][1]
    return out


def smoke(w=250, h=215, scale=.5, ss=4):
    """.dragon-black-smoke i: three radial gradients, border-radius 45%, filter: blur(10px)."""
    pad = 34
    nx, ny = round((w + 2 * pad) * scale), round((h + 2 * pad) * scale)
    image = np.zeros((ny, nx, 4))
    clear = (np.zeros(3), 0.0)
    layers = [((.35, .65), [(0, rgba('#020305bb')), (.62, clear)]),
              ((.65, .35), [(0, rgba('#040609aa')), (.58, clear)]),
              ((.40, .30), [(0, rgba('#0b0d1077')), (.66, clear)])]
    rx, ry = .45 * w, .45 * h
    for i in range(ss):
        for j in range(ss):
            xs = (np.arange(nx)[None, :] + (i + .5) / ss) / scale - pad
            ys = (np.arange(ny)[:, None] + (j + .5) / ss) / scale - pad
            inside = (xs >= 0) & (xs <= w) & (ys >= 0) & (ys <= h)
            for cx, cy in ((rx, ry), (w - rx, ry), (w - rx, h - ry), (rx, h - ry)):
                corner = ((xs - cx) * np.sign(cx - w / 2) > 0) & ((ys - cy) * np.sign(cy - h / 2) > 0)
                inside &= ~(corner & (((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2 > 1))
            sample = np.zeros((ny, nx, 4))
            for (px, py), stops in reversed(layers):  # first listed background paints on top
                cx, cy = px * w, py * h
                ex, ey = max(cx, w - cx) * np.sqrt(2), max(cy, h - cy) * np.sqrt(2)  # farthest-corner ellipse
                t = np.sqrt(((xs - cx) / ex) ** 2 + ((ys - cy) / ey) ** 2)
                sample = over(gradient(t, stops), sample)
            image += sample * inside[..., None]
    image /= ss * ss
    image = np.stack([blur(image[..., c], 10 * scale) for c in range(4)], -1)
    save(image, 'smoke.webp')
    print(f'smoke: inset {-pad / h * 100:.3f}% {-pad / w * 100:.3f}% (top/bottom of height, left/right of width)')


BEAM = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
<defs>
<linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e9d9b4" stop-opacity=".231"/><stop offset=".4" stop-color="#a39371" stop-opacity=".251"/><stop offset=".8" stop-color="#b0a58b" stop-opacity=".035"/><stop offset="1" stop-color="#b0a58b" stop-opacity="0"/></linearGradient>
<linearGradient id="f"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="url(#f)"/></mask>
</defs>
<polygon points="0,0 100,0 52,100 48,100" fill="url(#g)" mask="url(#m)"/>
</svg>
"""

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    # Three portrait sizes (176/280/400px frames): the enemy box picks the closest with container queries on its own height.
    enemy(44)
    enemy(70)
    enemy(100)
    # The flight is clamp(360px, 100vw, 660px) wide; a media query picks the closer reference.
    flight(400)
    flight(600)
    smoke()
    # The ruin searchlight: clip-path polygon + mask-image + gradient, now one still image.
    (OUT / 'beam.svg').write_text(BEAM)
    print('beam.svg', (OUT / 'beam.svg').stat().st_size)
