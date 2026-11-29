"""Pre-render the magic show's dark smoke with its CSS blur already applied.

Each image reproduces one CSS smoke element exactly as magicFinale.css draws it
(radial-gradient in premultiplied sRGB, border-radius, inset box-shadow, then
filter: blur), so the stage can show the image instead of re-blurring every frame.
The eruption's shockwave ring (border + glow + inner shade) is baked the same way.

  python3 tools/make_magic_smoke.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'magic-smoke'
SCALE = 3  # device pixels per CSS px (DPR 3 phones)


def rgba(hex_color):
    h = hex_color.lstrip('#')
    if h == 'transparent':
        return (0.0, 0.0, 0.0, 0.0)
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def gradient(t, stops):
    """CSS color stops, interpolated in premultiplied sRGB. Returns premultiplied RGBA."""
    pre = [(pos, np.array([c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]])) for pos, c in stops]
    out = np.zeros(t.shape + (4,))
    out[...] = pre[0][1]
    for (p0, c0), (p1, c1) in zip(pre, pre[1:]):
        w = np.clip((t - p0) / (p1 - p0), 0, 1)[..., None]
        seg = (t >= p0)[..., None]
        out = np.where(seg, c0 + (c1 - c0) * w, out)
    out[t >= pre[-1][0]] = pre[-1][1]
    return out


def rounded_mask(xs, ys, w, h, radii, ss=4):
    """Coverage of a rounded rect [0,w]x[0,h] with per-corner (rx, ry), supersampled."""
    (tlx, tly), (trx, try_), (brx, bry), (blx, bly) = radii
    acc = np.zeros(np.broadcast(xs, ys).shape)
    step = 1 / (SCALE * ss)
    for i in range(ss):
        for j in range(ss):
            x = xs + (i + .5) * step - .5 / SCALE
            y = ys + (j + .5) * step - .5 / SCALE
            inside = (x >= 0) & (x <= w) & (y >= 0) & (y <= h)
            for cx, cy, rx, ry, sx, sy in ((tlx, tly, tlx, tly, -1, -1), (w - trx, try_, trx, try_, 1, -1),
                                           (w - brx, h - bry, brx, bry, 1, 1), (blx, h - bly, blx, bly, -1, 1)):
                corner = ((x - cx) * sx > 0) & ((y - cy) * sy > 0)
                outside = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1
                inside &= ~(corner & outside)
            acc += inside
    return acc / (ss * ss)


def render(w, h, pad, center, stops, radius_pct, shadow, blur):
    n_x, n_y = round((w + 2 * pad) * SCALE), round((h + 2 * pad) * SCALE)
    xs = (np.arange(n_x)[None, :] + .5) / SCALE - pad
    ys = (np.arange(n_y)[:, None] + .5) / SCALE - pad
    cx, cy = center[0] * w, center[1] * h
    # ellipse farthest-corner: farthest-side aspect ratio, scaled through the farthest corner
    fx, fy = max(cx, w - cx), max(cy, h - cy)
    rx, ry = fx * np.sqrt(2), fy * np.sqrt(2)
    t = np.sqrt(((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2)
    image = gradient(t, stops)
    if radius_pct:
        hx, vy = radius_pct
        radii = [(hx[k] * w, vy[k] * h) for k in range(4)]
        mask = rounded_mask(xs, ys, w, h, radii)
    else:
        mask = ((xs >= 0) & (xs <= w) & (ys >= 0) & (ys <= h)).astype(float)
    image = image * mask[..., None]
    if shadow:
        dx, dy, blur_radius, color = shadow
        hole = rounded_mask(xs - dx, ys - dy, w, h, radii)
        hole = gaussian_filter(hole, blur_radius / 2 * SCALE, mode='constant', cval=0)
        c = rgba(color)
        alpha = (1 - hole) * c[3] * mask
        shade = np.stack([c[0] * alpha, c[1] * alpha, c[2] * alpha, alpha], -1)
        image = shade + image * (1 - alpha[..., None])
    sigma = blur * SCALE
    image = np.stack([gaussian_filter(image[..., k], sigma, mode='constant', cval=0) for k in range(4)], -1)
    a = image[..., 3:4]
    rgb = np.where(a > 1e-6, image[..., :3] / np.maximum(a, 1e-6), 0)
    out = np.concatenate([rgb, a], -1)
    return Image.fromarray(np.clip(np.round(out * 255), 0, 255).astype(np.uint8), 'RGBA')


def disc(xs, ys, c, r, ss=4):
    """Coverage of a circle of radius r centred at (c, c), supersampled like rounded_mask."""
    acc = np.zeros(np.broadcast(xs, ys).shape)
    step = 1 / (SCALE * ss)
    for i in range(ss):
        for j in range(ss):
            x = xs + (i + .5) * step - .5 / SCALE
            y = ys + (j + .5) * step - .5 / SCALE
            acc += (x - c) ** 2 + (y - c) ** 2 <= r * r
    return acc / (ss * ss)


def shockwave(size=150, border=9, pad=60):
    """The ring on a border-box circle: box-shadow 0 0 40px #9781aa55 outside, inset 0 0 30px #211429 inside
    the 9px border, then the border #c5a4cb66 on top. pad covers the glow's 3 sigma."""
    n = round((size + 2 * pad) * SCALE)
    xs = (np.arange(n)[None, :] + .5) / SCALE - pad
    ys = (np.arange(n)[:, None] + .5) / SCALE - pad
    c = size / 2
    outer, inner = disc(xs, ys, c, c), disc(xs, ys, c, c - border)

    def paint(color, coverage):
        r, g, b, a = rgba(color)
        alpha = coverage * a
        return np.stack([r * alpha, g * alpha, b * alpha, alpha], -1)

    def over(top, bottom):
        return top + bottom * (1 - top[..., 3:4])

    glow = paint('#9781aa55', gaussian_filter(outer, 40 / 2 * SCALE, mode='constant', cval=0) * (1 - outer))
    shade = paint('#211429', (1 - gaussian_filter(inner, 30 / 2 * SCALE, mode='constant', cval=0)) * inner)
    image = over(paint('#c5a4cb66', outer - inner), over(shade, glow))
    a = image[..., 3:4]
    rgb = np.where(a > 1e-6, image[..., :3] / np.maximum(a, 1e-6), 0)
    return Image.fromarray(np.clip(np.round(np.concatenate([rgb, a], -1) * 255), 0, 255).astype(np.uint8), 'RGBA')


CLOUD = dict(center=(.44, .64), stops=[(.26, rgba('#08060bf2')), (.48, rgba('#0a0712d9')), (.65, rgba('#49324b77')), (.72, rgba('#96709513')), (.76, rgba('transparent'))],
             radius_pct=((.43, .57, .62, .38), (.59, .41, .59, .41)), shadow=(10, 3, 16, '#85608d33'), blur=5)
BURST = dict(center=(.42, .38), stops=[(0, rgba('#70627599')), (.28, rgba('#221c2af2')), (.53, rgba('#08070afc')), (.64, rgba('#241a2acc')), (.74, rgba('transparent'))],
             radius_pct=((.42, .58, .65, .35), (.55, .38, .62, .45)), shadow=(8, 10, 22, '#a08aa033'), blur=4)
BANK = dict(center=(.5, .5), stops=[(.2, rgba('#06050bf5')), (.42, rgba('#0a0712dd')), (.6, rgba('#51355766')), (.74, rgba('transparent'))],
            radius_pct=None, shadow=None, blur=8)
# Bank is 86% x 70% of the stage; drawn at a typical phone stage and stretched with it.
BANK_SIZE = (310, 315)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (120, 165, 210, 255):
        render(size, size, 15, **CLOUD).save(OUT / f'cloud-{size}.webp', 'WEBP', lossless=True, method=6)
    for size in (115, 150, 185, 220):
        render(size, size, 12, **BURST).save(OUT / f'burst-{size}.webp', 'WEBP', lossless=True, method=6)
    render(*BANK_SIZE, 24, **BANK).save(OUT / 'bank.webp', 'WEBP', lossless=True, method=6)
    shockwave().save(OUT / 'shockwave.webp', 'WEBP', lossless=True, method=6)
    for f in sorted(OUT.glob('*.webp')):
        print(f.name, Image.open(f).size, f.stat().st_size)
