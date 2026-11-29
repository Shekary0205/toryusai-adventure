"""Fit stacked plain strokes that stand in for a blurred stroke.

A line of width W blurred by a Gaussian (standard deviation s) has the cross section
p(x) = Phi((x + W/2) / s) - Phi((x - W/2) / s). Two places re-blurred such lines every frame:
  - subspaceMemories.css: the memory thread's haze path (SVG, width 9, filter: blur(7px), opacity .2).
    The strokes composite with source-over, alpha = 1 - prod(1 - a_j), and fit .2 * p(x) so that no
    group opacity (an offscreen pass) is needed.
  - subspaceMemoryRenderer.ts: the steam curves (canvas, lineWidth 7-10 CSS px, ctx.filter blur(8px)
    in canvas pixels, alpha about .055). That alpha is tiny, so the stack adds up: alpha = A * sum(a_j).
Each fit prints stroke widths as W + d_j * s and the alphas a_j.

  python3 tools/fit_soft_strokes.py
"""
import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm


def target(x, width, sigma):
    return norm.cdf((x + width / 2) / sigma) - norm.cdf((x - width / 2) / sigma)


def stack(x, widths, alphas, additive):
    inside = np.abs(x)[:, None] < np.asarray(widths)[None, :] / 2
    if additive: return (inside * alphas).sum(1)
    return 1 - np.prod(np.where(inside, 1 - np.asarray(alphas), 1), 1)


def solve(width, sigma, count, additive, scale=1):
    x = np.linspace(-width / 2 - 4 * sigma, width / 2 + 4 * sigma, 4001)
    goal = target(x, width, sigma) * scale

    def unpack(v):
        # widths stay ordered (widest first) and alphas in (0, 1)
        widths = width + np.cumsum(np.exp(v[:count]))[::-1] * sigma - .2 * sigma
        alphas = 1 / (1 + np.exp(-np.clip(v[count:], -40, 40)))
        return widths, alphas

    def loss(v):
        widths, alphas = unpack(v)
        return np.mean((stack(x, widths, alphas, additive) - goal) ** 2)

    best = None
    for seed in range(12):
        rng = np.random.default_rng(seed)
        start = np.concatenate([rng.normal(0, .5, count), rng.normal(-1, .5, count)])
        result = minimize(loss, start, method='Nelder-Mead', options={'maxiter': 20000, 'xatol': 1e-7, 'fatol': 1e-12})
        if best is None or result.fun < best.fun: best = result
    widths, alphas = unpack(best.x)
    error = np.abs(stack(x, widths, alphas, additive) - goal).max()
    return widths, alphas, error, goal.max()


if __name__ == '__main__':
    widths, alphas, error, peak = solve(9, 7, 3, additive=False, scale=.2)
    print(f'haze (width 9, blur 7, opacity .2, composited): peak {peak:.3f}, max error {error:.4f}')
    for w, a in zip(widths, alphas): print(f'  stroke-width {w:.1f}  stroke-opacity {a:.4f}')
    widths, alphas, error, peak = solve(1.5, 1, 3, additive=True)
    print(f'steam (width 1.5 s, additive): peak {peak:.3f}, max error {error:.3f}')
    for w, a in zip(widths, alphas): print(f'  width W + {w - 1.5:.3f} * s  alpha {a:.3f}')
    # The steam's W/s runs from about .9 to 1.9; the renderer keeps the offsets and scales the alphas by (W/s) / 1.5.
    for ratio in (.9, 1.25, 1.9):
        x = np.linspace(-ratio / 2 - 4, ratio / 2 + 4, 4001)
        approx = stack(x, ratio + (widths - 1.5), alphas * ratio / 1.5, True)
        print(f'  W/s {ratio}: peak {target(x, ratio, 1).max():.3f} vs {approx.max():.3f}, max error {np.abs(approx - target(x, ratio, 1)).max():.3f}')
