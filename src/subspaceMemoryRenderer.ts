import { MEMORY_SHOTS, memoryShotFrame } from './subspaceMemorySequence'

const TAU = Math.PI * 2
// Gradients resolve against the transform at fill time, so the fixed lights reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
// Moving bokeh stamps one pre-drawn falloff per colour instead of building a gradient per light per frame.
const bokeh = new Map<string, HTMLCanvasElement>()
function bokehSprite(color: string) {
  let sprite = bokeh.get(color)
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = sprite.height = 64
    const c = sprite.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, color); g.addColorStop(1, `${color}00`)
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); bokeh.set(color, sprite)
  }
  return sprite
}
function light(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, opacity: number, fixed = false) {
  ctx.save(); ctx.globalAlpha *= opacity
  if (fixed) {
    const frames = gradientFrames.get(ctx)!, key = `${x},${y},${radius},${color}`
    let glow = frames[0].get(key) ?? frames[1].get(key)
    if (!glow) {
      glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
      glow.addColorStop(0, color); glow.addColorStop(1, `${color}00`)
    }
    frames[0].set(key, glow)
    ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  } else ctx.drawImage(bokehSprite(color), x - radius, y - radius, radius * 2, radius * 2)
  ctx.restore()
}

// Browsers without canvas filters drew these sharp; keep that look there.
const canvasFilters = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype

// The out-of-focus awnings only slide sideways, so the blurred row is painted once per canvas size
// (at half resolution, which the blur hides) and stamped at its offset.
const AWNING_MARGIN = 12
let awnings: { key: string; canvas: HTMLCanvasElement; left: number; top: number; width: number; height: number } | null = null
function awningRow(w: number, h: number, ratio: number) {
  const scale = canvasFilters ? ratio / 2 : ratio, key = `${w},${h},${scale}`
  if (awnings?.key === key) return awnings
  const left = -w * .13 - 12 - AWNING_MARGIN, top = h * .39 - 22 - AWNING_MARGIN
  const rowWidth = w * 1.11 + 22 + AWNING_MARGIN - left, rowHeight = h * .685 + 12 + AWNING_MARGIN - top
  const canvas = awnings?.canvas ?? document.createElement('canvas')
  canvas.width = Math.ceil(rowWidth * scale); canvas.height = Math.ceil(rowHeight * scale)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale)
  // ctx.filter lengths are canvas pixels: blur(3px) on the screen canvas is 3 / ratio CSS px.
  ctx.globalAlpha = .19; if (canvasFilters) ctx.filter = `blur(${3 * scale / ratio}px)`
  for (let i = 0; i < 4; i++) {
    const x = w * (i * .32 - .13), y = h * (.39 + i % 2 * .035), width = w * .28
    ctx.fillStyle = '#312632'; ctx.fillRect(x + 4, y + 12, width - 8, h * .26)
    ctx.strokeStyle = '#d9b780'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x, y + h * .22); ctx.lineTo(x, y); ctx.lineTo(x + width, y); ctx.lineTo(x + width, y + h * .22); ctx.stroke()
    ctx.fillStyle = i % 2 ? '#765446' : '#696254'
    ctx.beginPath(); ctx.moveTo(x - 12, y - 22); ctx.lineTo(x + width + 12, y - 22); ctx.lineTo(x + width + 22, y + 7)
    for (let j = 5; j >= 0; j--) ctx.quadraticCurveTo(x + (j + .5) * width / 6, y + 20, x + j * width / 6, y + 7)
    ctx.closePath(); ctx.fill()
  }
  return awnings = { key, canvas, left, top, width: rowWidth, height: rowHeight }
}

// Three plain strokes per steam curve stand in for one stroke under blur(8px) (tools/fit_soft_strokes.py):
// [extra width in blur radii, share of the stroke's alpha].
const STEAM = [[2.904, .14], [1.573, .146], [.343, .206]] as const

/** Fleeting scenery of the festival, drawn behind each remembered character. */
export default function drawMemoryAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean, ambient = time) {
  if (time < 45 || time >= 63) return
  gradientFrames.set(ctx, [new Map(), gradientFrames.get(ctx)?.[0] ?? new Map()])
  const unit = Math.min(w, h), portrait = h > w * 1.1, ratio = ctx.canvas.width / w
  for (let index = 0; index < MEMORY_SHOTS.length; index++) {
    const shot = MEMORY_SHOTS[index], frame = memoryShotFrame(index, time)
    if (frame.opacity <= 0) continue
    const t = reduced ? 0 : ambient
    const focusX = w * (portrait ? .55 : shot.side === 'right' ? .72 : .3)
    ctx.save(); ctx.globalAlpha = frame.opacity
    light(ctx, focusX, h * .4, unit * .85, shot.motif === 'bond' ? '#5b7955' : shot.motif === 'fire' ? '#a64e30' : '#9e6c37', .4, true)
    // Out-of-focus awnings: only a trace of the place, not a literal scene change.
    if (shot.motif !== 'bond') {
      const row = awningRow(w, h, ratio)
      ctx.drawImage(row.canvas, row.left + Math.sin(t * .1) * (index % 2 ? -20 : 20), row.top, row.width, row.height)
    }
    if (shot.motif === 'lantern' || shot.motif === 'sweet') {
      const wireY = h * .17
      ctx.save(); ctx.globalAlpha *= .36; ctx.strokeStyle = '#bb996a'; ctx.lineWidth = .9
      ctx.beginPath(); ctx.moveTo(-20, wireY - 20); ctx.quadraticCurveTo(w * .52, wireY + h * .13, w + 20, wireY - 35); ctx.stroke()
      for (let i = 0; i < 7; i++) {
        const p = (i + .3) / 7, x = p * w, y = wireY + Math.sin(p * Math.PI) * h * .06
        const r = unit * (.012 + i % 3 * .005)
        light(ctx, x, y + r * 1.4, r * 5, '#efb164', .75, true)
        ctx.fillStyle = i % 2 ? '#ad8052' : '#b55d41'; ctx.beginPath(); ctx.ellipse(x, y + r * 1.5, r, r * 1.35, 0, 0, TAU); ctx.fill()
        ctx.strokeStyle = '#f8dda4'; ctx.lineWidth = .55
        for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.ellipse(x, y + r * (1.5 + j * .6), r * .92, r * .18, 0, 0, Math.PI); ctx.stroke() }
        ctx.fillStyle = '#372c29'; ctx.fillRect(x - r * .58, y, r * 1.16, 3); ctx.fillRect(x - r * .58, y + r * 2.7, r * 1.16, 3)
      }
      ctx.restore()
    }
    if (shot.motif === 'sweet' || shot.motif === 'fire') {
      // blur(8px) is 8 canvas pixels: the soft strokes widen by multiples of that radius in CSS px.
      const sigma = 8 / ratio
      ctx.save(); ctx.strokeStyle = shot.motif === 'sweet' ? '#f1d6a4' : '#e49e65'
      for (let i = 0; i < 4; i++) {
        const x = focusX + (i - 1.5) * unit * .12, y = h * .67, width = 7 + i
        ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 60, y - unit * .2, x + Math.sin(t * .35 + i) * 90, y - unit * .28, x + 20, y - unit * .5)
        if (!canvasFilters) { ctx.globalAlpha = frame.opacity * .055; ctx.lineWidth = width; ctx.stroke(); continue }
        // The fit is for width = 1.5 radii; thinner or wider lines scale the peak about linearly.
        const alpha = frame.opacity * .055 * Math.min(1.3, width / sigma / 1.5)
        for (const [extra, share] of STEAM) { ctx.globalAlpha = alpha * share; ctx.lineWidth = width + extra * sigma; ctx.stroke() }
      }
      ctx.restore()
    }
    // Nearby bokeh drifts more quickly than distant sparks: depth without a shake.
    for (let i = 0; i < (reduced ? 10 : 27); i++) {
      const depth = .3 + i % 5 * .17, x = (i * .618034 % 1) * w + Math.sin(i + t * .12) * 15
      const y = (((i * .173 % 1) * h - t * (9 + depth * 8)) % h + h) % h
      light(ctx, x, y, unit * (.004 + depth * .009), shot.color, depth * (shot.motif === 'fire' ? .32 : .18))
    }
    // The last recollection draws its light down into the party's revival.
    if (shot.motif === 'bond') {
      ctx.save(); ctx.strokeStyle = '#dfdca0'; ctx.lineWidth = 1.2
      for (let i = 0; i < 8; i++) {
        const p = reduced ? i / 8 : (t * .17 + i / 8) % 1
        ctx.globalAlpha = frame.opacity * Math.sin(p * Math.PI) * .45
        ctx.beginPath(); ctx.moveTo(w * (i % 2 ? 1.05 : -.05), h * (.18 + i * .055))
        ctx.bezierCurveTo(focusX, h * .15, w * (.3 + i * .05), h * .64, w * .5, h * (.72 + p * .02)); ctx.stroke()
      }
      ctx.restore()
    }
    ctx.restore()
  }
}
