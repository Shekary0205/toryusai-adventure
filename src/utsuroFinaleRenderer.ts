import type { UtsuroFinaleMode } from './utsuroFinaleSequence'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }
const seed = (n: number) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v) }
export type FinaleOrigin = { x: number; y: number; height: number }
type Frame = { width: number; height: number; time: number; mode: UtsuroFinaleMode; first: HTMLImageElement; second: HTMLImageElement; origin?: FinaleOrigin; reduced: boolean }
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()

export default function drawUtsuroFinale(ctx: CanvasRenderingContext2D, f: Frame) {
  const { width: w, height: h, mode, first, second, reduced } = f
  const t = f.time / 1000, cel = Math.floor(t * 12), held = reduced ? t : cel / 12
  const landscape = w > h * 1.3, unit = Math.min(w, h)
  const cx = mode === 'transform' && landscape ? w * .31 : w * .5
  const cy = mode === 'transform' ? h * (landscape ? .48 : .4) : h * .32
  const heroH = mode === 'transform' ? Math.min(h * (landscape ? .86 : .67), w * 1.18, 730) : Math.min(h * .5, w * .85, 430)
  ctx.clearRect(0, 0, w, h)
  const frames = [new Map<string, CanvasGradient>(), gradientFrames.get(ctx)?.[0] ?? new Map<string, CanvasGradient>()]
  gradientFrames.set(ctx, frames)
  const reuse = (key: string, make: () => CanvasGradient) => { const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make(); frames[0].set(key, gradient); return gradient }
  const glow = (x: number, y: number, radius: number, rgb: string, alpha: number) => {
    if (radius <= 0 || alpha <= 0) return
    const gradient = reuse(`glow,${x},${y},${radius},${rgb},${alpha}`, () => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
      g.addColorStop(0, `rgba(${rgb},${Math.min(1, alpha)})`); g.addColorStop(.26, `rgba(${rgb},${Math.min(.7, alpha * .6)})`); g.addColorStop(1, `rgba(${rgb},0)`)
      return g
    })
    ctx.fillStyle = gradient; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const art = (image: HTMLImageElement, x: number, y: number, height: number, alpha: number, split = 0, reverse = false) => {
    if (!image.naturalWidth || alpha <= 0) return
    const width = height * image.naturalWidth / image.naturalHeight
    ctx.save(); ctx.globalAlpha = clamp(alpha)
    if (split <= 0 || reduced) ctx.drawImage(image, x - width / 2, y - height / 2, width, height)
    else {
      const cols = 6, rows = 9, sw = image.naturalWidth / cols, sh = image.naturalHeight / rows
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const i = row * cols + col, angle = seed(i) * Math.PI * 2
        const distance = (45 + seed(i + 100) * unit * .7) * split
        const jitter = reverse ? Math.sin(cel * .9 + i) * 7 * split : 0
        ctx.save()
        ctx.translate(x + (col / cols - .5) * width + width / cols / 2 + Math.cos(angle) * distance + jitter,
          y + (row / rows - .5) * height + height / rows / 2 + Math.sin(angle) * distance + (reverse ? 0 : split * split * 85))
        ctx.rotate((seed(i + 200) - .5) * split * 3)
        ctx.drawImage(image, col * sw, row * sh, sw, sh, -width / cols / 2, -height / rows / 2, width / cols + .5, height / rows + .5)
        ctx.restore()
      }
    }
    ctx.restore()
  }
  const ring = (x: number, y: number, radius: number, alpha: number, color: string, squash = .65) => {
    if (alpha <= 0 || radius <= 0) return
    ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.strokeStyle = color; ctx.lineWidth = reduced ? 1 : 2
    ctx.beginPath(); ctx.ellipse(x, y, radius, radius * squash, -.15, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  }

  ctx.save()
  if (mode === 'defeat') {
    ctx.fillStyle = `rgba(5,3,12,${.15 + ease((t - 2.7) / 1.5) * .8})`; ctx.fillRect(0, 0, w, h)
    const origin = f.origin ?? { x: cx, y: cy, height: heroH * .65 }
    const approach = ease(held / .8)
    const x = origin.x + (cx - origin.x) * approach, y = origin.y + (cy - origin.y) * approach
    const size = origin.height + (heroH - origin.height) * approach
    const shake = reduced || t > 3 ? 0 : Math.sin(cel * 2.7) * (t < .8 ? 4 : t < 1.8 ? 8 : 3)
    ctx.translate(shake, reduced ? 0 : Math.cos(cel * 1.9) * Math.abs(shake) * .5)
    glow(x, y, size * .9, '195,157,248', .35)
    if (t < 1.8) art(first, x, y, size * (t < .8 ? 1 : 1 + Math.sin(cel) * .025), 1, t < .8 ? 0 : .015 + (held - .8) * .035)
    else art(first, x, y, size, 1 - clamp((t - 2.4) / 1.1), Math.max(.03, (held - 1.8) * .68))
    if (t > .3 && t < 2.3) {
      const power = clamp((t - .3) / .18) * (1 - clamp((t - 1.8) / .5))
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.35); ctx.globalCompositeOperation = 'screen'
      for (const angle of [-.45, .55]) {
        ctx.save(); ctx.rotate(angle)
        const beam = reuse(`beam,${w}`, () => {
          const g = ctx.createLinearGradient(-w, 0, w, 0)
          g.addColorStop(0, '#e2c18b00'); g.addColorStop(.42, '#d0b2fa'); g.addColorStop(.5, '#fff5d5'); g.addColorStop(.58, '#eac484'); g.addColorStop(1, '#e2c18b00')
          return g
        })
        ctx.globalAlpha = power * .85; ctx.fillStyle = beam; ctx.fillRect(-w, -4 * power, w * 2, 8 * power)
        ctx.restore()
      }
      ctx.restore(); glow(x, y, unit * .28, '255,234,190', power * .55)
    }
    if (t >= 1.8) {
      const age = t - 1.8
      ring(x, y, unit * (.12 + age * .48), 1 - age / 1.3, '#ffe5b0')
      ring(x, y, unit * (.06 + age * .35), .65 - age / 2, '#c5a0f2', .93)
      for (let i = 0; i < (reduced ? 18 : 85); i++) {
        const a = seed(i + 500) * Math.PI * 2, speed = (50 + seed(i + 600) * unit * .65)
        const radius = held < 1.8 ? 0 : (held - 1.8) * speed
        const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius + age * age * 24
        ctx.save(); ctx.translate(px, py); ctx.rotate(a + held); ctx.globalAlpha = clamp(1 - age / (1.6 + seed(i + 700) * 2))
        ctx.fillStyle = i % 3 ? '#bd9fdd' : '#ffe5ab'; ctx.fillRect(-2, -2, 3 + i % 4, 5 + i % 7); ctx.restore()
      }
    }
    if (t > 3.6) {
      glow(cx, cy, 34, '151,92,193', .3)
      ctx.fillStyle = '#08050e'; ctx.beginPath(); ctx.ellipse(cx, cy, 7, 14, .2, 0, Math.PI * 2); ctx.fill()
    }
  } else {
    ctx.fillStyle = '#07050e'; ctx.fillRect(0, 0, w, h)
    const power = t < 5.8 ? clamp(t / 5.8) : 1 - clamp((t - 7) / 3) * .5
    glow(cx, cy, unit * (.48 + power * .35), '102,38,156', .5 + power * .3)
    // Space itself winds inward, with a stepped horizon and converging debris.
    for (let i = 0; i < 10; i++) {
      const radius = unit * (.12 + ((i / 10 + held * .12) % 1) * .9)
      ring(cx, cy, radius, .08 + power * .12, i % 3 ? '#ae77c4' : '#ffd19a', .32 + i * .05)
    }
    for (let i = 0; i < (reduced ? 18 : 70); i++) {
      const a = seed(i) * Math.PI * 2 + held * (reduced ? .02 : .22)
      const inward = 1 - ((held * .22 + seed(i + 20)) % 1)
      const radius = unit * (.07 + inward * .85), px = cx + Math.cos(a) * radius, py = cy + Math.sin(a) * radius * .75
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + held); ctx.globalAlpha = Math.sin(inward * Math.PI) * .65
      ctx.fillStyle = i % 4 === 0 ? '#fbbce8' : i % 4 === 1 ? '#70c8ce' : '#756080'
      ctx.fillRect(-3, -2, 5 + i % 8, 3 + i % 3); ctx.restore()
    }
    let shake = reduced ? 0 : t > 1.8 && t < 3.8 ? Math.sin(cel * 2.3) * 4 : t > 5.8 && t < 6.7 ? Math.sin(cel * 2.8) * 14 * (1 - (t - 5.8) / .9) : 0
    ctx.translate(shake, shake * -.4)
    if (t < 3.8) {
      const coalesce = 1 - ease(held / 1.6)
      art(first, cx, cy, heroH * .7, t < 1.8 ? .25 + .45 * (1 - coalesce) : 1 - clamp((t - 2.8) / 1),
        t < 1.8 ? coalesce * .8 : (held - 1.8) * .25, true)
      if (t > 1.8) {
        ctx.save(); ctx.beginPath()
        for (let i = 0; i < 9; i++) ctx.rect(cx - heroH / 2, cy - heroH / 2 + i * heroH / 9, heroH, 4 + (t - 1.8) * 8)
        ctx.clip(); art(second, cx, cy, heroH, .65); ctx.restore()
      }
    } else if (t < 5.8) {
      const join = 1 - ease((held - 3.8) / 2)
      art(second, cx, cy, heroH * (1 - join * .15), 1, join * .8, true)
      glow(cx, cy, heroH * .37, '232,183,243', join * .3)
    } else {
      // Hold each full-body pose for one cel, including the recoil and forward lunge.
      const surge = reduced ? 0 : t < 7 ? Math.sin(clamp((held - 5.8) / 1.2) * Math.PI) * .17 : Math.sin(held * 2) * .008
      art(second, cx, cy + (reduced ? 0 : Math.sin(held * 2.5) * 3), heroH * (1 + surge), 1)
      if (!reduced && t < 7.1) {
        // Offset scan fragments briefly expose the unstable shape without full-screen strobes.
        ctx.save(); ctx.beginPath()
        for (let i = 0; i < 5; i++) ctx.rect(cx - heroH / 2, cy - heroH / 2 + (i * .18 + .04) * heroH, heroH, 7)
        ctx.clip(); ctx.globalCompositeOperation = 'screen'; art(second, cx + Math.sin(cel) * 20, cy, heroH * (1 + surge), .4); ctx.restore()
      }
      const age = t - 5.8
      ring(cx, cy, unit * (.08 + age * .65), 1 - age / 1.2, '#f6c7ee', .95)
      ring(cx, cy, unit * (.03 + age * .9), .7 - age / 1.4, '#d9b3ef', .35)
      if (age < 1) {
        ctx.globalCompositeOperation = 'screen'
        glow(cx, cy, unit * .8, '189,111,204', Math.sin(age * Math.PI) * (reduced ? .08 : .24))
        ctx.globalCompositeOperation = 'source-over'
        for (let i = 0; !reduced && i < 38; i++) {
          const angle = i * Math.PI * 2 / 38, inner = unit * (.26 + age * .25), outer = unit * (1.2 + age)
          ctx.strokeStyle = `rgba(228,196,240,${(1 - age) * .28})`; ctx.lineWidth = 1 + i % 3
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
          ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer); ctx.stroke()
        }
      }
    }
    // Broken light-seams shoot away from the core as the new body takes shape.
    if (t > 1.8 && t < 7.3) for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6 + .1, strength = clamp((t - 1.8) / 2) * (1 - clamp((t - 6.3)))
      ctx.strokeStyle = `rgba(218,161,221,${strength * .35})`; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(cx, cy)
      for (let j = 1; j <= 5; j++) {
        const radius = j * unit * .14
        ctx.lineTo(cx + Math.cos(angle) * radius + (seed(i * 10 + j) - .5) * 35, cy + Math.sin(angle) * radius + (seed(i * 10 + j + 90) - .5) * 30)
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}
