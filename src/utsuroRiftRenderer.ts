import { glowPolyline, shadowSigma } from './utsuroFxRenderer'

// Fictional fragments belong to the broken world, never to application state.
const FRAGMENTS = [
  '∂Ψ / ∂t = −iĤΨ', 'world.restore(memory);', 'Σ memory[n] → ∞',
  'for (t = ∞; t > 0; t--) {', 'lim x→∞ M(x) ≠ 0', 'void.erase(origin);',
  '∇ × world = undefined', '∫ past dt = future + C', 'reality.splice(0, ∞);',
  'while (記憶 !== null)', 'Δspace · Δtime ≥ ℏ/2', 'throw new VoidError();',
  'const us = memories.join();', 'f(t) = e^(−λt) + 想い', '0x004D : LOST_TIME',
  '|yesterday〉 + |tomorrow〉', 'return { 光, 声, 絆 };', '01001101 01000101',
] as const
const TAU = Math.PI * 2
const edgePoints = new Float64Array(41 * 2)
export const riftRandom = (seed: number) => { const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const fract = (n: number) => n - Math.floor(n)
// Gradients resolve against the transform at fill time; each slot keeps its last object while the inputs are unchanged.
const gradientSlots = new WeakMap<CanvasRenderingContext2D, Map<string, [string, CanvasGradient]>>()
function reuseGradient(ctx: CanvasRenderingContext2D, slot: string, key: string, make: () => CanvasGradient) {
  let slots = gradientSlots.get(ctx)
  if (!slots) gradientSlots.set(ctx, slots = new Map())
  const kept = slots.get(slot)
  if (kept && kept[0] === key) return kept[1]
  const gradient = make()
  slots.set(slot, [key, gradient])
  return gradient
}

type Rift = { x: number; y: number; height: number; width: number; angle: number; time: number; seed: number; spread: number; intensity?: number; fragments?: number; quiet?: { x: number; y: number; radiusX: number; radiusY: number } }

/** A dark opening with stepped electronic edges, internal depth and emitted text. */
export default function drawElectronicRift(ctx: CanvasRenderingContext2D, r: Rift) {
  const { height: h, width: w, time: t, seed } = r, intensity = r.intensity ?? 1, opacity = ctx.globalAlpha
  const edge = (u: number, side: number) => {
    const tooth = riftRandom(Math.floor(u * 28) + seed * 32 + side * 7)
    const belly = Math.sin(Math.PI * u) ** .68
    return (side * w * (.28 + tooth * .55) * belly + Math.sin(u * 14 + seed) * w * .17) * (1 + Math.sin(t * .8 + u * 8) * .06)
  }
  const path = (side: number, reverse = false) => {
    for (let n = 0; n <= 40; n++) {
      const u = reverse ? 1 - n / 40 : n / 40, x = edge(u, side), y = (u - .5) * h
      n === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
  }
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.angle)
  const glow = reuseGradient(ctx, 'rift', `${h}`, () => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, h * .63)
    g.addColorStop(0, '#6277ef24'); g.addColorStop(.45, '#8371c713'); g.addColorStop(1, '#6d76df00')
    return g
  })
  ctx.save(); ctx.scale(.6, 1); ctx.fillStyle = glow; ctx.fillRect(-h, -h, h * 2, h * 2); ctx.restore()

  ctx.beginPath(); path(-1)
  for (let i = 40; i >= 0; i--) ctx.lineTo(edge(i / 40, 1), (i / 40 - .5) * h)
  ctx.closePath(); ctx.fillStyle = '#01020b'; ctx.fill()
  // Stacked text disappears into the depth of the opening and escapes at its edges.
  ctx.save(); ctx.clip()
  ctx.fillStyle = '#78a7fd22'; ctx.fillRect(-w * .35, -h / 2, w * .7, h)
  for (let i = 0; i < 28; i++) {
    const y = (fract(i / 28 + t * .048) - .5) * h
    ctx.font = `${8 + i % 3}px ui-monospace, monospace`; ctx.fillStyle = i % 3 ? '#9adbff88' : '#d8b5efbb'
    ctx.fillText(FRAGMENTS[(i + seed) % FRAGMENTS.length], -w * .8 + Math.sin(t + i) * 6, y)
  }
  ctx.restore()

  // Uneven, branching circuits make this a tear through matter, rather than a gate.
  // The edge glows were canvas shadows (shadowBlur 20 and 5, in device px) on a canvas of up to 1.5 device px per CSS px.
  const sigma = shadowSigma(1.5)
  const trace = () => { ctx.beginPath(); for (let n = 0; n <= 40; n++) if (n) ctx.lineTo(edgePoints[n * 2], edgePoints[n * 2 + 1]); else ctx.moveTo(edgePoints[0], edgePoints[1]) }
  for (const side of [-1, 1]) {
    const glow = side < 0 ? '#559fff' : '#bf79ee'
    for (let n = 0; n <= 40; n++) { edgePoints[n * 2] = edge(n / 40, side); edgePoints[n * 2 + 1] = (n / 40 - .5) * h }
    glowPolyline(ctx, edgePoints, 41, 1.4 * intensity, 20 * sigma, glow)
    trace(); ctx.strokeStyle = side < 0 ? '#75d9f1' : '#bb8aef'; ctx.lineWidth = 1.4 * intensity; ctx.stroke()
    // The fine highlight's own tight glow is as translucent as the highlight (b3).
    glowPolyline(ctx, edgePoints, 41, .6, 5 * sigma, glow, .7)
    trace(); ctx.strokeStyle = '#ddf5ffb3'; ctx.lineWidth = .6; ctx.stroke()
    for (let i = 0; i < 7; i++) {
      const u = .08 + i * .135, x = edge(u, side), y = (u - .5) * h
      const len = (10 + riftRandom(i + seed * 19) * 27) * intensity
      ctx.strokeStyle = side < 0 ? '#85d6f057' : '#c5a0f057'; ctx.lineWidth = .8
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * len * .4, y + 4); ctx.lineTo(x + side * len * .4, y + 15); ctx.lineTo(x + side * len, y + 15); ctx.stroke()
      ctx.fillStyle = '#b1d4ed8c'; ctx.fillRect(x + side * len - 1, y + 14, 2, 2)
    }
  }
  // Every fragment has an emitter on the tear. Progress zero is always inside it.
  for (let i = 0; i < (r.fragments ?? 32); i++) {
    const side = i % 2 ? 1 : -1, progress = fract(t * (.057 + i % 5 * .009) + riftRandom(i + seed * 80))
    const u = .08 + riftRandom(i + seed * 33) * .84, originY = (u - .5) * h
    const distance = r.spread * (.35 + riftRandom(i + 91) * .65)
    const x = edge(u, side) * .55 + side * progress ** 1.3 * distance
    const y = originY + Math.sin(progress * 2.6 + i) * progress * h * .2 + (u - .5) * progress * h * .32
    const textMiddle = x + (side < 0 ? -progress * 95 : 0) + 65
    const worldX = r.x + Math.cos(r.angle) * textMiddle - Math.sin(r.angle) * y
    const worldY = r.y + Math.sin(r.angle) * textMiddle + Math.cos(r.angle) * y
    const clearance = r.quiet ? Math.min(1, Math.hypot((worldX - r.quiet.x) / r.quiet.radiusX, (worldY - r.quiet.y) / r.quiet.radiusY)) : 1
    const alpha = Math.sin(Math.PI * progress) ** .6 * (.36 + i % 3 * .13) * intensity * (.14 + .86 * clearance ** 2)
    ctx.save(); ctx.translate(x, y); ctx.rotate(-r.angle * progress + side * progress * .12)
    ctx.globalAlpha = alpha * opacity
    ctx.font = `${8 + progress * 5 + i % 3}px ui-monospace, SFMono-Regular, Consolas, monospace`
    ctx.fillStyle = i % 3 ? '#a7d8ed' : '#d5b6e9'
    ctx.fillText(FRAGMENTS[(i + seed * 3) % FRAGMENTS.length], side < 0 ? -progress * 95 : 0, 0)
    ctx.restore()
    if (i % 4 === 0) {
      ctx.strokeStyle = `rgba(134,196,242,${alpha * .14})`; ctx.lineWidth = .6
      ctx.beginPath(); ctx.moveTo(edge(u, side), originY); ctx.quadraticCurveTo(x * .6, originY, x, y); ctx.stroke()
      ctx.fillStyle = `rgba(190,226,255,${alpha})`; ctx.fillRect(x, y, 2, 2)
    }
  }
  for (let i = 0; i < 16; i++) {
    const p = fract(t * .11 + i * .618), a = i * 2.399, distance = 8 + p * r.spread * .4
    const x = Math.cos(a) * distance, y = (riftRandom(i + seed) - .5) * h + Math.sin(a) * distance
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + p); ctx.strokeStyle = `rgba(143,187,235,${(1 - p) * .3})`; ctx.strokeRect(-2, -2, 3 + i % 4 * 2, 3); ctx.restore()
  }
  ctx.restore()
}

export function drawMonitorWarp(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean) {
  ctx.clearRect(0, 0, w, h)
  const p = Math.min(1, time / 2), size = Math.min(w, h), open = Math.min(1, Math.max(0, (p - .15) / .4))
  ctx.save(); ctx.translate(w / 2, h / 2)
  const glow = reuseGradient(ctx, 'warp', `${size}`, () => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .62)
    g.addColorStop(0, '#729ae347'); g.addColorStop(.4, '#716fbd22'); g.addColorStop(1, '#716fbd00')
    return g
  })
  ctx.fillStyle = glow; ctx.fillRect(-w / 2, -h / 2, w, h)
  if (!reduced) {
    for (let i = 0; i < 7; i++) {
      const radius = size * (.12 + i * .065) * (1 - Math.sin(p * Math.PI) * .35)
      ctx.save(); ctx.rotate(i * .3 + time * .35); ctx.strokeStyle = i % 2 ? '#b494e34f' : '#8ecfe354'; ctx.lineWidth = .8
      ctx.setLineDash([Math.max(6, radius * .4), 14, 2, 19]); ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * (.2 + open * .44), 0, 0, TAU); ctx.stroke(); ctx.restore()
    }
    for (let i = 0; i < 32; i++) {
      const a = i * 2.399 + time * .15, distance = (1 - fract(time * .33 + i * .13)) * size * .8
      ctx.strokeStyle = '#a1cde740'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * distance, Math.sin(a) * distance * .65); ctx.lineTo(Math.cos(a) * (distance + 14), Math.sin(a) * (distance + 14) * .65); ctx.stroke()
    }
  }
  ctx.restore()
  if (p < .94) {
    ctx.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 3)
    drawElectronicRift(ctx, { x: w / 2, y: h / 2, width: (6 + open * 32), height: size * (.15 + open * .9), angle: reduced ? 0 : -.18 * (1 - p), time, seed: 7, spread: size * .55 })
    ctx.globalAlpha = 1
  }
}
