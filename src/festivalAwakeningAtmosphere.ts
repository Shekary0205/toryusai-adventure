import { awakeningAtmosphere, smooth } from './festivalAwakeningMotion'
import { perfCount } from './perf'

const TAU = Math.PI * 2
const random = (n: number) => { const v = Math.sin(n * 127.1 + 41) * 43758.5453; return v - Math.floor(v) }

// Radial falloffs (alpha at each stop, peak 1) are painted once per colour and then scaled into place
// with globalAlpha, instead of building a gradient for every glow on every frame.
export type Falloff = readonly (readonly [number, number])[]
export const HAZE: Falloff = [[0, 1], [.4, .55], [1, 0]]
const SPRITE = 128
const sprites = new Map<Falloff, Map<string, HTMLCanvasElement>>()
export function falloffSprite(rgb: string, falloff: Falloff) {
  let byColor = sprites.get(falloff)
  if (!byColor) sprites.set(falloff, byColor = new Map())
  let sprite = byColor.get(rgb)
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = sprite.height = SPRITE
    const c = sprite.getContext('2d')!, g = c.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2)
    for (const [at, alpha] of falloff) g.addColorStop(at, `rgba(${rgb},${alpha})`)
    c.fillStyle = g; c.fillRect(0, 0, SPRITE, SPRITE)
    byColor.set(rgb, sprite)
  }
  return sprite
}
/** The falloff as an ellipse with radii rx, ry, peaking at `alpha` (times the current globalAlpha). */
export function drawFalloff(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, falloff: Falloff, alpha: number) {
  if (alpha <= 0 || rx <= 0 || ry <= 0) return
  const previous = ctx.globalAlpha
  ctx.globalAlpha = Math.min(1, previous * alpha)
  ctx.drawImage(falloffSprite(rgb, falloff), x - rx, y - ry, rx * 2, ry * 2)
  ctx.globalAlpha = previous
}

function haze(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, alpha: number) {
  drawFalloff(ctx, x, y, rx, ry, color, HAZE, alpha)
}

// A shaft's cross-section, painted once per variant and stretched along the beam.
const beams: HTMLCanvasElement[] = []
function beamSprite(variant: number) {
  if (beams[variant]) return beams[variant]
  const sprite = document.createElement('canvas'); sprite.width = SPRITE; sprite.height = 2
  const c = sprite.getContext('2d')!, g = c.createLinearGradient(0, 0, SPRITE, 0)
  g.addColorStop(0, 'rgba(255,230,169,0)'); g.addColorStop(.34, 'rgba(255,225,169,.1)')
  g.addColorStop(.5, `rgba(255,251,226,${.28 + variant * .17})`)
  g.addColorStop(.66, 'rgba(231,218,255,.12)'); g.addColorStop(1, 'rgba(231,218,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, SPRITE, 2)
  return beams[variant] = sprite
}

// Gale streaks fade in from the tail. Instead of a gradient per streak, each streak is cut into
// flat-coloured pieces of rising alpha, and pieces of equal alpha and width share one stroke.
const streakColors = (steps: number) => Array.from({ length: steps }, (_, k) => {
  const p = (k + .5) / steps
  return { p, color: `rgb(${Math.round(221 + 10 * p)},${Math.round(207 + 14 * p)},255)` }
})
const STREAK_STEPS = { back: streakColors(4), front: streakColors(8) }
const streaks: number[] = []
function windStreaks(ctx: CanvasRenderingContext2D, w: number, h: number, u: number, t: number, wind: number, front: boolean) {
  const count = perfCount(front ? 30 : 56), steps = front ? STREAK_STEPS.front : STREAK_STEPS.back
  // [line width, x0, y0, x1, y1, x2, y2] per streak, sorted by width so each width is one run.
  streaks.length = 0
  for (let i = 0; i < count; i++) {
    const depth = front ? 1.4 + random(i + 120) : .4 + random(i + 120) * .7
    const p = (random(i + 150) + t * (.32 + random(i + 160) * .2) * depth) % 1
    const x = p * w * 1.5 - w * .25
    const y = random(i + 180) * h + Math.sin(p * Math.PI * 2 + i * .8) * h * .12 - p * h * .17
    const length = u * (.035 + random(i + 200) * .12) * depth
    // Widths share strokes in quarter-pixel steps (half-pixel for the thicker front layer).
    const grid = front ? 2 : 4
    streaks.push(Math.round((front ? 1.4 : .7) * depth * grid) / grid, x - length, y + length * .17, x - length * .45, y + length * .22, x, y)
  }
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => streaks[a * 7] - streaks[b * 7])
  const head = ctx.globalAlpha * wind * (front ? .38 : .23), share = 1 / steps.length
  // Butt caps keep neighbouring pieces from overlapping into brighter beads.
  ctx.save(); ctx.lineCap = 'butt'
  steps.forEach(({ p, color }, k) => {
    const a = k * share, b = a + share, half = share / 2
    ctx.strokeStyle = color; ctx.globalAlpha = head * p
    for (let start = 0; start < count;) {
      const width = streaks[order[start] * 7]
      ctx.beginPath()
      let end = start
      for (; end < count && streaks[order[end] * 7] === width; end++) {
        const s = order[end] * 7, x0 = streaks[s + 1], y0 = streaks[s + 2], x1 = streaks[s + 3], y1 = streaks[s + 4], x2 = streaks[s + 5], y2 = streaks[s + 6]
        // The piece of the quadratic between a and b: its end points and the tangent at a.
        const ax = (1 - a) * (1 - a) * x0 + 2 * (1 - a) * a * x1 + a * a * x2, ay = (1 - a) * (1 - a) * y0 + 2 * (1 - a) * a * y1 + a * a * y2
        const bx = (1 - b) * (1 - b) * x0 + 2 * (1 - b) * b * x1 + b * b * x2, by = (1 - b) * (1 - b) * y0 + 2 * (1 - b) * b * y1 + b * b * y2
        const cx = ax + half * 2 * ((1 - a) * (x1 - x0) + a * (x2 - x1)), cy = ay + half * 2 * ((1 - a) * (y1 - y0) + a * (y2 - y1))
        ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cy, bx, by)
      }
      ctx.lineWidth = width; ctx.stroke(); start = end
    }
  })
  ctx.restore()
}

export default function drawAwakeningAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, reduced: boolean, front: boolean) {
  const t = reduced ? 8 : elapsed / 1000, u = Math.min(w, h), { wind, light, impact } = awakeningAtmosphere(elapsed, reduced)
  ctx.save()
  if (!front) {
    // Dark storm banks race across the distant sky before the light breaks them.
    ctx.fillStyle = `rgba(7,9,23,${wind * .38})`; ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 9; i++) {
      const drift = ((random(i + 30) + t * (.04 + i % 3 * .015)) % 1) * (w * 1.7) - w * .35
      const y = h * (.1 + random(i + 40) * .8) + Math.sin(t * .9 + i) * u * .065
      haze(ctx, drift, y, w * (.34 + i % 3 * .1), u * (.065 + i % 3 * .025), i % 2 ? '104,94,136' : '31,27,59', wind * (.24 + i % 3 * .08) * (1 - light * .5))
    }
    // Broad shafts have transparent sides, with their endpoints beyond the frame.
    // They brighten continuously into one burst; there is no repeating flash.
    if (light > 0) {
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 7; i++) {
        const sx = w * (.55 + i * .07), sy = -h * .35
        const ex = w * (-.4 + i * .23 + Math.sin(t * .16 + i) * .025), ey = h * 1.25
        const length = Math.hypot(ex - sx, ey - sy), half = w * (.025 + (i % 3) * .018)
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(ey - sy, ex - sx) - Math.PI / 2)
        ctx.globalAlpha *= light; ctx.drawImage(beamSprite(i % 2), -half, 0, half * 2, length); ctx.restore()
      }
      haze(ctx, w * .67, h * .05, w * .65, h * .65, '255,237,185', light * .65)
      ctx.globalCompositeOperation = 'source-over'
    }
  }

  if (!reduced && wind > .001) {
    // Several depths and curved motion trails make the gale travel around Ryu.
    windStreaks(ctx, w, h, u, t, wind, front)
    for (let i = 0, petals = perfCount(front ? 42 : 65); i < petals; i++) {
      const depth = front ? 1 + random(i + 240) * 1.5 : .25 + random(i + 240) * .55
      const p = (random(i + 260) + t * (.24 + random(i + 280) * .17) * depth) % 1
      const x = p * w * 1.6 - w * .3
      const y = random(i + 300) * h + Math.sin(p * TAU + i) * h * .18 - p * h * .16
      const size = (front ? 5 : 3) * depth * Math.min(1.3, u / 450)
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + depth) + i)
      ctx.globalAlpha = wind * (front ? .65 : .48) * Math.sin(p * Math.PI)
      ctx.fillStyle = i % 6 === 0 ? '#fae6b6' : i % 3 ? '#cba3e7' : '#80659c'
      ctx.beginPath(); ctx.moveTo(-size * 1.4, 0); ctx.bezierCurveTo(-size, -size, size, -size * .7, size * 1.4, 0); ctx.bezierCurveTo(size * .7, size * .8, -size * .5, size * .6, -size * 1.4, 0); ctx.fill(); ctx.restore()
    }
  }

  if (front) {
    ctx.globalCompositeOperation = 'screen'
    // One luminous shock front expands toward the lens at the moment of awakening.
    if (impact > 0) {
      const p = smooth(6.05, 7.3, t), x = w * .56, y = h * .32
      haze(ctx, x, y, w * (.24 + p * .9), h * (.2 + p * .7), '255,242,206', impact * .76)
      ctx.strokeStyle = `rgba(255,240,195,${impact * .7})`; ctx.lineWidth = 1 + (1 - p) * 4
      ctx.beginPath(); ctx.ellipse(x, y, w * (.05 + p * .95), h * (.05 + p * .65), -.12, 0, TAU); ctx.stroke()
    }
    // Soft lens bloom, cross-light and drifting motes remain as the storm subsides.
    haze(ctx, w * .74, h * .13, w * .3, h * .22, '255,239,198', light * .36)
    haze(ctx, w * .7, h * .16, w * .72, h * .006, '255,240,192', light * .42)
    haze(ctx, w * .12, h * .8, w * .42, h * .09, '196,171,243', wind * .15)
    if (light > 0) {
      for (let i = 0, motes = perfCount(30); i < motes; i++) {
        const x = random(i + 410) * w + Math.sin(t * .4 + i) * 15
        const y = ((random(i + 430) - t * .02) % 1 + 1) % 1 * h
        haze(ctx, x, y, 2 + i % 3, 2 + i % 3, '255,238,190', light * .62)
      }
    }
  }
  ctx.restore()
}
