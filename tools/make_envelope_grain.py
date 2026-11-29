"""Pre-render the Shisai envelope's paper grain as a small repeating tile.

ShisaiEnvelope.tsx drew the grain with an SVG filter on every repaint of the letter (the glint
sweep and the opening flap repaint it each frame):
  feTurbulence fractalNoise baseFrequency .72, numOctaves 3 -> saturate 0 -> alpha * .12,
  on a rect with opacity .3, in the filter's default linearRGB space.
This writes the same kind of noise once: periodic Perlin noise (frequency rounded so the tile
repeats seamlessly), grey from the linear luminance encoded to sRGB, alpha = .12 * noise alpha.
The tile covers 64 user units at 2 px per unit; the rect keeps its opacity .3.

  python3 tools/make_envelope_grain.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'ending-subspace' / 'envelope-grain.webp'
UNITS, PX_PER_UNIT, OCTAVES = 64, 2, 3
CYCLES = round(.72 * UNITS)  # 46 cycles per tile = .71875 per unit


def perlin(size, cycles, rng):
    """Periodic 2D gradient noise in about [-.7, .7], `cycles` lattice cells across `size` pixels."""
    angles = rng.uniform(0, 2 * np.pi, (cycles, cycles))
    gx, gy = np.cos(angles), np.sin(angles)
    p = (np.arange(size) + .5) * cycles / size
    x, y = np.meshgrid(p, p)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0

    def corner(dx, dy):
        i, j = (x0 + dx) % cycles, (y0 + dy) % cycles
        return gx[j, i] * (fx - dx) + gy[j, i] * (fy - dy)

    fade = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    u, v = fade(fx), fade(fy)
    top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * u
    bottom = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * u
    return top + (bottom - top) * v


def fractal(size, rng):
    total = np.zeros((size, size))
    for octave in range(OCTAVES):
        total += perlin(size, CYCLES * 2 ** octave, rng) / 2 ** octave
    return np.clip((total + 1) / 2, 0, 1)


def to_srgb(linear):
    return np.where(linear <= .0031308, linear * 12.92, 1.055 * np.power(linear, 1 / 2.4) - .055)


if __name__ == '__main__':
    rng = np.random.default_rng(12)
    size = UNITS * PX_PER_UNIT
    r, g, b, a = (fractal(size, rng) for _ in range(4))
    grey = to_srgb(.2126 * r + .7152 * g + .0722 * b)
    alpha = .12 * a
    rgba = np.stack([grey, grey, grey, alpha], -1)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.round(rgba * 255).astype(np.uint8), 'RGBA').save(OUT, 'WEBP', lossless=True, method=6)
    print(OUT.name, size, OUT.stat().st_size, 'bytes; alpha', round(alpha.min(), 3), round(alpha.mean(), 3), round(alpha.max(), 3))
