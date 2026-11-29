"""Pre-render the potato games' drop shadows, so the animated SVGs no longer need a CSS filter.

The fryer (potatoFry.css) and the seasoning bag (potatoSeasoning.css) used
`filter: drop-shadow(...)` on their whole SVG, which was recomputed every frame
because bubbles, steam and the shaking bag kept changing inside it. Each image
here is that same shadow (silhouette alpha, Gaussian blur, offset, colour) for
one part (the fryer body, its basket, the bag, the floor, the risen fries), in the
SVG's own user units, drawn as an <image> under the artwork and moved with its part.
Lengths are converted at a typical phone scale (CSS px per unit).

  python3 tools/make_potato_shadows.py
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'potato-shadows'
SS = 4  # supersampling for the silhouettes


def flatten(d):
    """Polygons (lists of points) from an SVG path using M/L/H/V/Q/Z, absolute or relative."""
    tokens = re.findall(r'[MLHVQZmlhvqz]|-?\d*\.?\d+(?:e-?\d+)?', d)
    polys, cur, x, y, i, cmd = [], [], 0.0, 0.0, 0, None
    while i < len(tokens):
        t = tokens[i]
        if re.match(r'[A-Za-z]', t):
            cmd = t
            i += 1
            if cmd in 'Zz':
                if cur:
                    polys.append(cur)
                cur = []
            continue
        nums = lambda n: [float(v) for v in tokens[i:i + n]]
        rel = cmd.islower()
        c = cmd.upper()
        if c == 'M':
            px, py = nums(2)
            i += 2
            if cur:
                polys.append(cur)
            x, y = (x + px, y + py) if rel else (px, py)
            cur = [(x, y)]
            cmd = 'l' if rel else 'L'
        elif c == 'L':
            px, py = nums(2)
            i += 2
            x, y = (x + px, y + py) if rel else (px, py)
            cur.append((x, y))
        elif c == 'H':
            (px,) = nums(1)
            i += 1
            x = x + px if rel else px
            cur.append((x, y))
        elif c == 'V':
            (py,) = nums(1)
            i += 1
            y = y + py if rel else py
            cur.append((x, y))
        elif c == 'Q':
            cx, cy, ex, ey = nums(4)
            i += 4
            if rel:
                cx, cy, ex, ey = x + cx, y + cy, x + ex, y + ey
            for k in range(1, 33):
                s = k / 32
                cur.append(((1 - s) ** 2 * x + 2 * (1 - s) * s * cx + s * s * ex, (1 - s) ** 2 * y + 2 * (1 - s) * s * cy + s * s * ey))
            x, y = ex, ey
    if cur:
        polys.append(cur)
    return polys


class Canvas:
    """Alpha coverage in user units over box (x, y, w, h), 1 px per unit after downsampling."""

    def __init__(self, box):
        self.x, self.y, self.w, self.h = box
        self.alpha = np.zeros((self.h, self.w))

    def _mask(self, draw_fn):
        im = Image.new('L', (self.w * SS, self.h * SS), 0)
        draw_fn(ImageDraw.Draw(im), lambda px, py: ((px - self.x) * SS, (py - self.y) * SS))
        return np.asarray(im, dtype=float) / 255

    def add(self, mask, opacity=1.0, grow=0.0):
        if grow:
            mask = (distance_transform_edt(mask < .5) <= grow * SS).astype(float)
        small = mask.reshape(self.h, SS, self.w, SS).mean(axis=(1, 3)) * opacity
        self.alpha = 1 - (1 - self.alpha) * (1 - small)

    def path(self, d, opacity=1.0, grow=0.0):
        def draw(g, at):
            for poly in flatten(d):
                if len(poly) > 2:
                    g.polygon([at(px, py) for px, py in poly], fill=255)
        self.add(self._mask(draw), opacity, grow)

    def ellipse(self, cx, cy, rx, ry, opacity=1.0):
        self.add(self._mask(lambda g, at: g.ellipse([at(cx - rx, cy - ry), at(cx + rx, cy + ry)], fill=255)), opacity)

    def stroke(self, d, width, opacity=1.0):
        """An open path's stroke (round joins), e.g. the basket handle."""
        def draw(g, at):
            for poly in flatten(d):
                g.line([at(px, py) for px, py in poly], fill=255, width=round(width * SS), joint='curve')
        self.add(self._mask(draw), opacity)

    def ring(self, cx, cy, rx, ry, width, opacity=1.0):
        """An unfilled ellipse's stroke."""
        h = width / 2
        self.add(self._mask(lambda g, at: g.ellipse([at(cx - rx - h, cy - ry - h), at(cx + rx + h, cy + ry + h)], outline=255, width=round(width * SS))), opacity)

    def rect(self, tx, ty, w, h, angle, pivot, opacity=1.0, grow=0.0):
        """<g transform="translate(tx ty) rotate(angle px py)"><rect width=w height=h/></g> (corner rounding is lost in the blur)."""
        a = np.radians(angle)
        px, py = pivot
        corners = [(-grow, -grow), (w + grow, -grow), (w + grow, h + grow), (-grow, h + grow)]
        pts = [(tx + px + (x - px) * np.cos(a) - (y - py) * np.sin(a), ty + py + (x - px) * np.sin(a) + (y - py) * np.cos(a)) for x, y in corners]
        self.add(self._mask(lambda g, at: g.polygon([at(x, y) for x, y in pts], fill=255)), opacity)

    def shadow_alpha(self, alpha, offset, sigma):
        """CSS drop-shadow coverage: blurred alpha, offset, times the colour's alpha. Unlike box-shadow, drop-shadow's
        blur length is the Gaussian's standard deviation itself (measured in Chrome: drop-shadow(0 0 10px) is sigma 10px)."""
        a = gaussian_filter(self.alpha, sigma, mode='constant', cval=0)
        dy = int(round(offset))
        a = np.roll(a, dy, axis=0)
        a[:dy] = 0
        return a * alpha

    def shadow(self, color, alpha, offset, sigma, under=None):
        """The shadow as an image. With `under` (a Canvas of the same box), only what this silhouette adds on top
        of under's shadow, so that drawing both images reproduces the shadow of the two drawn together."""
        a = self.shadow_alpha(alpha, offset, sigma)
        if under is not None:
            below = under.shadow_alpha(alpha, offset, sigma)
            a = np.clip((a - below) / np.maximum(1 - below, 1e-6), 0, 1)
        rgb = [int(color[k:k + 2], 16) for k in (1, 3, 5)]
        out = np.zeros((self.h, self.w, 4), dtype=np.uint8)
        out[..., :3] = rgb
        out[..., 3] = np.clip(np.round(a * 255), 0, 255)
        return Image.fromarray(out, 'RGBA')


def save(image, name):
    OUT.mkdir(parents=True, exist_ok=True)
    image.save(OUT / name, 'WEBP', lossless=True, method=6)
    print(name, image.size, (OUT / name).stat().st_size)


# Fryer: .fry-illustration { filter: drop-shadow(0 15px 18px #02060b88) }, viewBox 620x385.
# Phones show it at about 0.7 CSS px per unit. The body stays still; bubbles and steam (faint, animated) cast nothing here.
FRYER_SCALE = .7
FRYER_BOX = (-60, 20, 740, 470)  # x, y, width, height in user units; PotatoFryGame.tsx places the image here
fryer = Canvas(FRYER_BOX)
fryer.ellipse(300, 350, 220, 19, .3)
fryer.path('M91 181L120 312Q300 366 480 312L509 181Z', grow=1.5)
fryer.path('M120 312V330L153 336L155 322Z M445 322L447 336L480 330V312Z')
fryer.ellipse(300, 181, 211, 81)

# The basket at rest (handle, grip, net, 19 fries, rim), in the .fry-basket group's own units. Its image sits in a
# group with the same class just behind the body, so it is lifted and dropped with the basket and the body hides
# the part over it, as the old filter did; what shows is the grip and handle, and the basket held out of the oil.
BASKET_BOX = (60, -30, 610, 420)
basket = Canvas(BASKET_BOX)
basket.stroke('M413 157L505 88L542 98L458 173', 10)
basket.path('M500 91L546 63Q558 59 565 69Q570 78 560 84L524 111Z', grow=1.5)
basket.path('M160 166L185 223Q300 259 415 223L440 166', .32)
basket.stroke('M160 166L185 223Q300 259 415 223L440 166', 4)
basket.path('M160 166L185 223Q300 259 415 223L440 166Q300 210 160 166', .06)  # the mesh pattern's thin lines, on average
for i in range(19):
    basket.rect(188 + i % 7 * 30, 141 + i // 7 * 21, 16, 55 + i % 3 * 7, (i * 23 % 65) - 32, (8, 28), grow=.5)
basket.ring(300, 166, 140, 43, 4)
basket.stroke('M172 187Q300 239 430 187', 2)

# Seasoning bag: .season-art { filter: drop-shadow(0 13px 18px #030f1399) }, viewBox "135 38 330 388".
# Phones show it at about 0.86 CSS px per unit. The bag shakes, so its shadow moves with it; the floor ellipse stays.
BAG_SCALE = .86
BAG_BOX = (100, 50, 400, 470)
BAG_BODY = 'M195 169 211 123 382 123 403 170 383 389Q293 410 211 389Z'
bag = Canvas(BAG_BOX)
bag.path(BAG_BODY, grow=1)
floor = Canvas(BAG_BOX)
floor.ellipse(294, 406, 120, 17, .5)

# When it is done (reveal/result/serving) the 13 fries rise 33 units out of the bag. This image is what they add to
# the bag's shadow there, drawn 33 units lower (PotatoSeasoningGame.tsx) and raised with the fries.
FRIES_RISE = 33
FRIES_BOX = (100, 17, 400, 470)  # BAG_BOX moved up by the rise
fries_up = Canvas(FRIES_BOX)
fries_up.path(BAG_BODY, grow=1)
for i in range(13):
    fries_up.rect(218 + i % 7 * 23, 130 + i // 7 * 27 - FRIES_RISE, 17, 83 + i % 3 * 8, (i * 13 % 39) - 19, (7, 60), grow=.5)
bag_up = Canvas(FRIES_BOX)
bag_up.path(BAG_BODY, grow=1)

if __name__ == '__main__':
    save(fryer.shadow('#02060b', 0x88 / 255, 15 / FRYER_SCALE, 18 / FRYER_SCALE), 'fryer.webp')
    save(basket.shadow('#02060b', 0x88 / 255, 15 / FRYER_SCALE, 18 / FRYER_SCALE), 'basket.webp')
    save(bag.shadow('#030f13', 0x99 / 255, 13 / BAG_SCALE, 18 / BAG_SCALE), 'bag.webp')
    save(floor.shadow('#030f13', 0x99 / 255, 13 / BAG_SCALE, 18 / BAG_SCALE), 'bag-floor.webp')
    save(fries_up.shadow('#030f13', 0x99 / 255, 13 / BAG_SCALE, 18 / BAG_SCALE, under=bag_up), 'bag-fries.webp')
