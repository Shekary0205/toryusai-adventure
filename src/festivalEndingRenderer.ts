import type { EndingScene } from './festivalEndingSequence'
import drawAwakening, { type EndingArtwork } from './festivalAwakeningRenderer'
import drawSeal from './festivalSealRenderer'

const TAU = Math.PI * 2
const random = (n: number) => { const v = Math.sin(n * 127.1 + 41) * 43758.5453; return v - Math.floor(v) }
const clamp = (v: number) => Math.max(0, Math.min(1, v))

export default function drawEndingEffects(ctx: CanvasRenderingContext2D, w: number, h: number, scene: EndingScene, elapsed: number, reduced: boolean, artwork?: EndingArtwork) {
  const t = elapsed / 1000, motion = reduced ? 0 : t, u = Math.min(w, h)
  const cx = w / 2, cy = h * .4
  const celebratory = ['return', 'applause', 'reunion', 'end'].includes(scene)
  ctx.clearRect(0, 0, w, h)
  const glow = (x: number, y: number, radius: number, color: string, alpha: number) => {
    if (radius <= 0) return
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, color); g.addColorStop(1, 'transparent')
    ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.restore()
  }
  if (scene === 'warning' || scene === 'rampage' || scene === 'promise') {
    const power = scene === 'rampage' ? Math.min(1, t / 2) : .25
    glow(cx, cy, u * .7, '#9145ab', .22 + power * .22)
    ctx.save(); ctx.translate(cx, cy)
    // Spiralling tendrils pull inward, then break across the edge of the frame.
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * TAU + motion * .19
      ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(22, 0)
      ctx.bezierCurveTo(u * .15, -u * .2, u * .5, u * .24, u, Math.sin(i * 3 + motion) * u * .2)
      ctx.strokeStyle = i % 3 ? '#b589d84a' : '#d8a8fc77'; ctx.lineWidth = 1 + power * (i % 3); ctx.stroke(); ctx.restore()
    }
    ctx.restore()
  }
  if (['awakening', 'seal', 'farewell'].includes(scene)) drawAwakening(ctx, w, h, scene, elapsed, reduced, artwork)
  drawSeal(ctx, w, h, scene, elapsed, reduced, artwork)
  if (scene === 'return' && t < 4.8) {
    const p = clamp(t / 4.8)
    glow(cx, cy, u * (.25 + p), '#fff1d8', Math.sin(p * Math.PI) * .6)
    for (let i = 0; i < 14; i++) {
      const d = ((i / 14 + motion * .26) % 1)
      ctx.beginPath(); ctx.ellipse(cx, cy, u * (.05 + d * 1.1), u * (.08 + d * 1.3), -.15, 0, TAU)
      ctx.strokeStyle = `rgba(240,210,255,${(1 - d) * .5})`; ctx.lineWidth = 1 + d * 3; ctx.stroke()
    }
  }
  // Deterministic particles: petals in the void, foil confetti over the stage.
  const count = scene === 'awakening' ? 0 : reduced ? 18 : celebratory ? 110 : 65
  for (let i = 0; i < count; i++) {
    const speed = .025 + random(i + 100) * .065
    const y = ((random(i) + motion * speed) % 1) * (h + 80) - 40
    const x = random(i + 200) * w + Math.sin(motion * .7 + i) * (reduced ? 0 : 35)
    const size = 2 + random(i + 300) * (celebratory ? 5 : 3)
    ctx.save(); ctx.translate(x, y); ctx.rotate(motion * (i % 2 ? 1 : -1) + i)
    ctx.globalAlpha = celebratory ? .4 + random(i + 400) * .45 : .18 + random(i + 400) * .5
    ctx.fillStyle = celebratory ? ['#f2d388', '#caa1e7', '#f5aeba', '#a4d5c8'][i % 4] : ['#d2a6ef', '#f4d9a4', '#baa4e0'][i % 3]
    if (celebratory) ctx.fillRect(-size / 2, -size, size, size * 2)
    else { ctx.beginPath(); ctx.ellipse(0, 0, size * .6, size * 1.4, 0, 0, TAU); ctx.fill() }
    ctx.restore()
  }
  if (scene === 'applause' && !reduced) {
    for (let b = 0; b < 3; b++) {
      const age = (t + b * .95) % 3, x = w * [.2, .8, .5][b], y = h * [.3, .24, .18][b]
      if (age > 1.9) continue
      for (let i = 0; i < 28; i++) {
        const a = i / 28 * TAU, r = age * u * .17
        ctx.globalAlpha = clamp(1 - age / 1.9); ctx.fillStyle = b % 2 ? '#e1b9ff' : '#ffdf98'
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + age * age * 12, 2, 0, TAU); ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }
}
