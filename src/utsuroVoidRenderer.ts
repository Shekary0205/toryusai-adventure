import { perfCount } from './perf'

export interface UtsuroVoidFrame { time: number; pressure: number; action?: 'hurt' | 'attack'; age: number; reduced: boolean }
const tau = Math.PI * 2
const fraction = (n: number) => n - Math.floor(n)
const seed = (n: number) => fraction(Math.sin(n * 127.1 + 311.7) * 43758.5453)
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
function reuseGradient(ctx: CanvasRenderingContext2D, key: string, make: () => CanvasGradient) {
  let frames = gradientFrames.get(ctx)
  if (!frames) gradientFrames.set(ctx, frames = [new Map(), new Map()])
  const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make()
  frames[0].set(key, gradient)
  return gradient
}

export default function drawUtsuroVoid(ctx: CanvasRenderingContext2D, width: number, height: number, frame: UtsuroVoidFrame) {
  const { pressure, reduced } = frame, t = reduced ? 0 : frame.time
  const cx = width * .5, cy = height * .47, r = Math.min(width * .34, height * .48)
  gradientFrames.set(ctx, [new Map(), gradientFrames.get(ctx)?.[0] ?? new Map()])
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  const space = reuseGradient(ctx, `space,${cx},${cy},${r},${width},${height}`, () => {
    const g = ctx.createRadialGradient(cx, cy, r * .1, cx, cy, Math.max(width, height) * .7)
    g.addColorStop(0, '#211333'); g.addColorStop(.4, '#1c112b'); g.addColorStop(1, '#090813')
    return g
  })
  ctx.fillStyle = space; ctx.fillRect(0, 0, width, height)

  // Two counter-flowing curtains of light cross far behind the eclipse.
  ctx.globalCompositeOperation = 'screen'
  for (let layer = 0; layer < 3; layer++) {
    const offset = Math.sin(t * .21 + layer * 2.1) * height * .14
    const ribbon = reuseGradient(ctx, `ribbon,${cy},${r},${width},${pressure}`, () => {
      const g = ctx.createLinearGradient(0, cy - r, width, cy + r)
      g.addColorStop(0, '#8f6ecc00'); g.addColorStop(.3, `rgba(107,78,166,${.08 + pressure * .025})`)
      g.addColorStop(.58, 'rgba(218,156,194,.11)'); g.addColorStop(1, '#9470a900')
      return g
    })
    ctx.fillStyle = ribbon
    ctx.beginPath(); ctx.moveTo(-width * .1, height * (.27 + layer * .19) + offset)
    ctx.bezierCurveTo(width * .28, -height * .1 + offset, width * .52, height * 1.05 - offset, width * 1.1, height * .08 + offset)
    ctx.lineTo(width * 1.1, height * .19 + offset)
    ctx.bezierCurveTo(width * .6, height * 1.22 - offset, width * .25, height * .12 + offset, -width * .1, height * (.48 + layer * .14) + offset)
    ctx.closePath(); ctx.fill()
  }

  // Outward depth travel, with opacity at both ends of the loop: no popping stars.
  for (let i = 0, stars = perfCount(width < 600 ? 64 : 100); i < stars; i++) {
    const z = fraction(seed(i + 1) + t * .029)
    const angle = seed(i + 130) * tau + t * .035
    const distance = r * .76 + z * z * Math.max(width, height) * .68
    const x = cx + Math.cos(angle) * distance, y = cy + Math.sin(angle) * distance * .67
    const opacity = Math.sin(z * Math.PI) * (.18 + z * .55)
    ctx.globalAlpha = opacity
    ctx.fillStyle = i % 4 === 0 ? '#eedbb2' : '#b5a1df'
    ctx.beginPath(); ctx.arc(x, y, .5 + z * 1.25, 0, tau); ctx.fill()
    if (z > .64 && !reduced) {
      ctx.strokeStyle = i % 4 === 0 ? '#d9bd8760' : '#a48fd64a'; ctx.lineWidth = .6
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(angle) * z * 13, y - Math.sin(angle) * z * 8); ctx.stroke()
    }
  }
  ctx.globalAlpha = 1

  // Spiral streams accelerate continuously as the shadow loses HP.
  ctx.save(); ctx.translate(cx, cy)
  for (let arm = 0; arm < 7; arm++) {
    ctx.beginPath()
    for (let j = 0; j <= 60; j++) {
      const distance = r * (.74 + j / 60 * 2.9)
      const angle = arm / 7 * tau + j / 60 * 1.75 + t * .15
      const x = Math.cos(angle) * distance, y = Math.sin(angle) * distance * .62
      if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = arm % 2 ? '#dcb78f25' : '#b28ae334'; ctx.lineWidth = arm % 2 ? 1 : 2; ctx.stroke()
  }
  // Tilted orbital arcs and their moving bright leading edges.
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate((i - 1.5) * .34 + Math.sin(t * .12) * .06)
    const radius = r * (1.12 + i * .27), angle = t * (i % 2 ? -.42 : .28) + i * 1.7
    ctx.strokeStyle = i % 2 ? '#e3c79b2a' : '#bea0e739'; ctx.lineWidth = .7
    ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .58, 0, 0, tau); ctx.stroke()
    ctx.strokeStyle = i % 2 ? '#efd8ac8c' : '#ceacff8c'; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .58, 0, angle, angle + .38); ctx.stroke()
    ctx.fillStyle = i % 2 ? '#ffe5b5' : '#dec4ff'
    ctx.beginPath(); ctx.arc(Math.cos(angle + .38) * radius, Math.sin(angle + .38) * radius * .58, 1.6, 0, tau); ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  const halo = ctx.createRadialGradient(cx, cy, r * .49, cx, cy, r * 1.27)
  halo.addColorStop(0, '#c9adf600'); halo.addColorStop(.39, `rgba(190,135,238,${.12 + .035 * Math.sin(t * 1.1) + pressure * .045})`)
  halo.addColorStop(.68, '#ad71d027'); halo.addColorStop(1, '#986cc000')
  ctx.fillStyle = halo; ctx.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6)
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = '#090710'; ctx.beginPath(); ctx.arc(cx, cy, r * .71, 0, tau); ctx.fill()
  ctx.strokeStyle = '#d6b6f16b'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.arc(cx, cy, r * .72, 0, tau); ctx.stroke()
  // A slowly turning eclipse crescent changes shape instead of pulsing uniformly.
  ctx.strokeStyle = '#dbbbf5b0'; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.arc(cx, cy, r * .72, t * .2, t * .2 + 1.2); ctx.stroke()

  // Floating stone splinters on two depths, lit on the edge facing the portal.
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * tau + t * (i % 2 ? -.07 : .09)
    const distance = r * (1.6 + seed(i + 200) * 1.35)
    const x = cx + Math.cos(a) * distance, y = cy + Math.sin(a) * distance * .55
    const size = 3 + seed(i + 250) * 9
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + t * .16)
    ctx.globalAlpha = .34 + seed(i + 80) * .33
    ctx.fillStyle = '#463149'; ctx.strokeStyle = i % 3 === 0 ? '#d1b98899' : '#a483c27a'; ctx.lineWidth = .7
    ctx.beginPath(); ctx.moveTo(-size * .8, -size * .22); ctx.lineTo(size * .45, -size * .5); ctx.lineTo(size, size * .28); ctx.lineTo(-size * .23, size * .85); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.restore()
  }

  // Gold ripples travel across the tilted floor under the hovering character.
  ctx.save(); ctx.translate(cx, height * .91)
  for (let i = 0; i < 5; i++) {
    const phase = fraction(i / 5 + t * .075)
    const radius = r * (.65 + phase * 2.8)
    ctx.globalAlpha = Math.sin(phase * Math.PI) * .38
    ctx.strokeStyle = '#d9bd94'; ctx.lineWidth = .7
    ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .125, Math.sin(t * .18) * .035, 0, tau); ctx.stroke()
  }
  ctx.restore()

  if (!reduced && frame.action && frame.age < 1.6) {
    const progress = frame.age / 1.6, reaction = Math.sin(Math.min(1, progress * 3) * Math.PI / 2) * (1 - progress)
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = reaction * .55
    ctx.strokeStyle = frame.action === 'hurt' ? '#ffe3a3' : '#c797ef'; ctx.lineWidth = 2 * (1 - progress) + .4
    ctx.beginPath(); ctx.ellipse(cx, cy, r * (.7 + progress * 3), r * (.7 + progress * 3) * .67, -progress * .4, 0, tau); ctx.stroke()
    ctx.restore()
  }
  // Fade the motion behind the HP plate and the caption, keeping UI legible.
  const shade = reuseGradient(ctx, `shade,${height}`, () => {
    const g = ctx.createLinearGradient(0, 0, 0, height)
    g.addColorStop(0, '#08061070'); g.addColorStop(.22, '#08061000'); g.addColorStop(.77, '#08061000'); g.addColorStop(1, '#080610ae')
    return g
  })
  ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height)
  ctx.restore()
}
