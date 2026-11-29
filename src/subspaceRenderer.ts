import { subspaceFrame } from './subspaceSequence'
import drawSubspaceFall, { getSubspaceFallArt } from './subspaceFallRenderer'
import drawMemoryAtmosphere from './subspaceMemoryRenderer'
import { perfCount } from './perf'

const TAU = Math.PI * 2
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const embers: number[][] = Array.from({ length: 42 }, () => [])
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
function reuseGradient(ctx: CanvasRenderingContext2D, key: string, make: () => CanvasGradient) {
  let frames = gradientFrames.get(ctx)
  if (!frames) gradientFrames.set(ctx, frames = [new Map(), new Map()])
  const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make()
  frames[0].set(key, gradient)
  return gradient
}
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const gradient = reuseGradient(ctx, `glow,${x},${y},${r},${color}`, () => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color); g.addColorStop(1, `${color.slice(0, 7)}00`)
    return g
  })
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = gradient; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore()
}

/** Story poses can wait for input while the atmosphere continues to breathe. */
export default function drawSubspace(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean, ambient = time) {
  const { phase, age } = subspaceFrame(time), t = reduced ? 0 : ambient
  const cx = w * .5, cy = h * .46, unit = Math.min(w, h)
  gradientFrames.set(ctx, [new Map(), gradientFrames.get(ctx)?.[0] ?? new Map()])
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, w, h)
  const hope = clamp((time - 23) / 10), rise = clamp((time - 63) / 3.8), enemy = clamp((time - 75) / 3)
  const recollection = clamp(time - 44) * (1 - clamp((time - 62.1) / .9))
  glow(ctx, w * (.5 - enemy * .22), cy, Math.max(w, h) * .65, '#302151', .3 + hope * .3)
  drawMemoryAtmosphere(ctx, w, h, time, reduced, ambient)
  // One distant ember becomes the warm axis around which the memories gather.
  if (hope > 0) {
    const sourceX = cx - enemy * w * .27
    glow(ctx, sourceX, h * .39, unit * (.22 + hope * .6), '#efb85a', hope * (.16 + rise * .18))
    ctx.save(); ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 7; i++) {
      const x = sourceX + Math.sin(t * .14 + i * 2) * w * .23 * hope
      const beam = reuseGradient(ctx, `beam,${h}`, () => {
        const g = ctx.createLinearGradient(0, 0, 0, h * .86)
        g.addColorStop(0, '#ffe7a800'); g.addColorStop(.35, '#edc27522'); g.addColorStop(1, '#efbd5e00')
        return g
      })
      ctx.fillStyle = beam; ctx.globalAlpha = hope * (1 - enemy * .7) * (1 - recollection * .82)
      ctx.beginPath(); ctx.moveTo(x - w * .006, 0); ctx.lineTo(x + w * .006, 0)
      ctx.lineTo(sourceX + (i - 3) * w * .09, h * .82); ctx.closePath(); ctx.fill()
    }
    ctx.restore()
  }
  // Sparse suspended ash in the void; hundreds of rising embers after the call.
  // Embers sharing a depth, colour and the first-35 ash flag share one alpha, so each such group is one fill.
  const count = reduced ? 22 : perfCount(150)
  for (const group of embers) group.length = 0
  for (let i = 0; i < count; i++) embers[i % 7 * 6 + (i < 35 ? 3 : 0) + (hope ? i % 4 ? 0 : 1 : 2)].push(i)
  embers.forEach((group, key) => {
    if (!group.length) return
    const depth = .2 + Math.floor(key / 6) / 7, ash = key % 6 >= 3, tone = key % 3
    const alpha = depth * ((ash ? .08 : 0) * (1 - hope) + hope * .75)
    if (alpha <= 0) return
    ctx.globalAlpha = alpha; ctx.fillStyle = tone === 0 ? '#f8db9b' : tone === 1 ? '#e6dbff' : '#b0a7cc'
    ctx.beginPath()
    for (const i of group) {
      const speed = 5 + i % 11 * 2
      const x = ((i * 137.507 + Math.sin(t * .17 + i) * 18) % w + w) % w
      const y = ((i * 97.39 - t * speed) % h + h) % h
      if (hope && i % 6 === 0) {
        // A 2x6 sliver turned by (i + t * .16), added as its four corners.
        const a = i + t * .16, cos = Math.cos(a), sin = Math.sin(a)
        ctx.moveTo(x - cos + 3 * sin, y - sin - 3 * cos); ctx.lineTo(x + cos + 3 * sin, y + sin - 3 * cos)
        ctx.lineTo(x + cos - 3 * sin, y + sin + 3 * cos); ctx.lineTo(x - cos - 3 * sin, y - sin + 3 * cos); ctx.closePath()
      } else { const r = .5 + depth * (hope ? 1.6 : .6); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU) }
    }
    ctx.fill()
  })
  ctx.globalAlpha = 1
  if (time >= 45 && time < 75 && !reduced) {
    // Keep particle phase continuous when the scene changes around it.
    const strength = clamp((time - 45) / 3) * (1 - clamp(time - 74))
    ctx.save(); ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 18; i++) {
      const p = (t * .13 + i / 18) % 1, angle = i * 2.39996 + p * .8
      const distance = (1 - p) * unit * .85
      const x = cx + Math.cos(angle) * distance, y = h * .58 + Math.sin(angle) * distance * .65
      ctx.globalAlpha = Math.sin(p * Math.PI) * strength * (rise ? .65 : .22)
      ctx.strokeStyle = i % 3 ? '#efd09a' : '#d9c0fc'; ctx.lineWidth = rise ? 1.6 : .8
      ctx.beginPath(); ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x - Math.sin(angle) * 30, y + Math.cos(angle) * 20, x + Math.cos(angle) * 45 * p, y + Math.sin(angle) * 28 * p); ctx.stroke()
    }
    ctx.restore()
  }
  if (time >= 63) {
    // The ring is a physical pool of light beneath the party, growing on revival.
    ctx.save(); ctx.globalAlpha = rise; ctx.translate(cx - enemy * w * .23, h * .72)
    const radius = unit * (.3 + rise * .23)
    for (let i = 0; i < 5; i++) {
      const r = radius + i * 15 + Math.sin(t * .8 + i) * (reduced ? 0 : 5)
      ctx.strokeStyle = i % 2 ? '#f6ce8155' : '#f6ce81a0'; ctx.lineWidth = i === 0 ? 2 : .6
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * .24, 0, 0, TAU); ctx.stroke()
    }
    // The 48 ticks never overlap: the short and the long ones are one stroke each.
    ctx.strokeStyle = '#ffdc9470'
    for (const long of [false, true]) {
      ctx.lineWidth = long ? 2 : 1; ctx.beginPath()
      for (let i = long ? 0 : 1; i < 48; i += long ? 4 : 1) {
        if (!long && i % 4 === 0) continue
        const a = i / 48 * TAU + t * .025
        ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius * .24)
        ctx.lineTo(Math.cos(a) * (radius + (long ? 13 : 5)), Math.sin(a) * (radius + (long ? 13 : 5)) * .24)
      }
      ctx.stroke()
    }
    ctx.restore()
  }
  if (phase === 'rise' && !reduced) {
    for (let i = 0; i < 3; i++) {
      const p = clamp((age - i * .45) / 3)
      if (p <= 0 || p >= 1) continue
      ctx.save(); ctx.globalAlpha = (1 - p) * .75; ctx.strokeStyle = '#ffe1a5'; ctx.lineWidth = 2 + (1 - p) * 6
      ctx.beginPath(); ctx.ellipse(cx, h * .61, unit * p * 1.6, unit * p * .8, -.1, 0, TAU); ctx.stroke(); ctx.restore()
    }
    glow(ctx, cx, h * .6, unit * .9, '#ffe7b0', Math.max(0, 1 - age / 2) * .35)
  }
  if (enemy) {
    const ex = w * .72, ey = h * .42
    glow(ctx, ex, ey, unit * .58, '#8545ad', enemy * .36)
    ctx.save(); ctx.globalAlpha = enemy; ctx.translate(ex, ey)
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39996 + t * .014, r = unit * (.22 + i % 4 * .04)
      ctx.save(); ctx.rotate(a); ctx.fillStyle = i % 4 ? '#170d24' : '#ae8bd74d'
      ctx.beginPath(); ctx.moveTo(r, -4); ctx.lineTo(r + unit * (.11 + i % 3 * .03), -20); ctx.lineTo(r + unit * .08, 15); ctx.closePath(); ctx.fill(); ctx.restore()
    }
    ctx.restore()
    if (time < 78 && !reduced) {
      // A single spreading fracture reveals the enemy, without flashing.
      const p = clamp((time - 75) / 3)
      ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * .8; ctx.strokeStyle = '#dbc0f9'; ctx.lineWidth = 1.8
      ctx.beginPath(); ctx.moveTo(w * .64, 0); ctx.lineTo(w * .55, h * .3); ctx.lineTo(w * .62, h * .42); ctx.lineTo(w * .47, h * .68); ctx.lineTo(w * .51, h); ctx.stroke()
      ctx.restore()
    }
  }
  drawSubspaceFall(ctx, w, h, time, reduced, getSubspaceFallArt())
  // The eyelids close over the characters before the first voice, then reopen.
  const shut = time >= 7 && time < 29 ? clamp((time - 12) / 10) * (1 - clamp((time - 23) / 6)) : 0
  const vignette = reuseGradient(ctx, `vignette,${cx},${cy},${unit},${w},${h}`, () => {
    const g = ctx.createRadialGradient(cx, cy, unit * .16, cx, cy, Math.max(w, h) * .7)
    g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000000dc')
    return g
  })
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h)
  if (shut) {
    const lid = h * .46 * shut
    const top = ctx.createLinearGradient(0, lid - 35, 0, lid + 55)
    top.addColorStop(0, '#020207'); top.addColorStop(1, '#02020700')
    ctx.fillStyle = top; ctx.fillRect(0, 0, w, lid + 55)
    ctx.save(); ctx.translate(0, h); ctx.scale(1, -1); ctx.fillRect(0, 0, w, lid + 55); ctx.restore()
  }
}
