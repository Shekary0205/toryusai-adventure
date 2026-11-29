import { MEMORY_CRISIS_IMPACT_MS, MEMORY_RESCUE_ENTRY_MS } from './committeeMemoryRules'
import type { MemoryPoint } from './committeeMemoryRenderer'
import { glowPolyline, glowStroke, shadowSigma } from './utsuroFxRenderer'

const TAU = Math.PI * 2
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const beamPoints = new Float64Array(4)
export default function drawMemoryCrisis(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, enemy: MemoryPoint, allies: MemoryPoint[], reduced: boolean) {
  const size = Math.min(w, h), charge = clamp(elapsed / MEMORY_CRISIS_IMPACT_MS)
  const age = (elapsed - MEMORY_CRISIS_IMPACT_MS) / 1000
  // The glows were canvas shadows with shadowBlur 22 (device px) on a canvas of up to 1.75 device px per CSS px.
  const sigma = 22 * shadowSigma(1.75)
  ctx.save()
  const halo = (p: MemoryPoint, radius: number, color: string, alpha: number) => {
    ctx.save(); ctx.globalAlpha = clamp(alpha)
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, Math.max(2, radius))
    g.addColorStop(0, color + 'c0'); g.addColorStop(.35, color + '55'); g.addColorStop(1, color + '00')
    ctx.fillStyle = g; ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2); ctx.restore()
  }
  if (reduced) {
    halo(enemy, size * .3, '#b43d85', .35)
    if (age >= 0) for (const p of allies) halo(p, 70, '#e74f79', .28)
    ctx.restore(); return
  }
  if (age < 0) {
    const radius = size * (.08 + charge * .16)
    halo(enemy, radius * 2.3, '#9a4cd2', .6)
    ctx.fillStyle = '#05010fe8'; ctx.beginPath(); ctx.arc(enemy.x, enemy.y, radius, 0, TAU); ctx.fill()
    glowStroke(ctx, 2 + charge * 3, sigma, '#9b4ce0')
    ctx.lineWidth = 2 + charge * 3; ctx.strokeStyle = '#d481d1'; ctx.stroke()
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.rotate(elapsed * .00045 * (i % 2 ? -1 : 1) + i)
      ctx.strokeStyle = i % 2 ? '#f188aeaa' : '#b68de990'; ctx.lineWidth = 1.5; ctx.setLineDash([size * .06, size * .035])
      ctx.beginPath(); ctx.ellipse(0, 0, radius * (1.3 + i * .18), radius * (.35 + i * .14), 0, 0, TAU); ctx.stroke(); ctx.restore()
    }
    for (let i = 0; i < 64; i++) {
      const a = i * 2.399, p = (elapsed / 1250 + i / 64) % 1, dist = radius + (1 - p) ** 2 * size * .65
      const x = enemy.x + Math.cos(a) * dist, y = enemy.y + Math.sin(a) * dist
      ctx.globalAlpha = p * .6; ctx.strokeStyle = i % 3 ? '#c39bf1' : '#f08ba7'; ctx.lineWidth = i % 4 ? 1 : 2
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); ctx.stroke()
    }
  } else {
    const spread = 1 - (1 - clamp(age / .75)) ** 3
    // One broad impact pulse, then a sustained fracture. No repeated strobing.
    ctx.globalAlpha = Math.max(0, .38 * (1 - age / .32)); ctx.fillStyle = '#dec7ed'; ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
    for (let ring = 0; ring < 3; ring++) {
      const p = clamp((age - ring * .08) / .85)
      ctx.globalAlpha = (1 - p) * .85; ctx.lineWidth = 7 - ring * 2; ctx.strokeStyle = ring % 2 ? '#ec8cb7' : '#a98cec'
      ctx.beginPath(); ctx.ellipse(enemy.x, enemy.y, Math.max(1, size * 1.3 * p), Math.max(1, size * .9 * p), 0, 0, TAU); ctx.stroke()
    }
    for (const [index, p] of allies.entries()) {
      const beam = clamp(age / .13), end = { x: enemy.x + (p.x - enemy.x) * beam, y: enemy.y + (p.y - enemy.y) * beam }
      // Both strokes used to carry a shadow; each now lays down its glow just before itself. The glow pools
      // softly past both ends as the shadow did, most visibly where the beams leave the enemy.
      beamPoints[0] = enemy.x; beamPoints[1] = enemy.y; beamPoints[2] = end.x; beamPoints[3] = end.y
      ctx.save(); ctx.globalAlpha = clamp(1 - age / .9)
      glowPolyline(ctx, beamPoints, 2, 26, sigma, '#c54d9a')
      ctx.strokeStyle = '#8c44c8'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(enemy.x, enemy.y); ctx.lineTo(end.x, end.y); ctx.stroke()
      glowPolyline(ctx, beamPoints, 2, 5, sigma, '#c54d9a')
      ctx.lineWidth = 5; ctx.strokeStyle = '#ffe0ed'; ctx.beginPath(); ctx.moveTo(enemy.x, enemy.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.restore()
      halo(p, 110, '#da467e', clamp(1 - age / 1.2))
      for (let i = 0; i < 18; i++) {
        const angle = i * TAU / 18 + index, d = spread * (30 + i % 3 * 18)
        ctx.globalAlpha = clamp(1 - age / 1.5); ctx.fillStyle = i % 2 ? '#b197d7' : '#efacc7'
        ctx.save(); ctx.translate(p.x + Math.cos(angle) * d, p.y + Math.sin(angle) * d - age * 24); ctx.rotate(angle + age)
        ctx.fillRect(-2, -5, 4, 10); ctx.restore()
      }
    }
    ctx.globalAlpha = clamp(1 - age / 1.8) * .45; ctx.lineWidth = 1.5; ctx.strokeStyle = '#c174b4'
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(enemy.x, enemy.y)
      for (let j = 1; j <= 7; j++) {
        const distance = j * size * .12 * spread, bend = Math.sin(i * 4 + j * 3) * size * .035
        ctx.lineTo(enemy.x + Math.cos(a) * distance + bend, enemy.y + Math.sin(a) * distance - bend)
      }
      ctx.stroke()
    }
    halo(enemy, size * .4, '#581747', clamp((MEMORY_RESCUE_ENTRY_MS - elapsed) / 800) * .35)
  }
  ctx.restore()
}
