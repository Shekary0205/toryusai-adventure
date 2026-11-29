"""Pre-render the thrown stars' glow and shadow (starProjectileAttack.css), so the spinning stars need no CSS filter.

Each thrown star used `filter: drop-shadow(0 0 5px tint) drop-shadow(0 2px 2px #372339aa)` on its spinning,
scaling body, recomputed every frame. Filters on a transformed element work in its own coordinates, so the
same result can be drawn once in the star's 64-unit viewBox and turned and scaled with the body:
the tint glow (star alpha blurred), then the dark shadow of star + glow, offset 2px down. The star itself
is still drawn by the SVG on top. The body is clamp(29px, 6vw, 43px) wide, so px -> units depends on the
screen: one set per width (29 / 36 / 43 px), chosen with media queries in the CSS.

  python3 tools/make_star_glow.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'star-glow'
RES = 2  # image px per viewBox unit
SS = 4  # supersampling for the silhouette
MARGIN = 36  # units around the 64-unit viewBox (56.25% of the body on each side): 3 sigma of the glow at 29px
STAR = [(32, 3), (40, 22), (61, 24), (45, 38), (50, 59), (32, 48), (14, 59), (19, 38), (3, 24), (24, 22)]
TINTS = {'gold': '#ffd76a', 'violet': '#d4afff', 'cyan': '#91e7ff'}  # StarProjectileAttack.tsx, by shot order
SHADE = '#372339', 0xaa / 255
WIDTHS = (29, 36, 43)  # CSS px of the body


def rgb(hex_color):
    return np.array([int(hex_color[k:k + 2], 16) / 255 for k in (1, 3, 5)])


def silhouette():
    """Coverage of the star with its 2-unit round-joined stroke, RES px per unit, over [-MARGIN, 64 + MARGIN]."""
    n = (64 + 2 * MARGIN) * RES
    scale = RES * SS
    im = Image.new('L', (n * SS, n * SS), 0)
    ImageDraw.Draw(im).polygon([((x + MARGIN) * scale, (y + MARGIN) * scale) for x, y in STAR], fill=255)
    inside = np.asarray(im) > 127
    grown = distance_transform_edt(~inside) <= 1 * scale  # half the stroke width
    return grown.reshape(n, SS, n, SS).mean(axis=(1, 3))


def render(star, tint, width):
    unit = 64 / width * RES  # image px per CSS px of the body
    # drop-shadow's blur length is the standard deviation itself (unlike box-shadow): measured in Chrome.
    glow = gaussian_filter(star, 5 * unit, mode='constant', cval=0)  # drop-shadow(0 0 5px tint)
    lit = 1 - (1 - star) * (1 - glow)
    shade = gaussian_filter(lit, 2 * unit, mode='constant', cval=0)  # drop-shadow(0 2px 2px #372339aa)
    dy = 2 * unit
    k = int(np.floor(dy))
    f = dy - k
    shifted = np.zeros_like(shade)
    shifted[k:] += shade[:shade.shape[0] - k] * (1 - f)
    shifted[k + 1:] += shade[:shade.shape[0] - k - 1] * f
    shade = shifted * SHADE[1]
    # What lies under the star: glow over shade (premultiplied), unpremultiplied for the file.
    alpha = glow + shade * (1 - glow)
    color = (rgb(tint) * glow[..., None] + rgb(SHADE[0]) * (shade * (1 - glow))[..., None]) / np.maximum(alpha, 1e-6)[..., None]
    out = np.zeros(alpha.shape + (4,), dtype=np.uint8)
    out[..., :3] = np.clip(np.round(color * 255), 0, 255)
    out[..., 3] = np.clip(np.round(alpha * 255), 0, 255)
    out[out[..., 3] == 0, :3] = 0
    return Image.fromarray(out, 'RGBA')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    star = silhouette()
    for name, tint in TINTS.items():
        for width in WIDTHS:
            path = OUT / f'{name}-{width}.webp'
            render(star, tint, width).save(path, 'WEBP', lossless=True, method=6)
            print(path.name, path.stat().st_size)
