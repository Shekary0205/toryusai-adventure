"""Pre-render the filters of Utsuro's second form so the battle stops re-filtering it every frame.

Reproduces, from utsuro-true-form.png:
  second-under.webp   the body's two coloured drop-shadows (utsuroSecondForm.css .utsuro-second-body) and the
                      dark drop-shadow the enemy frame used to cast (utsuroBattleMotion.css .battle-enemy),
                      laid out behind the body. Covers the image box plus PAD on every side.
  echo-*.webp         the cyan and pink echoes: sepia(1) saturate(2) hue-rotate() and their clip-path bands,
                      cropped to the rows each band covers (full resolution, partial edge rows kept as alpha).

CSS sizes are converted with REF_HEIGHT, a typical on-screen height of the portrait box.

  python3 tools/make_utsuro_assets.py
"""
from pathlib import Path
import math

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, shift

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'src' / 'assets' / 'utsuro-true-form.png'
OUT = ROOT / 'src' / 'assets' / 'utsuro-fx'
REF_HEIGHT = 320          # CSS px of the portrait box (the image fills its height)
UNDER_SIZE = (384, 576)   # image box in the under layer; the drop-shadows are soft, so a reduced size suffices
PAD = .0625               # extra margin on each side, as a fraction of the image box
ECHOES = {
    'cyan': (120, [(.23, .25), (.62, .65)]),
    'pink': (265, [(.40, .43), (.82, .84)]),
}


def hex_rgba(value):
    h = value.lstrip('#')
    return np.array([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)]) / 255, (int(h[6:8], 16) / 255 if len(h) == 8 else 1.0)


def drop_shadow(alpha, dx, dy, blur, scale):
    """Alpha of a CSS drop-shadow: offset, then a Gaussian of std-dev blur/2 (all in CSS px)."""
    moved = shift(alpha, (dy * scale, dx * scale), order=1, mode='constant', cval=0)
    return gaussian_filter(moved, blur / 2 * scale, mode='constant', cval=0)


def resize_premultiplied(rgba, size):
    pm = rgba.copy()
    pm[..., :3] *= pm[..., 3:4]
    channels = [np.asarray(Image.fromarray(pm[..., k].astype(np.float32), 'F').resize(size, Image.BOX)) for k in range(4)]
    return np.stack(channels, -1)


def save(pm, path):
    a = pm[..., 3:4]
    rgb = np.where(a > 1e-6, pm[..., :3] / np.maximum(a, 1e-6), 0)
    out = np.clip(np.round(np.concatenate([rgb, a], -1) * 255), 0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', lossless=True, method=6)


def under(source):
    w, h = UNDER_SIZE
    pad_x, pad_y = round(w * PAD), round(h * PAD)
    pm = resize_premultiplied(source, (w, h))
    a = np.zeros((h + 2 * pad_y, w + 2 * pad_x))
    a[pad_y:pad_y + h, pad_x:pad_x + w] = pm[..., 3]
    scale = h / REF_HEIGHT  # layer px per CSS px
    # .utsuro-second-body{filter:drop-shadow(-3px 1px 6px #85e1f225) drop-shadow(3px -1px 9px #e484bc2c)}
    color_a, alpha_a = hex_rgba('#85e1f225')
    color_b, alpha_b = hex_rgba('#e484bc2c')
    shade_a = alpha_a * drop_shadow(a, -3, 1, 6, scale)
    first = a + shade_a * (1 - a)
    shade_b = alpha_b * drop_shadow(first, 3, -1, 9, scale)
    glow_alpha = shade_a + shade_b * (1 - shade_a)
    glow_rgb = color_a * shade_a[..., None] + color_b * (shade_b * (1 - shade_a))[..., None]
    body = first + shade_b * (1 - first)
    # The halo (inset 6% 18%, radial-gradient(ellipse,#9980d122,transparent 70%)) also cast the frame's shadow.
    ys, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    box_x = (1 / 6) + ((xs + .5 - pad_x) / w) * (2 / 3)   # in units of the square box (the image is 2/3 as wide)
    box_y = (ys + .5 - pad_y) / h
    cx, cy, rx, ry = .5, .5, .32 * math.sqrt(2), .44 * math.sqrt(2)
    t = np.sqrt(((box_x - cx) / rx) ** 2 + ((box_y - cy) / ry) ** 2)
    halo = hex_rgba('#9980d122')[1] * np.clip(1 - t / .7, 0, 1)
    caster = 1 - (1 - body) * (1 - halo)
    # .battle-screen--utsuro .battle-enemy{filter:drop-shadow(0 8px 12px #0008)}: below everything in the avatar.
    shadow = hex_rgba('#00000088')[1] * drop_shadow(caster, 0, 8, 12, scale)
    alpha = glow_alpha + shadow * (1 - glow_alpha)
    return np.concatenate([glow_rgb, alpha[..., None]], -1), (w, h, pad_x, pad_y)


def color_matrix(rgb, m):
    return np.clip(rgb @ np.asarray(m).T, 0, 1)


def echo_filter(rgb, degrees):
    """sepia(1) saturate(2) hue-rotate(deg), each a clamped sRGB colour matrix (Filter Effects 1)."""
    sepia = [[.393, .769, .189], [.349, .686, .168], [.272, .534, .131]]
    s = 2
    saturate = [[.213 + .787 * s, .715 - .715 * s, .072 - .072 * s],
                [.213 - .213 * s, .715 + .285 * s, .072 - .072 * s],
                [.213 - .213 * s, .715 - .715 * s, .072 + .928 * s]]
    c, n = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    hue = [[.213 + c * .787 - n * .213, .715 - c * .715 - n * .715, .072 - c * .072 + n * .928],
           [.213 - c * .213 + n * .143, .715 + c * .285 + n * .140, .072 - c * .072 - n * .283],
           [.213 - c * .213 - n * .787, .715 - c * .715 + n * .715, .072 + c * .928 + n * .072]]
    return color_matrix(color_matrix(color_matrix(rgb, sepia), saturate), hue)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    source = np.asarray(Image.open(SOURCE).convert('RGBA')).astype(np.float64) / 255
    height = source.shape[0]
    layer, (w, h, pad_x, pad_y) = under(source)
    save(layer, OUT / 'second-under.webp')
    print('second-under.webp', layer.shape[1], 'x', layer.shape[0], f'pad {pad_x}/{w} {pad_y}/{h}')
    tinted = {name: echo_filter(source[..., :3], degrees) for name, (degrees, _) in ECHOES.items()}
    for name, (_, bands) in ECHOES.items():
        for index, (top, bottom) in enumerate(bands, 1):
            y0, y1 = top * height, bottom * height
            r0, r1 = math.floor(y0), math.ceil(y1)
            rows = np.arange(r0, r1)
            coverage = np.clip(np.minimum(rows + 1, y1) - np.maximum(rows, y0), 0, 1)
            strip = np.concatenate([tinted[name][r0:r1], source[r0:r1, :, 3:4] * coverage[:, None, None]], -1)
            strip[..., :3] *= strip[..., 3:4]
            save(strip, OUT / f'echo-{name}-{index}.webp')
            print(f'echo-{name}-{index}.webp rows {r0}-{r1} top:{r0 / height * 100:.4f}% height:{(r1 - r0) / height * 100:.4f}%')
    for f in sorted(OUT.glob('*.webp')):
        print(f.name, Image.open(f).size, f.stat().st_size)
