// Shared pieces that replace per-frame canvas work in the Utsuro battle with work done once:
// pre-rasterised text, radial-glow sprites, and a stroke glow that stands in for shadowBlur.

type TextSprite = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
const textCaches = new WeakMap<CanvasRenderingContext2D, { dpr: number; sprites: Map<string, TextSprite> }>()

/** A phrase rasterised once at the target's pixel density. (x, y) place the sprite relative to the
 *  fillText origin (left end of the alphabetic baseline); w, h are its size in drawing units. */
export function textSprite(ctx: CanvasRenderingContext2D, text: string, font: string, size: number, color: string, dpr: number) {
  let cache = textCaches.get(ctx)
  if (!cache || cache.dpr !== dpr) textCaches.set(ctx, cache = { dpr, sprites: new Map() })
  const key = `${font}|${color}|${text}`
  let sprite = cache.sprites.get(key)
  if (!sprite) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
    c.font = font
    const pad = 2, ascent = size * 1.3, width = c.measureText(text).width
    canvas.width = Math.ceil((width + pad * 2) * dpr); canvas.height = Math.ceil((ascent + size * .55) * dpr)
    c.scale(dpr, dpr); c.font = font; c.fillStyle = color; c.fillText(text, pad, ascent)
    sprite = { canvas, x: -pad, y: -ascent, w: canvas.width / dpr, h: canvas.height / dpr }
    cache.sprites.set(key, sprite)
  }
  return sprite
}

const glowSprites = new Map<string, HTMLCanvasElement>()
const GLOW_SIZE = 128

/** A radial gradient from the centre to the edge of a square, drawn once. Stops are [offset, css colour]. */
export function glowSprite(stops: readonly (readonly [number, string])[]) {
  const key = stops.map(([offset, color]) => `${offset}:${color}`).join(',')
  let sprite = glowSprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = sprite.height = GLOW_SIZE
    const c = sprite.getContext('2d')!, half = GLOW_SIZE / 2
    const g = c.createRadialGradient(half, half, 0, half, half, half)
    for (const [offset, color] of stops) g.addColorStop(offset, color)
    c.fillStyle = g; c.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE)
    glowSprites.set(key, sprite)
  }
  return sprite
}

/** Draw a glow sprite over the square (x - r, y - r, 2r, 2r) at the given opacity. */
export function drawGlow(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, r: number, alpha: number) {
  if (r <= 0 || alpha <= 0) return
  const previous = ctx.globalAlpha
  ctx.globalAlpha = previous * Math.min(1, alpha)
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2)
  ctx.globalAlpha = previous
}

/** σ in CSS px per unit of shadowBlur, for glows that replaced a canvas shadow. shadowBlur is in device px, and
 *  those canvases ran at up to `cap` device px per CSS px; the same ratio keeps each glow's CSS size on every screen. */
export const shadowSigma = (cap: number) => 1 / (2 * Math.min(globalThis.devicePixelRatio || 1, cap))

// Abramowitz-Stegun 7.1.26; ample for alpha levels.
const erf = (x: number) => {
  const sign = x < 0 ? -1 : 1, v = Math.abs(x), t = 1 / (1 + .3275911 * v)
  return sign * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-v * v))
}
const phi = (x: number) => .5 * (1 + erf(x / Math.SQRT2))
const REACH = [.2, .45, .75, 1.05, 1.4, 1.8, 2.3, 3] // edges of the glow bands beyond the stroke, in standard deviations

/** Stroke the current path with nested, widening translucent strokes whose stacked alpha follows the
 *  Gaussian falloff of a canvas shadow (offset 0) under a stroke of `width`. `sigma` is the shadow's
 *  standard deviation in drawing units (shadowBlur / 2 / pixel ratio). Call before the stroke itself.
 *  Open ends get round caps; for an open line whose glow should fade over its ends, use glowPolyline. */
export function glowStroke(ctx: CanvasRenderingContext2D, width: number, sigma: number, color: string, strength = 1, cap: CanvasLineCap = 'round') {
  if (sigma <= 0 || strength <= 0) return
  const half = width / 2, shade = (d: number) => (phi((d + half) / sigma) - phi((d - half) / sigma)) * strength
  const base = ctx.globalAlpha
  let clear = 1 // product of (1 - alpha) of the wider layers already drawn
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = cap; ctx.lineJoin = 'round'
  for (let k = REACH.length - 1; k >= 0; k--) {
    const middle = half + (REACH[k] + (k ? REACH[k - 1] : 0)) / 2 * sigma
    const alpha = Math.max(0, 1 - (1 - Math.min(.999, shade(middle))) / clear)
    if (alpha <= .002) continue
    clear *= 1 - alpha
    ctx.globalAlpha = base * alpha; ctx.lineWidth = width + REACH[k] * sigma * 2
    ctx.stroke()
  }
  ctx.restore()
}

// How far inside each end a round-capped glow stops so that at the end itself it is half as bright as along the
// line, as a butt-ended stroke's shadow is. Its round fade past the end then follows the shadow's Φ(-x/σ) closely.
const capTrims = new Map<string, number>()
function capTrim(width: number, sigma: number) {
  const key = `${width}|${sigma}`
  let trim = capTrims.get(key)
  if (trim === undefined) {
    const half = width / 2, shade = (d: number) => phi((d + half) / sigma) - phi((d - half) / sigma), target = shade(0) / 2
    let low = 0, high = half + 3 * sigma
    for (let i = 0; i < 24; i++) { const middle = (low + high) / 2; if (shade(middle) > target) low = middle; else high = middle }
    if (capTrims.size > 64) capTrims.clear()
    capTrims.set(key, trim = (low + high) / 2)
  }
  return trim
}

/** The glow of the open polyline through the first `count` points of `xy` (x0, y0, x1, y1, ...), standing in for
 *  the canvas shadow of a butt-ended stroke: glowStroke along the line, stopped short of each end so that its round
 *  ends fade softly over the end as the shadow did, instead of leaving a bright ball there. Call before the stroke
 *  itself, and build the stroke's own path after it. */
export function glowPolyline(ctx: CanvasRenderingContext2D, xy: ArrayLike<number>, count: number, width: number, sigma: number, color: string, strength = 1) {
  if (count < 2 || sigma <= 0 || strength <= 0) return
  let length = 0
  for (let i = 1; i < count; i++) length += Math.hypot(xy[i * 2] - xy[i * 2 - 2], xy[i * 2 + 1] - xy[i * 2 - 1])
  if (length <= 0) return
  const trim = Math.max(0, Math.min(capTrim(width, sigma), length / 2 - .005))
  // Walk `trim` in from the end at point `from`, stepping by `step`: the point reached and the index of its segment's start.
  let px = 0, py = 0
  const inward = (from: number, step: number) => {
    let left = trim, i = from
    while (i + step >= 0 && i + step < count) {
      const ax = xy[i * 2], ay = xy[i * 2 + 1], bx = xy[(i + step) * 2], by = xy[(i + step) * 2 + 1], d = Math.hypot(bx - ax, by - ay)
      if (d >= left) { const u = d ? left / d : 0; px = ax + (bx - ax) * u; py = ay + (by - ay) * u; return i }
      left -= d; i += step
    }
    px = xy[i * 2]; py = xy[i * 2 + 1]; return i
  }
  const first = inward(0, 1)
  ctx.beginPath(); ctx.moveTo(px, py)
  const last = inward(count - 1, -1)
  for (let i = first + 1; i < last; i++) ctx.lineTo(xy[i * 2], xy[i * 2 + 1])
  ctx.lineTo(px, py)
  // A line only a few σ long glows as faintly as its shadow did, 2Φ(L/2σ) - 1 at its middle, reaching full at 5σ.
  const previous = ctx.globalAlpha
  if (length < sigma * 5) ctx.globalAlpha = previous * Math.max(0, 2 * phi(length / 2 / sigma) - 1) / .98758
  glowStroke(ctx, width, sigma, color, strength, 'round')
  ctx.globalAlpha = previous
}
