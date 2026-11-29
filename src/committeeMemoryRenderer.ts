import { MEMORY_RESCUE_ENTRY_MS, MEMORY_IMPACT_MS, type CommitteeMemoryEvent } from './committeeMemoryRules'
import drawMemoryCrisis from './committeeMemoryCrisisRenderer'
import { glowPolyline, glowStroke, shadowSigma } from './utsuroFxRenderer'

export type MemoryPoint = { x: number; y: number; groundY?: number }
const TAU = Math.PI * 2
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
// A page's glow is the blurred page rectangle in the department colour: drawn once, then placed like the page.
type Halo = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
const pageHalos = new Map<string, Halo>()
function pageHalo(color: string, sigma: number) {
  const key = `${color}|${sigma}`
  let halo = pageHalos.get(key)
  if (!halo) {
    const pad = Math.ceil(sigma * 3), density = 2
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
    canvas.width = (18 + pad * 2) * density; canvas.height = (24 + pad * 2) * density
    // Only the shadow of an off-canvas page lands on the sprite.
    c.shadowColor = color; c.shadowBlur = sigma * 2 * density; c.shadowOffsetX = canvas.width
    c.fillStyle = '#000'; c.fillRect(pad * density - canvas.width, pad * density, 18 * density, 24 * density)
    pageHalos.set(key, halo = { canvas, x: -9 - pad, y: -12 - pad, w: 18 + pad * 2, h: 24 + pad * 2 })
  }
  return halo
}
const beamPoints = new Float64Array(41 * 2)

export default function drawCommitteeMemory(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, event: CommitteeMemoryEvent, source: MemoryPoint, enemy: MemoryPoint, allies: MemoryPoint[], reduced: boolean) {
  ctx.clearRect(0, 0, w, h)
  const intro = event.rescue ? MEMORY_RESCUE_ENTRY_MS : 0
  if (elapsed < intro) { drawMemoryCrisis(ctx, w, h, elapsed, enemy, allies, reduced); return }
  const t = (elapsed - intro) / 1000, hit = MEMORY_IMPACT_MS / 1000, after = t - hit
  const color = event.member.color, s = Math.min(w, h)
  // Glows were canvas shadows (shadowBlur is in device px) on a canvas of up to 1.75 device px per CSS px.
  const shadow = shadowSigma(1.75)
  const frames = [new Map<string, CanvasGradient>(), gradientFrames.get(ctx)?.[0] ?? new Map<string, CanvasGradient>()]
  gradientFrames.set(ctx, frames)
  const reuse = (key: string, make: () => CanvasGradient) => { const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make(); frames[0].set(key, gradient); return gradient }
  const glow = (p: MemoryPoint, radius: number, tint: string = color, alpha = 1) => {
    ctx.save(); ctx.globalAlpha *= clamp(alpha)
    const gradient = reuse(`glow,${p.x},${p.y},${Math.max(1, radius)},${tint}`, () => {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.max(1, radius))
      g.addColorStop(0, tint + 'b0'); g.addColorStop(.3, tint + '40'); g.addColorStop(1, tint + '00')
      return g
    })
    ctx.fillStyle = gradient; ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2); ctx.restore()
  }
  const ring = (p: MemoryPoint, radius: number, squash = 1, alpha = 1) => {
    ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.strokeStyle = color; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, radius), Math.max(1, radius * squash), 0, 0, TAU); ctx.stroke(); ctx.restore()
  }
  const star = (p: MemoryPoint, radius: number, rotation = 0, tint = '#fff0c4') => {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rotation); ctx.fillStyle = tint
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? radius * .42 : radius
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath(); ctx.fill(); ctx.restore()
  }
  const travel = (target: MemoryPoint, p: number, bend = 0): MemoryPoint => ({
    x: source.x + (target.x - source.x) * p + Math.sin(p * Math.PI) * bend,
    y: source.y + (target.y - source.y) * p - Math.sin(p * Math.PI) * s * .22,
  })
  ctx.save()
  if (reduced) {
    glow(source, s * .34, color, .3)
    for (const p of allies) ring(p, 25, .5, .45)
    ctx.restore(); return
  }
  const lifetime = 1 - clamp((t - 2.3) / .55)
  ctx.globalAlpha = lifetime
  glow(source, s * .35, color, .28)
  ring(source, s * (.12 + .025 * Math.sin(t * 1.5)), .85, .3)
  ctx.save(); ctx.translate(source.x, source.y); ctx.rotate(t * .25)
  ctx.setLineDash([1, 10]); ring({ x: 0, y: 0 }, s * .19, 1, .45); ctx.restore()
  // The leader actually enters the arena: wake, landing dust and a ground ring.
  if (t < .9) {
    const arrival = ease(t / .65), floor = { x: source.x, y: source.groundY ?? source.y + s * .14 }
    for (let i = 0; i < 28; i++) {
      ctx.save(); ctx.globalAlpha *= (1 - clamp(t / .9)) * .65
      ctx.strokeStyle = i % 3 ? color : '#fff4dc'; ctx.lineWidth = i % 4 ? 1 : 3
      const y = source.y + (i % 9 - 4) * 15, x = source.x - (1 - arrival) * w + i * 9
      ctx.beginPath(); ctx.moveTo(x - 100 - i * 4, y + 28); ctx.lineTo(x, y); ctx.stroke(); ctx.restore()
    }
    ring(floor, 15 + arrival * s * .27, .23, 1 - clamp(t / .9))
    glow(source, s * .25, color, (1 - arrival) * .8)
  }
  if (event.rescue) {
    for (const target of allies) {
      const progress = clamp((t - .35) / .8)
      ctx.save(); ctx.globalAlpha *= 1 - clamp((t - 1.5) / .85); ctx.lineWidth = 4; ctx.strokeStyle = '#e6ffd9'
      let count = 0
      for (let i = 0; i <= progress * 40; i++, count++) {
        const p = travel(target, i / 40, (target.x - source.x) * .18)
        beamPoints[count * 2] = p.x; beamPoints[count * 2 + 1] = p.y
      }
      // Formerly shadowBlur 12 on the butt-ended beam: it fades out over the tip instead of ending in a ball.
      glowPolyline(ctx, beamPoints, count, 4, 12 * shadow, '#b4ffd5')
      ctx.beginPath()
      for (let i = 0; i < count; i++) if (!i) ctx.moveTo(beamPoints[0], beamPoints[1]); else ctx.lineTo(beamPoints[i * 2], beamPoints[i * 2 + 1])
      ctx.stroke(); ctx.restore()
      if (after > 0) {
        glow(target, 115, '#b5ffda', .7 * (1 - clamp(after / 1.7)))
        for (let i = 0; i < 22; i++) {
          const p = (after * .5 + i / 22) % 1
          star({ x: target.x + Math.sin(i * 2.4) * 46, y: target.y - p * 170 }, 2 + i % 3, p, '#eaffcc')
        }
      }
    }
  }
  const motif = event.rescue ? 'beacon' : event.member.motif

  if (motif === 'stars') {
    for (let i = 0; i < 14; i++) {
      const p = clamp((t - .22 - i * .035) / .8), pos = travel(enemy, p, (i % 3 - 1) * s * .22)
      if (p <= 0 || p >= 1) continue
      glow(pos, 26, color, .7)
      star(pos, 5 + i % 3 * 3, t * 3 + i)
      const tail = travel(enemy, Math.max(0, p - .08), (i % 3 - 1) * s * .22)
      ctx.strokeStyle = color + '70'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(pos.x, pos.y); ctx.stroke()
    }
  } else if (motif === 'paint') {
    const colors = ['#f3a1bf', '#ffd682', '#abe0d0', '#a5bcff', '#d5adf3']
    for (let i = 0; i < 5; i++) {
      const progress = clamp((t - .25 - i * .06) / .7), bend = (i - 2) * s * .18
      ctx.save(); ctx.globalAlpha *= 1 - clamp(after / .85); ctx.strokeStyle = colors[i]; ctx.lineWidth = 9 + i % 2 * 5; ctx.lineCap = 'round'
      ctx.beginPath()
      for (let n = 0; n <= 36 * progress; n++) {
        const p = travel(enemy, n / 36, bend)
        if (!n) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y)
      }
      ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = '#fff1daaa'; ctx.stroke(); ctx.restore()
      if (after >= 0 && after < .7) for (let n = 0; n < 9; n++) {
        const a = n * TAU / 9 + i, d = ease(after / .7) * (40 + i * 15)
        glow({ x: enemy.x + Math.cos(a) * d, y: enemy.y + Math.sin(a) * d }, 7, colors[i], 1 - after)
      }
    }
  } else if (motif === 'fireworks') {
    for (let burst = 0; burst < 3; burst++) {
      const age = t - .85 - burst * .16, p = { x: enemy.x + (burst - 1) * s * .15, y: enemy.y - (burst % 2) * s * .13 }
      if (age < 0 || age > 1.2) continue
      const spread = ease(age / 1.2), tint = ['#ffd488', '#efa9d1', '#a5e4df'][burst]
      glow(p, s * .22, tint, (1 - spread) * .8)
      for (let i = 0; i < 40; i++) {
        const a = i * TAU / 40, d = spread * s * (.2 + i % 2 * .06)
        const point = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d + age * age * 22 }
        ctx.save(); ctx.globalAlpha *= 1 - clamp(age / 1.2); star(point, i % 3 ? 2 : 4, a, tint); ctx.restore()
      }
    }
  } else if (motif === 'gate') {
    const grow = ease(t / .55), opening = ease((t - .65) / .7)
    const x = enemy.x, y = enemy.y, gw = s * .43 * grow, gh = s * .52 * grow
    ctx.save(); ctx.globalAlpha *= 1 - clamp(after / 1.1)
    glow(enemy, s * .35, color, .6 * opening)
    // Each part keeps its order: its glow (formerly shadowBlur 12) first, then the part itself.
    const sigma = 12 * shadow
    ctx.strokeStyle = color; ctx.lineWidth = 7
    ctx.beginPath(); ctx.rect(x - gw / 2, y - gh / 2, gw, gh); glowStroke(ctx, 7, sigma, color); ctx.stroke()
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.rect(x - gw / 2 - 10, y - gh / 2 - 12, gw + 20, 12); glowStroke(ctx, 3, sigma, color); ctx.stroke()
    for (const side of [-1, 1]) {
      // The folding door in screen space (the glow is not squeezed with the door).
      const fold = 1 - opening * .96, left = side > 0 ? x + gw / 2 * (1 - fold) : x - gw / 2, width = gw / 2 * fold, top = y - gh / 2
      ctx.save(); ctx.globalAlpha *= .333; ctx.fillStyle = color; ctx.fillRect(left, top, width, gh); ctx.restore()
      ctx.save(); ctx.translate(x + side * gw / 2, y - gh / 2); ctx.scale(side * fold, 1)
      ctx.fillStyle = '#60452755'; ctx.fillRect(-gw / 2, 0, gw / 2, gh); ctx.restore()
      ctx.beginPath(); ctx.rect(left, top, width, gh); glowStroke(ctx, 3, sigma, color)
      ctx.save(); ctx.translate(x + side * gw / 2, y - gh / 2); ctx.scale(side * fold, 1)
      ctx.strokeRect(-gw / 2, 0, gw / 2, gh); ctx.restore()
    }
    ctx.restore()
  } else if (motif === 'pages') {
    const halo = pageHalo(color, 10 * shadow)
    for (let i = 0; i < 20; i++) {
      const target = allies[i % Math.max(1, allies.length)] ?? source
      const p = clamp((t - i * .033) / 1.3), pos = travel(target, p, Math.sin(i * 2) * s * .45)
      if (p <= 0 || p >= 1) continue
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(i + p * 3); ctx.globalAlpha *= Math.sin(p * Math.PI)
      ctx.drawImage(halo.canvas, halo.x, halo.y, halo.w, halo.h)
      ctx.fillStyle = '#fff0d3'; ctx.fillRect(-9, -12, 18, 24)
      ctx.strokeStyle = '#687789'; ctx.lineWidth = 1
      for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-5, j * 4 - 6); ctx.lineTo(j % 2 ? 3 : 6, j * 4 - 6); ctx.stroke() }
      ctx.restore()
    }
  } else if (motif === 'coins') {
    for (let i = 0; i < 24; i++) {
      const target = allies[i % Math.max(1, allies.length)] ?? source
      const p = clamp((t - i * .025) / 1.15), pos = travel(target, p, (i % 5 - 2) * 34)
      if (p <= 0 || p >= 1) continue
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.scale(.3 + Math.abs(Math.cos(t * 5 + i)) * .7, 1)
      ctx.fillStyle = '#f7d288'; ctx.strokeStyle = '#fff0c4'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeRect(-2, -2, 4, 4); ctx.restore()
    }
  } else if (motif === 'relay') {
    const nodes = [source, ...allies, enemy]
    ctx.strokeStyle = color + '70'; ctx.lineWidth = 2
    ctx.beginPath(); nodes.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke()
    for (let i = 0; i < nodes.length; i++) {
      ring(nodes[i], 14 + (t * 20 + i * 8) % 22, 1, .6)
      if (!i) continue
      for (let n = 0; n < 3; n++) {
        const phase = (t * 1.2 + n / 3) % 1
        const p = { x: nodes[i - 1].x + (nodes[i].x - nodes[i - 1].x) * phase, y: nodes[i - 1].y + (nodes[i].y - nodes[i - 1].y) * phase }
        glow(p, 19, color, .6); star(p, 4, Math.PI / 4, '#e1ffff')
      }
    }
  } else {
    // Internal: rising curls of steam. Headquarters: a widening beacon and rings.
    for (const [index, target] of allies.entries()) {
      if (motif === 'steam') {
        for (let i = 0; i < 4; i++) {
          const progress = clamp((t - .35 - i * .08) / 1.2)
          ctx.save(); ctx.globalAlpha *= Math.sin(progress * Math.PI) * .7
          ctx.strokeStyle = '#fff0dc'; ctx.lineWidth = 2.5; ctx.beginPath()
          for (let j = 0; j <= 30; j++) {
            const u = j / 30, x = target.x + Math.sin(u * 7 + t * 2 + i) * (12 + i * 4), y = target.y - u * 130 * progress
            if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y)
          }
          ctx.stroke(); ctx.restore()
        }
      } else {
        const sweep = ease((t - .35) / 1.2)
        ring(target, 20 + sweep * s * .18, .3, 1 - sweep)
        const gradient = reuse(`beacon,${target.y},${color}`, () => {
          const g = ctx.createLinearGradient(0, target.y - 180, 0, target.y)
          g.addColorStop(0, color + '00'); g.addColorStop(1, color + '65')
          return g
        })
        ctx.fillStyle = gradient; ctx.fillRect(target.x - 20, target.y - 180 * sweep, 40, 180 * sweep)
      }
      glow(target, 70, color, Math.sin(clamp(t / 2.4) * Math.PI) * .6)
      for (let i = 0; i < 9; i++) {
        const p = (t * .5 + i / 9 + index * .2) % 1
        star({ x: target.x + Math.sin(i * 2.4) * 37, y: target.y - p * 100 }, 2.5, p, '#e5ffd9')
      }
    }
  }

  if (after >= 0) {
    const attack = ['stars', 'paint', 'fireworks', 'gate', 'relay'].includes(motif)
    const healing = ['steam', 'beacon', 'pages', 'coins', 'relay'].includes(motif)
    for (const p of [...(attack ? [enemy] : []), ...(healing ? allies : [])]) {
      const progress = clamp(after / .8)
      glow(p, s * .22, color, (1 - progress) * .6)
      ring(p, 20 + ease(progress) * s * .2, attack && p === enemy ? 1 : .45, 1 - progress)
      for (let i = 0; i < 16; i++) {
        const a = i * TAU / 16, distance = ease(progress) * (32 + i % 3 * 13)
        ctx.save(); ctx.globalAlpha *= 1 - progress
        star({ x: p.x + Math.cos(a) * distance, y: p.y + Math.sin(a) * distance }, 2, a); ctx.restore()
      }
    }
  }
  ctx.restore()
}
