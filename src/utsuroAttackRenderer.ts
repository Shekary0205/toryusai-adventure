import type { UtsuroAttackEvent } from './utsuroAttacks'
import { drawGlow, glowSprite } from './utsuroFxRenderer'

export type AttackPoint = { x: number; y: number }
const TAU = Math.PI * 2
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3
const random = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
// The radial glow is the same gradient for a tint at any size, so it is drawn once and scaled.
const glows = new Map<string, HTMLCanvasElement>()
const glowFor = (tint: string) => {
  let sprite = glows.get(tint)
  if (!sprite) glows.set(tint, sprite = glowSprite([[0, tint + 'b0'], [.18, tint + '55'], [1, tint + '00']]))
  return sprite
}

// Canvas owns only the artwork. The React controller owns the attack lifecycle.
export default function drawUtsuroAttack(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, event: UtsuroAttackEvent, origin: AttackPoint, targets: AttackPoint[], reduced: boolean) {
  ctx.clearRect(0, 0, w, h)
  const { move, guarded } = event
  const t = elapsed / 1000, hit = move.impactMs / 1000, end = move.durationMs / 1000
  const scale = Math.min(w, h), fade = 1 - clamp((t - end + .5) / .5)
  const charge = clamp(t / (hit - .35)), after = t - hit
  const cx = origin.x, cy = origin.y
  const color = move.color, light = move.light
  const glow = (x: number, y: number, r: number, strength = 1, tint: string = color) => {
    if (r <= 0 || strength <= 0) return
    drawGlow(ctx, glowFor(tint), x, y, r, clamp(strength))
  }
  const ring = (x: number, y: number, r: number, ry: number, alpha: number, width = 1.5, rotation = 0) => {
    if (r <= 0 || ry <= 0 || alpha <= 0) return
    ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.strokeStyle = light; ctx.lineWidth = width
    ctx.beginPath(); ctx.ellipse(x, y, r, ry, rotation, 0, TAU); ctx.stroke(); ctx.restore()
  }
  const line = (x: number, y: number, x2: number, y2: number, width: number, alpha = 1) => {
    ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.lineCap = 'round'
    ctx.strokeStyle = color; ctx.lineWidth = width * 4; ctx.globalAlpha *= .18
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke()
    ctx.globalAlpha /= .18; ctx.strokeStyle = light; ctx.lineWidth = width
    ctx.stroke(); ctx.restore()
  }
  ctx.save(); ctx.globalAlpha = fade
  if (reduced) {
    // No zoom, camera shake, flashes, or flying particles in reduced motion.
    glow(cx, cy, scale * .32, .35)
    ring(cx, cy, scale * .18, scale * .18, .55)
    for (const p of targets) ring(p.x, p.y, 30, 14, .7)
    ctx.restore(); return
  }
  const recoil = after > 0 && after < .3 ? (1 - after / .3) * 4 : 0
  ctx.translate(Math.sin(t * 93) * recoil, Math.cos(t * 77) * recoil)
  glow(cx, cy, scale * (.2 + charge * .25), .35 * (1 - clamp(after * 2)))

  // Fine concentric seals and inward sparks establish the anticipation beat.
  if (t < hit) {
    const r = scale * (.13 + charge * .05)
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .36)
    ring(0, 0, r, r, charge * .65)
    ctx.setLineDash([2, 9]); ring(0, 0, r * 1.14, r * 1.14, charge * .45); ctx.setLineDash([])
    for (let i = 0; i < 12; i++) {
      const angle = i * TAU / 12
      line(Math.cos(angle) * r * .92, Math.sin(angle) * r * .92, Math.cos(angle) * r, Math.sin(angle) * r, 1, .6 * charge)
    }
    ctx.restore()
    for (let i = 0; i < 42; i++) {
      const phase = (t * .65 + random(i)) % 1, a = i * 2.399 + t * .2
      const d = scale * (.03 + (1 - phase) ** 1.5 * .56)
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .7
      line(x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 1, Math.sin(phase * Math.PI) * .7)
    }
  }

  if (move.kind === 'wave') {
    // A stack of deep, tilted wavefronts grows out from the caster toward the party.
    for (let i = 0; i < 7; i++) {
      const p = (t - .7 - i * .065) / (hit - .7)
      if (p < 0 || p > 1.7) continue
      const spread = ease(p / 1.5), y = cy + (h * .9 - cy) * clamp(p)
      const radius = scale * (.06 + spread * .95)
      glow(cx, y, radius, .12 * (1 - clamp((p - 1) * 1.5)))
      ring(cx, y, radius, radius * .22, .9 * (1 - clamp((p - 1) * 1.5)), 2.5 + i % 2 * 2)
      ring(cx, y - 6, radius * .96, radius * .2, .25, 1)
    }
  } else if (move.kind === 'rift') {
    const target = targets[0] ?? { x: w / 2, y: h * .84 }
    for (let i = 0; i < 3; i++) {
      const p = (t - (hit - .4) - i * .15) / .45
      if (p < 0 || p > 2.5) continue
      const a = [-.6, .65, -.22][i], length = scale * 1.3
      const x = cx + (target.x - cx) * .45, y = cy + (target.y - cy) * (.48 + i * .1)
      const cut = ease(p), tail = clamp(p - .55)
      ctx.save(); ctx.translate(x, y); ctx.rotate(a)
      const alpha = 1 - clamp((p - 1) / 1.5)
      // A dark split between two luminous edges leaves a dimensional wound.
      ctx.globalAlpha *= alpha; ctx.fillStyle = '#080310'
      ctx.beginPath(); ctx.moveTo(-length / 2, 0); ctx.lineTo(0, -18 * Math.sin(clamp(p) * Math.PI / 2)); ctx.lineTo(length * (cut - .5), 0); ctx.lineTo(0, 18); ctx.closePath(); ctx.fill()
      line(length * (tail - .5), -3, length * (cut - .5), -3, 3.5, alpha)
      line(-length * .4, 9, length * (cut - .5), 5, 1, alpha * .65)
      ctx.restore()
    }
  } else if (move.kind === 'meteor') {
    // Meteors have individually staggered, depth-scaled heads and long tails.
    for (let i = 0; i < 25; i++) {
      const start = .58 + random(i + 80) * .62
      const p = (t - start) / (.52 + random(i + 9) * .42)
      if (p < 0 || p > 1.5) continue
      const tx = w * (.06 + random(i + 31) * .88), ty = h * (.7 + random(i + 20) * .25)
      const sx = tx + w * .22, sy = -h * .12
      const x = sx + (tx - sx) * clamp(p), y = sy + (ty - sy) * clamp(p)
      const size = 1.5 + random(i + 50) * 3
      if (p <= 1) {
        const g = ctx.createLinearGradient(x + w * .06, y - h * .24, x, y)
        g.addColorStop(0, color + '00'); g.addColorStop(.8, color + '80'); g.addColorStop(1, light)
        ctx.strokeStyle = g; ctx.lineWidth = size; ctx.beginPath(); ctx.moveTo(x + w * .06, y - h * .24); ctx.lineTo(x, y); ctx.stroke()
        glow(x, y, size * 9, .7)
        ctx.fillStyle = light; ctx.fillRect(x - size / 2, y - size, size, size * 2)
      } else {
        ring(tx, ty, (p - 1) * 100, (p - 1) * 34, 1 - (p - 1) * 2, 2)
      }
    }
  } else if (move.kind === 'chains') {
    const target = targets[0] ?? { x: w / 2, y: h * .84 }
    for (let strand = 0; strand < 4; strand++) {
      const sx = strand % 2 ? w + 30 : -30, sy = strand < 2 ? h * .24 : h * .88
      const reach = ease((t - .7 - strand * .08) / .68)
      if (reach <= 0) continue
      const release = after > .28 ? clamp((after - .28) / .65) : 0
      const count = Math.ceil(Math.hypot(target.x - sx, target.y - sy) / 15)
      for (let i = 0; i < count * reach; i++) {
        const f = i / (count - 1), bow = Math.sin(f * Math.PI) * (strand % 2 ? 28 : -28)
        const x = sx + (target.x - sx) * f + Math.sin(i * 3 + strand) * release * 90
        const y = sy + (target.y - sy) * f + bow + release * i * 5
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(target.y - sy, target.x - sx) + Math.sin(f * Math.PI) * .12 + release * i)
        ctx.globalAlpha *= 1 - release
        ctx.fillStyle = '#06191c'; ctx.strokeStyle = '#174b52'; ctx.lineWidth = 5
        ctx.beginPath(); ctx.ellipse(0, 0, 10, i % 2 ? 2.8 : 6, 0, 0, TAU); ctx.fill(); ctx.stroke()
        ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke()
        ctx.strokeStyle = light; ctx.lineWidth = .7; ctx.stroke(); ctx.restore()
      }
    }
    if (t > 1.25) {
      ring(target.x, target.y, 36 + Math.sin(t * 8) * 3, 36, .8 * (1 - clamp(after)), 2)
      glow(target.x, target.y, 95, .5 * (1 - clamp(after)))
    }
  } else {
    // An accretion disk turns edge-on; its collapse releases a single wide beam.
    const collapse = after >= -.22 ? 1 - ease((after + .22) / .24) : 1
    const r = scale * (.035 + charge * .18) * Math.max(.015, collapse)
    if (after < .08) {
      glow(cx, cy, r * 2.6, .9)
      for (let i = 0; i < 5; i++) ring(cx, cy, r * (1.1 + i * .11), r * (.2 + i * .045), .7 - i * .1, 2, -.28 + Math.sin(t) * .1)
      ctx.fillStyle = '#06030b'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill()
      ring(cx, cy, r, r, .95, 2)
      for (let i = 0; i < 32; i++) {
        const a = i * TAU / 32 + t * .2, radius = r * (1.15 + random(i) * .25)
        line(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 1, charge * .65)
      }
    }
    if (after >= -.02) {
      const burst = ease((after + .02) / .16) * (1 - clamp((after - .16) / .62))
      const half = scale * .2 * burst
      const g = ctx.createLinearGradient(cx - half - 1, 0, cx + half + 1, 0)
      g.addColorStop(0, color + '00'); g.addColorStop(.3, color + '60'); g.addColorStop(.5, light + 'da'); g.addColorStop(.7, color + '60'); g.addColorStop(1, color + '00')
      ctx.fillStyle = g; ctx.fillRect(cx - half, cy, half * 2, h - cy)
      ring(cx, cy, scale * ease(after / .8) * 1.3, scale * ease(after / .8) * .65, 1 - clamp(after / .9), 3)
    }
  }

  // Impact is anchored to the actual cards, including the landscape layout.
  if (after >= 0) for (const [index, p] of targets.entries()) {
    const burst = clamp(after / .6), strength = 1 - burst
    glow(p.x, p.y, scale * .27, strength * .7, guarded ? '#99ecd3' : color)
    ring(p.x, p.y, 22 + ease(burst) * scale * .22, 12 + ease(burst) * scale * .1, strength, 2.5)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.399 + index, d = ease(burst) * (30 + random(i) * scale * .24)
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * .75 + burst * burst * 45
      line(x, y, x + Math.cos(a) * 9 * strength, y + Math.sin(a) * 9 * strength, i % 3 === 0 ? 2 : 1, strength)
    }
    if (guarded) {
      ctx.save(); ctx.strokeStyle = '#bdffe4'; ctx.lineWidth = 2; ctx.globalAlpha *= .75 * (1 - clamp(after / .9))
      ctx.beginPath()
      for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 - Math.PI / 2; const x = p.x + Math.cos(a) * 43, y = p.y + Math.sin(a) * 46; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y) }
      ctx.stroke(); ctx.restore()
    }
  }
  ctx.restore()
}
