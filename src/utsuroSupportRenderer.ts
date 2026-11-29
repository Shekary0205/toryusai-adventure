import drawSupportFire from './utsuroSupportFire'
import { drawGlow, glowSprite } from './utsuroFxRenderer'
import { UTSURO_SUPPORT, type UtsuroSupportKind } from './utsuroStoryRules'

export type SupportPoint = { x: number; y: number }
const clamp = (n: number) => Math.max(0, Math.min(1, n))
// Every glow of one colour shares a gradient whose alpha scales uniformly, so it is drawn once and faded.
const glows = new Map<string, HTMLCanvasElement>()
const glowFor = (color: string) => {
  let sprite = glows.get(color)
  if (!sprite) glows.set(color, sprite = glowSprite([[0, `rgba(${color},1)`], [.35, `rgba(${color},.6)`], [1, `rgba(${color},0)`]]))
  return sprite
}

export default function drawUtsuroSupport(ctx: CanvasRenderingContext2D, width: number, height: number,
  ms: number, kind: UtsuroSupportKind, source: SupportPoint, target: SupportPoint, reduced: boolean) {
  ctx.clearRect(0, 0, width, height)
  const { impactMs, durationMs } = UTSURO_SUPPORT[kind]
  const t = ms / 1000, fade = clamp((durationMs - ms) / 650)
  const charge = clamp(ms / 900), travel = clamp((ms - 900) / (impactMs - 900))
  const after = Math.max(0, (ms - impactMs) / 1000), hit = clamp(after * 5)
  const scale = Math.min(width, height, 800) / 500
  const dx = target.x - source.x, dy = target.y - source.y, length = Math.max(1, Math.hypot(dx, dy))
  const nx = -dy / length, ny = dx / length
  const glow = (x: number, y: number, radius: number, color: string, alpha: number) => {
    if (radius <= 0 || alpha <= 0) return
    drawGlow(ctx, glowFor(color), x, y, radius, alpha)
  }
  ctx.save()
  // Both styles gather around the ally, then travel to the actual boss position.
  ctx.globalCompositeOperation = kind === 'dragon' ? 'screen' : 'source-over'
  glow(source.x, source.y, (22 + charge * 45) * scale, kind === 'dragon' ? '255,130,25' : '210,210,210', charge * fade * .6)
  if (ms < impactMs) for (let i = 0; i < (reduced ? 8 : 24); i++) {
    const angle = i * 2.399 + (reduced ? 0 : t * 2.5)
    const r = (10 + (1 - charge) * 65 + i % 4 * 5) * scale
    glow(source.x + Math.cos(angle) * r, source.y + Math.sin(angle) * r,
      (kind === 'dragon' ? 3 : 12) * scale, kind === 'dragon' ? '255,199,100' : '20,20,20', charge * fade * .8)
  }

  if (kind === 'oni') {
    // Layer charcoal cores with silver edges: the entire smoke effect is monochrome.
    if (travel > 0) for (let i = 0; i < (reduced ? 15 : 38); i++) {
      const u = i / (reduced ? 14 : 37) * travel
      const curl = Math.sin(u * 13 - (reduced ? 0 : t * 8)) * 23 * scale * u
      const x = source.x + dx * u + nx * curl, y = source.y + dy * u + ny * curl
      const radius = (13 + u * 39 + Math.sin(i * 2.7) * 7) * scale
      glow(x + nx * 5, y + ny * 5, radius * 1.2, '205,205,205', .23 * fade)
      glow(x, y, radius, '8,8,8', .85 * fade)
    }
    if (hit) {
      for (let i = 0; i < (reduced ? 12 : 30); i++) {
        const angle = i * 2.399 + (reduced ? 0 : after * .6)
        const radius = (28 + clamp(after / .8) * (35 + i % 5 * 12)) * scale
        const x = target.x + Math.cos(angle) * radius, y = target.y + Math.sin(angle) * radius * .7 - after * 14 * scale
        glow(x + 3, y - 3, (35 + i % 4 * 9) * scale, '185,185,185', hit * fade * .38)
        glow(x, y, (31 + i % 4 * 8) * scale, '4,4,4', hit * fade * .8)
      }
      ctx.save(); ctx.translate(target.x, target.y); ctx.rotate(-.6)
      ctx.globalAlpha = clamp(1 - after / .6) * .8
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = i === 0 ? '#fff' : '#aaa'
        ctx.beginPath(); ctx.moveTo(-160 * scale, i * 22 * scale); ctx.lineTo(150 * scale, (i * 22 - 8) * scale)
        ctx.lineTo(70 * scale, (i * 22 + 5) * scale); ctx.closePath(); ctx.fill()
      }
      ctx.restore()
    }
  } else {
    drawSupportFire(ctx, width, height, ms, impactMs, durationMs, source, target, reduced)
  }
  if (kind === 'oni' && hit && after < 1) {
    ctx.globalAlpha = (1 - after) * .7 * fade
    ctx.strokeStyle = kind === 'oni' ? '#ddd' : '#ffe9a3'; ctx.lineWidth = (reduced ? 2 : 4) * scale
    ctx.beginPath(); ctx.ellipse(target.x, target.y, (35 + after * 190) * scale, (20 + after * 120) * scale, -.2, 0, Math.PI * 2); ctx.stroke()
  }
  ctx.restore()
}
