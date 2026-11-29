import type { SupportPoint } from './utsuroSupportRenderer'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const noise = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
let textures: HTMLCanvasElement[] | undefined

// Bake irregular, translucent flame volumes once; the animation only scales and rotates them.
function fireTextures() {
  if (textures) return textures
  textures = ['ember', 'flame', 'core', 'smoke'].map((kind, index) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!
    for (let i = 0; i < 24; i++) {
      const angle = noise(i + 4) * Math.PI * 2, r = Math.sqrt(noise(i + 32)) * 29
      const x = 64 + Math.cos(angle) * r, y = 64 + Math.sin(angle) * r
      const radius = 17 + noise(i + 65) * 18
      const gradient = c.createRadialGradient(x, y, 0, x, y, radius)
      const colors = index === 0 ? ['255,82,8', '186,27,3'] : index === 1 ? ['255,205,70', '255,89,9'] : index === 2 ? ['255,255,221', '255,204,84'] : ['48,32,38', '24,19,28']
      gradient.addColorStop(0, `rgba(${colors[0]},${index === 3 ? .22 : .28})`)
      gradient.addColorStop(.42, `rgba(${colors[1]},.16)`)
      gradient.addColorStop(1, `rgba(${colors[1]},0)`)
      c.fillStyle = gradient; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    return canvas
  })
  return textures
}

export default function drawSupportFire(ctx: CanvasRenderingContext2D, width: number, height: number,
  ms: number, impactMs: number, durationMs: number, source: SupportPoint, target: SupportPoint, reduced: boolean) {
  const sprites = fireTextures(), scale = Math.min(width, height, 800) / 500
  const time = ms / 1000, after = (ms - impactMs) / 1000
  const fade = clamp((durationMs - ms) / 800), charge = clamp(ms / 900)
  const travel = clamp((ms - 900) / (impactMs - 900))
  const dx = target.x - source.x, dy = target.y - source.y, angle = Math.atan2(dy, dx)
  const length = Math.max(1, Math.hypot(dx, dy)), nx = -dy / length, ny = dx / length
  const motion = reduced ? 0 : time
  const stamp = (index: number, x: number, y: number, size: number, rotation: number, alpha: number, stretch = 1) => {
    if (alpha <= 0 || size <= 0) return
    ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(sprites[index], -size * stretch / 2, -size / 2, size * stretch, size); ctx.restore()
  }
  const bloom = (x: number, y: number, radius: number, alpha: number, color: string) => {
    if (alpha <= 0) return
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(.3, `rgba(${color},${alpha * .4})`); g.addColorStop(1, `rgba(${color},0)`)
    ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  ctx.save()
  // Smoke sits behind the incandescent volumes and continues rising after the jet stops.
  ctx.globalCompositeOperation = 'source-over'
  if (after > 0) for (let i = 0; i < (reduced ? 8 : 20); i++) {
    const a = i * 2.399, spread = (30 + after * 48) * scale
    stamp(3, target.x + Math.cos(a) * spread, target.y + Math.sin(a) * spread * .6 - after * (22 + i % 4 * 9) * scale,
      (95 + after * 75 + i % 3 * 22) * scale, a, clamp(after * 2) * fade * .75)
  }
  ctx.globalCompositeOperation = 'screen'
  const power = travel > 0 ? clamp((durationMs - 650 - ms) / 550) : charge * .4
  bloom(source.x, source.y, (65 + charge * 50) * scale, power * .55 * fade, '255,107,15')
  stamp(2, source.x, source.y, (22 + charge * 30) * scale, motion, power * fade, 1.2)
  if (ms < 1050) for (let i = 0; i < (reduced ? 6 : 20); i++) {
    const a = i * 2.399 + motion, r = (14 + (1 - charge) * 105 + i % 3 * 6) * scale
    stamp(1, source.x + Math.cos(a) * r, source.y + Math.sin(a) * r, 13 * scale, a, charge * fade)
  }
  if (travel > 0 && power > 0) {
    bloom(source.x + dx * travel * .65, source.y + dy * travel * .65, Math.max(100 * scale, length * .65), power * .25, '255,65,5')
    // Advect overlapping curls down the cone instead of sliding a flat polygon over the boss.
    const count = reduced ? 24 : 58
    for (let i = 0; i < count; i++) {
      const u = (i + ((motion * 2.8) % 1)) / count
      if (u > travel) continue
      const spread = (7 + u * 54) * scale
      const curl = Math.sin(u * 23 - motion * 10) * spread * .45
      const x = source.x + dx * u + nx * curl, y = source.y + dy * u + ny * curl
      const size = (27 + u * 132) * scale * (.85 + noise(i) * .4)
      const strength = power * fade * clamp((travel - u) * 15 + .3)
      stamp(0, x, y, size * 1.45, angle + Math.sin(i + motion * 3), strength * .7, 1.25)
      stamp(1, x + nx * Math.sin(i * 2.4 - motion * 8) * spread * .4, y + ny * Math.sin(i * 2.4 - motion * 8) * spread * .4,
        size, angle + i * 2.399 - motion * 2, strength * .78, 1.35)
      stamp(2, x - nx * curl * .5, y - ny * curl * .5, size * .43, angle, strength * .58, 1.9)
    }
  }
  if (after >= 0) {
    const burst = clamp(after * 12), expansion = 1 - Math.exp(-after * 5)
    bloom(target.x, target.y, (110 + expansion * 145) * scale, fade * .65, '255,71,5')
    for (let i = 0; i < (reduced ? 12 : 32); i++) {
      const a = i * 2.399, r = (12 + expansion * (35 + noise(i + 6) * 70)) * scale
      const x = target.x + Math.cos(a) * r, y = target.y + Math.sin(a) * r * .8 - after * (15 + noise(i) * 24) * scale
      const size = (60 + noise(i + 2) * 85) * scale * burst
      stamp(0, x, y, size * 1.5, a + motion, fade * .65)
      stamp(1, x, y, size, a - motion * .8, fade * .82)
      stamp(2, x, y, size * .44, a, fade * clamp(1 - after / 1.9) * .65)
    }
    bloom(target.x, target.y, 100 * scale, clamp(1 - after / .45) * (reduced ? .2 : .7), '255,242,196')
    // A single pressure wave and ballistic sparks give the impact a readable direction.
    if (after < .85 && !reduced) {
      ctx.save(); ctx.translate(target.x, target.y); ctx.rotate(angle)
      ctx.globalAlpha = (1 - after / .85) * .65; ctx.strokeStyle = '#ffce7b'; ctx.lineWidth = (1 + (1 - after / .85) * 5) * scale
      ctx.beginPath(); ctx.ellipse(0, 0, (25 + expansion * 165) * scale, (15 + expansion * 115) * scale, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
    }
    for (let i = 0; i < (reduced ? 14 : 76); i++) {
      const age = after - noise(i + 80) * .45
      if (age < 0) continue
      const life = 1 + noise(i + 7) * 1.1, a = i * 2.399, speed = (65 + noise(i + 3) * 240) * scale * (reduced ? .3 : 1)
      const vx = Math.cos(a) * speed, vy = Math.sin(a) * speed
      const x = target.x + vx * age, y = target.y + vy * age + age * age * 32 * scale
      ctx.globalAlpha = clamp(1 - age / life) * fade
      ctx.strokeStyle = i % 3 ? '#ffb441' : '#fff1c2'; ctx.lineWidth = (1 + noise(i) * 2) * scale
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - vx * .035, y - (vy + age * 64 * scale) * .035); ctx.stroke()
    }
  }
  ctx.restore()
}
