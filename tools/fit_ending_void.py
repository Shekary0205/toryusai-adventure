"""Fit the ending's dark void (.ending-void>i) as an already-blurred radial gradient.

festivalEnding.css used to draw it as
  radial-gradient(ellipse, #03010b 15%, #76459f7a 50%, transparent 70%) on a square box,
  filter: blur(14px), pulsing forever, which re-blurred it every frame.
This script blurs that exact gradient (premultiplied sRGB, like the browser) for a
representative box width per layout, then prints a `circle closest-side` gradient for an
enlarged box (width * k) that carries the blur's soft falloff in its colour stops.

The blur is a fixed 14px while the box follows the viewport width, so one fit only holds
near its own width. VARIANTS are the per-orientation fallbacks; CONTAINER_STEPS are
`@container` rules keyed on the box width itself, which keep every screen size within
6/255 of the real blur (promise, drawn at opacity .4, within 15/255 before that opacity).

  python3 tools/fit_ending_void.py          # print the CSS
  python3 tools/fit_ending_void.py --check  # worst error per box width with those rules
"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d

SCALE = 3  # samples per CSS px
BLUR = 14  # CSS px (blur radius is the standard deviation)
STOPS = [(.15, '#03010b'), (.50, '#76459f7a'), (.70, '#00000000')]
# Box widths in CSS px at typical screens, i.e. 65% of .ending-void's width.
VARIANTS = {
    'portrait warning/rampage, landscape promise (390px phone: 152-162px; iPad promise ~150px)': 158,
    'portrait promise (390px phone: 58px)': 58,
    'landscape warning (844px phone 197px, iPad 240px, desktop 337px)': 240,
    'landscape rampage (844px phone 329px, iPad 399px, desktop 562px)': 400,
}
TOLERANCE = .45 / 255  # max premultiplied error per channel along the profile
BOX = .65  # .ending-void>i is 65% as wide as its .ending-void container
# (smallest box width in CSS px, fitted width): boxes below 120px only occur in promise.
CONTAINER_STEPS = [(0, 58), (64, 70), (76, 85), (97, 116), (120, 132), (144, 164), (191, 244), (337, 600)]


def rgba(hex_color):
    h = hex_color.lstrip('#')
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return np.array([int(h[0:2], 16) / 255 * a, int(h[2:4], 16) / 255 * a, int(h[4:6], 16) / 255 * a, a])


def gradient(t):
    pre = [(p, rgba(c)) for p, c in STOPS]
    out = np.zeros(t.shape + (4,))
    out[...] = pre[0][1]
    for (p0, c0), (p1, c1) in zip(pre, pre[1:]):
        w = np.clip((t - p0) / (p1 - p0), 0, 1)[..., None]
        out = np.where((t >= p0)[..., None], c0 + (c1 - c0) * w, out)
    return out


def profile(width):
    pad = 4 * BLUR
    n = round((width + 2 * pad) * SCALE)
    xs = (np.arange(n) + .5) / SCALE - pad - width / 2
    centre, sigma = n // 2, BLUR * SCALE
    # Only the centre row is needed, so only the rows within the kernel's reach are blurred
    # (the same two separable passes as a full 2D gaussian_filter, truncated at 4 sigma).
    reach = int(4 * sigma + .5)
    start = max(0, centre - reach)
    x, y = np.meshgrid(xs, xs[start:centre + reach + 1])
    radius = width / 2 * np.sqrt(2)  # ellipse farthest-corner of a square = circle through the corners
    image = gradient(np.sqrt(x * x + y * y) / radius)
    image[(np.abs(x) > width / 2) | (np.abs(y) > width / 2)] = 0
    blurred = gaussian_filter1d(gaussian_filter1d(image, sigma, axis=1, mode='constant'), sigma, axis=0, mode='constant')
    r = xs[centre:]
    return r - r[0], blurred[centre - start, centre:]  # distance from the centre in CSS px, premultiplied RGBA


def fit(r, values):
    """Greedy piecewise-linear fit in premultiplied space; returns sample indices of the stops."""
    stops, start = [0], 0
    while start < len(r) - 1:
        end = start + 1
        while end + 1 < len(r):
            trial = end + 1
            w = ((r[start:trial + 1] - r[start]) / (r[trial] - r[start]))[:, None]
            line = values[start] + (values[trial] - values[start]) * w
            if np.abs(line - values[start:trial + 1]).max() > TOLERANCE: break
            end = trial
        stops.append(end); start = end
    return stops


def css_color(pre):
    a = pre[3]
    if a < .5 / 255: return 'transparent'
    rgb = np.clip(pre[:3] / a, 0, 1)
    return '#' + ''.join(f'{round(v * 255):02x}' for v in (*rgb, a))


def solve(width):
    """k, stop positions (fraction of the enlarged radius) and premultiplied colours for one box width."""
    r, values = profile(width)
    visible = np.nonzero(values[:, 3] >= .5 / 255)[0]
    reach = r[visible[-1]] + 1 / SCALE
    keep = r <= reach
    r, values = r[keep], values[keep]
    values[-1] = 0
    stops = fit(r, values)
    return 2 * reach / width, r[stops] / reach, values[stops]


def css(width):
    k, at, colours = solve(width)
    parts = [f'{css_color(c)} {100 * t:.1f}%' for t, c in zip(at, colours)]
    return k, f'width:calc(65% * {k:.3f});background:radial-gradient(circle closest-side,{",".join(parts)})'


def error(width, actual):
    """Max premultiplied error (0-255) of the fit for `width` drawn on a box `actual` px wide."""
    k, at, colours = solve(width)
    r, truth = profile(actual)
    drawn = np.stack([np.interp(r / (actual * k / 2), at, colours[:, c], right=0) for c in range(4)], -1)
    return np.abs(drawn - truth).max() * 255


if __name__ == '__main__':
    if '--check' in sys.argv:
        bounds = [b for b, _ in CONTAINER_STEPS] + [2400]
        for (low, width), high in zip(CONTAINER_STEPS, bounds[1:]):
            low = low or 52  # a 350px-wide portrait phone
            worst = max(error(width, a) for a in np.linspace(low, high, 7))
            print(f'box {low}-{high}px, fit {width}px: worst {worst:.1f}/255')
        sys.exit()
    for label, width in VARIANTS.items():
        k, rule = css(width)
        print(f'/* {label}: box {width}px, blur {BLUR}px -> k {k:.3f} */')
        print(rule)
        print()
    rules = []
    for low, width in CONTAINER_STEPS:
        rules.append(f'@container ending-void (min-width:{round(low / BOX)}px){{.festival-ending .ending-void>i{{{css(width)[1]}}}}}')
    print(f'/* container steps {[low for low, _ in CONTAINER_STEPS]} */')
    print('\n'.join(rules))
