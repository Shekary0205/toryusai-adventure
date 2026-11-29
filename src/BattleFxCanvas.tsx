import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { perfDpr } from './perf'

// The large, short-lived flashes of a hit and of a special move, drawn once into a canvas.
// As CSS boxes they were rasterised into tiles at their largest animated scale × devicePixelRatio:
// a PERFECT hit asked for ~95MB of new tiles in one frame and a special's release ~250MB, more than
// Android Chrome's tile budget (256MB, less in WebViews and on small phones). Tiles went missing, the
// light page showed through (white flashes) and frames stalled. A canvas is one fixed texture outside
// that budget; the CSS animations (transform / opacity) that move it are unchanged.

export type FxArt = 'speed-burst' | 'surge-glow' | 'impact-core' | 'shockwave' | 'shockwave-echo' | 'special-rays' | 'release-ring' | 'release-ring-color' | 'release-ring-thin'
  | 'intro-slash' | 'intro-slash-dark' | 'ash-curtain' | 'ruin-vignette' | 'ruin-dust'
  | 'breath-ring' | 'breath-vignette' | 'breath-flash' | 'orbit-ring' | 'defeat-ring' | 'defeat-ring-thin' | 'defeat-core' | 'defeat-dust'

// Canvas pixels per CSS pixel of each box. Thin lines keep up to 2× (×their largest scale); smooth gradients need far less.
const DENSITY: Record<FxArt, number> = {
  'speed-burst': 1, 'surge-glow': .25, 'impact-core': .5, shockwave: 1.6, 'shockwave-echo': 1.6,
  'special-rays': .75, 'release-ring': 1.8, 'release-ring-color': 1.8, 'release-ring-thin': 1.8,
  // Great dragon: the intro's slashes and ash, the ruins' still glows, the breath's rings and veils, the defeat's rings and glows.
  'intro-slash': .5, 'intro-slash-dark': .5, 'ash-curtain': .25, 'ruin-vignette': .25, 'ruin-dust': .25,
  'breath-ring': 2, 'breath-vignette': .25, 'breath-flash': .25, 'orbit-ring': 1.35,
  'defeat-ring': 1.2, 'defeat-ring-thin': 1.2, 'defeat-core': .25, 'defeat-dust': .25,
}
const MAX_SIDE = 4096

// tone: anything that changes the box's CSS colors while it stays mounted (redraws with them).
export default function FxCanvas({ art, className, style, scale = 1, tone }: { art: FxArt; className: string; style?: CSSProperties; scale?: number; tone?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    if (canvas) queueDraw({ canvas, art, scale })
    // Free the texture at once (iOS Safari keeps a dropped canvas's memory until garbage collection).
    return () => { if (canvas) canvas.width = canvas.height = 0 }
  }, [art, scale, tone])
  return <canvas ref={ref} className={className} style={style} aria-hidden="true" />
}

// A soft still image (pre-blurred smoke, a faded beam) stretched over its box, as one small canvas texture of the given size.
// As a background of a box that scales or spans the screen it was rasterised at that size x the screen's pixel ratio.
const images = new Map<string, HTMLImageElement>()
export function FxImage({ src, width, height, className }: { src: string; width: number; height: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    let image = images.get(src)
    if (!image) { image = new Image(); image.src = src; images.set(src, image) }
    const loaded = image
    const draw = () => {
      if (!canvas) return
      // Sized here, not by attributes: the cleanup frees the texture, and a remount (StrictMode) reuses the element.
      canvas.width = width; canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingQuality = 'high'
      try { ctx.drawImage(loaded, 0, 0, width, height) } catch { /* A broken image stays blank, as its background did. */ }
    }
    // An svg without its own size reports naturalWidth 0 even when loaded, so `complete` alone decides.
    if (loaded.complete) draw()
    else loaded.addEventListener('load', draw, { once: true })
    return () => {
      loaded.removeEventListener('load', draw)
      if (canvas) canvas.width = canvas.height = 0
    }
  }, [src, width, height])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}

// A hit mounts several canvases in one commit. Their sizes and colors are read together, after the commit and before
// the paint (a microtask), so the commit's style and layout run once instead of once per canvas.
type Job = { canvas: HTMLCanvasElement; art: FxArt; scale: number }
let pending: Job[] = []
function queueDraw(job: Job) {
  if (!pending.length) queueMicrotask(flush)
  pending.push(job)
}
function flush() {
  const jobs = pending
  pending = []
  const read = jobs.map(job => {
    const w = job.canvas.offsetWidth, h = job.canvas.offsetHeight
    if (!job.canvas.isConnected || !w || !h) return null // unmounted, or display: none (reduced motion)
    const css = getComputedStyle(job.canvas)
    const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
    return { w, h, colors: { impact: v('--impact-color', '#fbbf24'), accent: v('--impact-accent', '#fff1a6'), special: v('--special-color', '#e879f9'), light: v('--special-light', '#fde68a') } }
  })
  jobs.forEach(({ canvas, art, scale }, i) => {
    const box = read[i]
    if (!box) return
    const { w, h } = box
    const density = Math.min(perfDpr(2) * DENSITY[art] * scale, MAX_SIDE / Math.max(w, h))
    canvas.width = Math.max(1, Math.round(w * density))
    canvas.height = Math.max(1, Math.round(h * density))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(canvas.width / w, canvas.height / h)
    draw(ctx, art, w, h, box.colors)
  })
}

type Colors = { impact: string; accent: string; special: string; light: string }
function draw(ctx: CanvasRenderingContext2D, art: FxArt, w: number, h: number, { impact, accent, special, light }: Colors) {
  switch (art) {
    // repeating-conic-gradient(from 7deg, transparent 0 14deg, accent 14.2deg 14.8deg, transparent 15deg 24deg)
    // under mask radial-gradient(ellipse, transparent 12%, #000 44%, transparent 70%)
    case 'speed-burst': return rays(ctx, w, h, w, h, accent, 7, 14.1, 14.9, [[0, 0], [.12, 0], [.44, 1], [.7, 0]])
    // The rays' box was inset -50% of the screen; this canvas is inset -18% (all a .75-1.4× scale can show),
    // so the gradient keeps the old box's geometry. from 0deg, color 12.2deg 12.7deg; mask transparent 8%, #000 32%, transparent 65%.
    case 'special-rays': return rays(ctx, w, h, w / .68, h / .68, special, 0, 12.1, 12.85, [[0, 0], [.08, 0], [.32, 1], [.65, 0]])
    // radial-gradient(ellipse at 50% 48%, color, transparent 66%)
    case 'surge-glow': return ellipse(ctx, w / 2, h * .48, w / 2 * Math.SQRT2, h * .52 * Math.SQRT2, [[0, impact, 1], [.66, impact, 0]])
    // radial-gradient(circle, accent 0%, color 18%, transparent 64%)
    case 'impact-core': { const r = Math.hypot(w, h) / 2; return ellipse(ctx, w / 2, h / 2, r, r, [[0, accent, 1], [.18, impact, 1], [.64, impact, 0]]) }
    // border 3px accent / 2px color, box-shadow 0 0 16px color, inset 0 0 12px color (canvas = box + 24px around)
    case 'shockwave': return ring(ctx, w, 24, 3, accent, impact, 8, 6)
    case 'shockwave-echo': return ring(ctx, w, 24, 2, impact, impact, 8, 6)
    // border 5px light / color / 2px light, box-shadow 0 0 25px color, inset 0 0 20px color (canvas = box + 37.5px around)
    case 'release-ring': return ring(ctx, w, 37.5, 5, light, special, 12.5, 10)
    case 'release-ring-color': return ring(ctx, w, 37.5, 5, special, special, 12.5, 10)
    case 'release-ring-thin': return ring(ctx, w, 37.5, 2, light, special, 12.5, 10)
    // Battle intro slashes (inset -20%): linear-gradient(160deg, …) with box-shadow 40px 0 80px #f5b30144 (gold) on the first.
    // That canvas reaches 80px left, 160px right and 120px up/down past the slash for the shadow.
    case 'intro-slash': return slash(ctx, 80, 120, w - 240, h - 240, '#3d3768', '#14112a', '#f5b30144')
    case 'intro-slash-dark': return slash(ctx, 0, 0, w, h, '#201c3a', '#0a0814')
    // radial-gradient(ellipse at 25% 50%, #030507 20%, transparent 65%) over radial-gradient(ellipse at 75% 60%, #090c0eee 20%, transparent 70%)
    case 'ash-curtain':
      ellipse(ctx, w * .75, h * .6, w * .75 * Math.SQRT2, h * .6 * Math.SQRT2, [[0, '#090c0e', .933], [.2, '#090c0e', .933], [.7, '#090c0e', 0]])
      return ellipse(ctx, w * .25, h * .5, w * .75 * Math.SQRT2, h * .5 * Math.SQRT2, [[0, '#030507', 1], [.2, '#030507', 1], [.65, '#030507', 0]])
    // linear-gradient(transparent 70%, #0d111677) under box-shadow: inset 0 0 90px #06080b88
    case 'ruin-vignette': {
      const fade = ctx.createLinearGradient(0, 0, 0, h)
      fade.addColorStop(.7, rgba(ctx, '#0d1116', 0)); fade.addColorStop(1, rgba(ctx, '#0d1116', .467))
      ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h)
      return insetGlow(ctx, w, h, '#06080b88', 90)
    }
    // radial-gradient(ellipse at 50% 85%, #b4a38218, transparent 60%)
    case 'ruin-dust': return ellipse(ctx, w / 2, h * .85, w / 2 * Math.SQRT2, h * .85 * Math.SQRT2, [[0, '#b4a382', .094], [.6, '#b4a382', 0]])
    // 90px ring: border 2px #d7f8b9, box-shadow 0 0 18px #c5f9bd, inset 0 0 18px #c5f9bd66 (canvas = box + 27px around)
    case 'breath-ring': return ring(ctx, w, 27, 2, '#d7f8b9', '#c5f9bd', 9, 9, .4)
    // radial-gradient(ellipse at 50% 66%, transparent 25%, #001519aa 100%)
    case 'breath-vignette': return ellipse(ctx, w / 2, h * .66, w / 2 * Math.SQRT2, h * .66 * Math.SQRT2, [[0, '#001519', 0], [.25, '#001519', 0], [1, '#001519', .667]])
    // radial-gradient(ellipse at 50% 65%, #b3ffe33b, transparent 70%)
    case 'breath-flash': return ellipse(ctx, w / 2, h * .65, w / 2 * Math.SQRT2, h * .65 * Math.SQRT2, [[0, '#b3ffe3', .231], [.7, '#b3ffe3', 0]])
    case 'orbit-ring': return orbit(ctx, w, h)
    // min(55vw, 320px) ring: border 3px / 1px #dbe8c8, box-shadow 0 0 20px #c3dba666 (canvas = box + 30px around)
    case 'defeat-ring': return ring(ctx, w, 30, 3, '#dbe8c8', '#c3dba6', 10, 10, 0, .4)
    case 'defeat-ring-thin': return ring(ctx, w, 30, 1, '#dbe8c8', '#c3dba6', 10, 10, 0, .4)
    // radial-gradient(ellipse, #fffadf99, #d5e2b455 20%, transparent 65%)
    case 'defeat-core': return ellipse(ctx, w / 2, h / 2, w / 2 * Math.SQRT2, h / 2 * Math.SQRT2, [[0, '#fffadf', .6], [.2, '#d5e2b4', .333], [.65, '#d5e2b4', 0]])
    // radial-gradient(ellipse at 50% 65%, #b3b4a055, transparent 65%)
    case 'defeat-dust': return ellipse(ctx, w / 2, h * .65, w / 2 * Math.SQRT2, h * .65 * Math.SQRT2, [[0, '#b3b4a0', .333], [.65, '#b3b4a0', 0]])
  }
}

// A slash panel: linear-gradient(160deg, from, to) over the box, with an optional box-shadow 40px 0 80px glow outside it.
function slash(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, from: string, to: string, glow?: string) {
  const k = ctx.getTransform().a // shadows are in canvas pixels
  if (glow) {
    ctx.save()
    ctx.shadowColor = glow; ctx.shadowBlur = 80 * k; ctx.shadowOffsetX = 40 * k
    ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h)
    ctx.restore()
  }
  const a = 160 * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2
  const cx = x + w / 2, cy = y + h / 2
  const fill = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half)
  fill.addColorStop(0, from); fill.addColorStop(1, to)
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h)
}

// box-shadow: inset 0 0 <blur> <color> of the whole box: a frame just outside it casts its shadow inwards (the frame is clipped away).
function insetGlow(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, blur: number) {
  const k = ctx.getTransform().a
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip()
  ctx.shadowColor = color; ctx.shadowBlur = blur * k
  ctx.beginPath(); ctx.rect(-blur * 3, -blur * 3, w + blur * 6, h + blur * 6); ctx.rect(0, 0, w, h)
  ctx.fillStyle = '#000'; ctx.fill('evenodd')
  ctx.restore()
}

// The breath's orbit ring: an ellipse (border-radius 50% of its box) with a 3px border coloured only on top (#c8edc2) and right
// (#8fe9d0), and box-shadow 0 -3px 12px #9df8d644. The canvas reaches 21px past the ring's box. Each coloured side ends where
// the border's corner join meets the ellipse (the 45° line from the box corner).
function orbit(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const m = 21, a = (w - 2 * m) / 2, b = (h - 2 * m) / 2, cx = w / 2, cy = h / 2
  if (a <= 2 || b <= 2) return
  const k = ctx.getTransform().a, far = w + h
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2); ctx.clip('evenodd')
  ctx.shadowColor = '#9df8d644'; ctx.shadowBlur = 12 * k; ctx.shadowOffsetX = far * k; ctx.shadowOffsetY = -3 * k
  ctx.beginPath(); ctx.ellipse(cx - far, cy, a, b, 0, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill()
  ctx.restore()
  // Corner join: the point (t, t) from the box's top-left corner on the ellipse.
  const p = 1 / (a * a) + 1 / (b * b), q = 1 / a + 1 / b, t = (q - Math.sqrt(q * q - p)) / p
  const join = Math.atan2((t - b) / b, (t - a) / a) // upper left, between -π and -π/2
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.ellipse(cx, cy, a - 1.5, b - 1.5, 0, join, -Math.PI - join); ctx.strokeStyle = '#c8edc2'; ctx.stroke()
  ctx.beginPath(); ctx.ellipse(cx, cy, a - 1.5, b - 1.5, 0, -Math.PI - join, Math.PI + join); ctx.strokeStyle = '#8fe9d0'; ctx.stroke()
}

// Thin conic rays (15 per turn, one every 24°, angles from 12 o'clock as in CSS) under an elliptical radial mask.
// The box the CSS gradients were sized by is refW × refH, centred on the canvas.
function rays(ctx: CanvasRenderingContext2D, w: number, h: number, refW: number, refH: number, color: string, from: number, start: number, end: number, mask: [number, number][]) {
  const cx = w / 2, cy = h / 2, reach = Math.hypot(w, h)
  const rad = (deg: number) => (deg - 90) * Math.PI / 180
  ctx.fillStyle = color
  ctx.beginPath()
  for (let k = 0; k < 15; k++) {
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, reach, rad(from + k * 24 + start), rad(from + k * 24 + end))
    ctx.closePath()
  }
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-in'
  ellipse(ctx, cx, cy, refW / 2 * Math.SQRT2, refH / 2 * Math.SQRT2, mask.map(([offset, alpha]) => [offset, '#000', alpha]))
  ctx.globalCompositeOperation = 'source-over'
}

// An elliptical radial gradient over the whole canvas (CSS interpolates premultiplied: each stop keeps its color, only alpha fades).
function ellipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, stops: [number, string, number][]) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(rx, ry)
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  for (const [offset, color, alpha] of stops) gradient.addColorStop(offset, rgba(ctx, color, alpha))
  ctx.fillStyle = gradient
  const cover = 2 * Math.max(cx / rx, cy / ry, 1) + 2
  ctx.fillRect(-cover, -cover, cover * 2, cover * 2)
  ctx.restore()
}

// A circle's border with its outer and inset box-shadow glows. Gaussian blur (σ = blur radius / 2) of a straight edge
// is 0.5·erfc(d / σ√2) at distance d, which a radial gradient follows closely at these radii.
// innerAlpha / outerAlpha: the alpha of each glow's colour (0 drops it).
function ring(ctx: CanvasRenderingContext2D, size: number, margin: number, border: number, borderColor: string, glow: string, outerSigma: number, innerSigma: number, innerAlpha = 1, outerAlpha = 1) {
  const c = size / 2, outer = c - margin, inner = outer - border
  const falloff = (d: number, sigma: number) => .5 * erfc(d / (sigma * Math.SQRT2))
  const stops: [number, string, number][] = []
  for (let i = 6; i >= 0; i--) { const d = i * innerSigma / 2; if (inner - d >= 0) stops.push([(inner - d) / c, glow, innerAlpha * falloff(d, innerSigma)]) }
  if (stops.length && stops[0][0] > 0) stops.unshift([0, glow, innerAlpha * falloff(inner, innerSigma)])
  stops.push([outer / c, glow, .5 * outerAlpha])
  for (let i = 1; i <= 6; i++) { const d = i * outerSigma / 2; stops.push([Math.min(1, (outer + d) / c), glow, i === 6 ? 0 : outerAlpha * falloff(d, outerSigma)]) }
  ellipse(ctx, c, c, c, c, stops)
  ctx.beginPath()
  ctx.arc(c, c, outer - border / 2, 0, Math.PI * 2)
  ctx.lineWidth = border
  ctx.strokeStyle = borderColor
  ctx.stroke()
}

function erfc(x: number) {
  const t = 1 / (1 + .3275911 * x)
  return t * (.254829592 + t * (-.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x)
}

// The color with the given alpha, as canvas parses it (CSS hex or rgb()).
function rgba(ctx: CanvasRenderingContext2D, color: string, alpha: number) {
  ctx.fillStyle = color
  const parsed = String(ctx.fillStyle)
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(parsed)
  const [r, g, b, a] = hex ? [...hex.slice(1).map(x => parseInt(x, 16)), 1]
    : (/rgba?\(([^)]+)\)/.exec(parsed)?.[1].split(',').map(Number) ?? [0, 0, 0, 1])
  return `rgba(${r}, ${g}, ${b}, ${(a ?? 1) * alpha})`
}
