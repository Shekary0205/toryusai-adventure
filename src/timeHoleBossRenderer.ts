import { bossEnraged, bossHitRadius, bossWindupSeconds, type TimeHoleBoss } from './timeHoleBoss'
import { timeHoleViewport } from './timeHoleLayout'
import { perfDpr } from './perf'

const TAU = Math.PI * 2
export const BOSS_FRAME_COUNT = 32
/** Frame width in pixels for the largest sentinel this screen can show (either orientation), at most the former 720. */
export function sentinelFrameWidth() {
  let largest = 0
  for (const [w, h] of [[window.innerWidth, window.innerHeight], [window.screen?.width ?? 0, window.screen?.height ?? 0]]) {
    for (const [width, height] of [[w, h], [h, w]]) if (width > 0 && height > 0) largest = Math.max(largest, Math.min(timeHoleViewport(width, height).height * .72, width * .46))
  }
  return largest ? Math.max(160, Math.min(720, Math.ceil(largest * perfDpr(1.5)))) : 720
}
/** The armored core stays anchored while the six long fins ripple independently of its flight path. */
export function createSentinelFrames(source: HTMLImageElement, width = 720): HTMLCanvasElement[] {
  return Array.from(generateSentinelFrames(source, width))
}

// The source is resampled once (halving, then a final step) to the frames' scale, so every strip is copied nearly 1:1.
function resample(source: HTMLImageElement, width: number, height: number) {
  let current: CanvasImageSource = source, w = source.width, h = source.height
  const steps: HTMLCanvasElement[] = []
  for (;;) {
    const half = w / 2 >= width && h / 2 >= height
    const canvas = document.createElement('canvas'); canvas.width = half ? Math.round(w / 2) : width; canvas.height = half ? Math.round(h / 2) : height
    const ctx = canvas.getContext('2d')!; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(current, 0, 0, canvas.width, canvas.height)
    steps.push(canvas); current = canvas; w = canvas.width; h = canvas.height
    if (!half) break
  }
  for (const step of steps.slice(0, -1)) step.width = step.height = 0
  return steps[steps.length - 1]
}
export function* generateSentinelFrames(source: HTMLImageElement, width = 720): Generator<HTMLCanvasElement> {
  // Strips map source x to 720 frame units and the source height to 480, scaled by k to the frame width.
  const k = width / 720, base = resample(source, Math.round(720 * k), Math.round(480 * k)), strip = (source.width / 360 + 1) * base.width / source.width
  for (let index = 0; index < BOSS_FRAME_COUNT; index++) {
    const canvas = document.createElement('canvas'); canvas.width = Math.round(720 * k); canvas.height = Math.round(560 * k)
    const ctx = canvas.getContext('2d')!, phase = index / BOSS_FRAME_COUNT * TAU
    for (let x = 0; x < 720; x += 2) {
      const t = x / 720, fin = Math.max(0, (t - .34) / .66)
      const wave = Math.sin(phase - fin * 6) * fin * 22 + Math.sin(phase * 2 - fin * 9) * fin * 5
      const stretch = 1 + Math.sin(phase - fin * 4) * fin * .07
      ctx.drawImage(base, t * base.width, 0, strip, base.height,
        x * k, (40 + wave + 240 * (1 - stretch)) * k, 3 * k, 480 * stretch * k)
    }
    yield canvas
  }
  base.width = base.height = 0
}

export function drawTimeHoleBoss(ctx: CanvasRenderingContext2D, boss: TimeHoleBoss, frames: HTMLCanvasElement[], w: number, h: number, aspect: number, reduced: boolean) {
  const x = boss.x * w, y = boss.y * h, size = Math.min(h * .72, w * .46)
  const frame = frames[Math.floor(boss.age * 22) % frames.length], r = bossHitRadius(aspect) * h
  const enraged = bossEnraged(boss), dying = boss.phase === 'defeated', t = Math.min(1, boss.phaseTime / 2.4)
  const color = enraged ? '#ff9eb1' : '#d1acff'
  if (boss.phase === 'windup' || boss.phase === 'dash') {
    const charge = boss.phase === 'dash' ? 1 : Math.min(1, boss.phaseTime / bossWindupSeconds(boss))
    const laneY = boss.lockedY * h, laneR = r + h * .028
    ctx.save(); ctx.fillStyle = `rgba(238,110,146,${boss.phase === 'dash' ? .14 : .045 + charge * .08})`
    ctx.fillRect(0, laneY - laneR, x, laneR * 2)
    ctx.strokeStyle = `rgba(255,163,183,${.28 + charge * .55})`; ctx.setLineDash([8, 10]); ctx.lineWidth = 1
    for (const sign of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, laneY + laneR * sign); ctx.lineTo(x, laneY + laneR * sign); ctx.stroke() }
    ctx.setLineDash([])
    for (let i = 0; i < 7; i++) {
      const ax = x - i * w * .14 - 24
      ctx.beginPath(); ctx.moveTo(ax + 8, laneY - 7); ctx.lineTo(ax, laneY); ctx.lineTo(ax + 8, laneY + 7); ctx.stroke()
    }
    ctx.restore()
  }
  ctx.save(); ctx.translate(x, y)
  if (boss.phase === 'enter') {
    const emerge = Math.min(1, boss.phaseTime / 1.5)
    ctx.globalAlpha = emerge
    ctx.scale(.65 + emerge * .35, .65 + emerge * .35)
  }
  const breathe = reduced ? 1 : 1 + Math.sin(boss.age * 3) * .014
  ctx.scale(1, breathe)
  // The clockwork halo counter-rotates against the living wing animation.
  ctx.save(); ctx.rotate(reduced ? -.2 : -boss.age * (enraged ? .8 : .35)); ctx.globalAlpha *= dying ? 1 - t : .75
  ctx.strokeStyle = boss.phase === 'recover' ? '#bbffe2' : color; ctx.lineWidth = 1.4
  const halo = size * (.26 + (dying ? t * .75 : 0))
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU
    ctx.beginPath(); ctx.arc(0, 0, halo, a, a + .32); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * halo * .92, Math.sin(a) * halo * .92); ctx.lineTo(Math.cos(a) * halo * 1.06, Math.sin(a) * halo * 1.06); ctx.stroke()
  }
  ctx.restore()
  const dx = -size * .338, dy = -size * (40 + 480 * .46) / 720, fh = size * 560 / 720
  if (dying) {
    // Twelve fragments fly away from the core rather than fading a static portrait.
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      const ax = (col - 1.2) * (reduced ? 8 : 65) * t, ay = (row - 1) * (reduced ? 8 : 100) * t
      ctx.save(); ctx.globalAlpha *= (1 - t) ** 1.6; ctx.translate(ax, ay); ctx.rotate(reduced ? 0 : (col - 1.5) * t * .17)
      ctx.drawImage(frame, col * frame.width / 4, row * frame.height / 3, frame.width / 4, frame.height / 3, dx + col * size / 4, dy + row * fh / 3, size / 4, fh / 3); ctx.restore()
    }
    const burst = ctx.createRadialGradient(0, 0, 0, 0, 0, size * (.1 + t * .8))
    burst.addColorStop(0, `rgba(241,229,255,${(1 - t) * .8})`); burst.addColorStop(.25, `rgba(200,143,255,${(1 - t) * .35})`); burst.addColorStop(1, '#c5a6ff00')
    ctx.fillStyle = burst; ctx.fillRect(-size, -size, size * 2, size * 2)
  } else {
    if (boss.phase === 'dash' && !reduced) {
      for (let i = 3; i > 0; i--) { ctx.save(); ctx.globalAlpha *= .07 * (4 - i); ctx.drawImage(frame, dx + i * size * .10, dy, size, fh); ctx.restore() }
    }
    ctx.drawImage(frame, dx, dy, size, fh)
    if (boss.flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha *= boss.flash * .65; ctx.drawImage(frame, dx, dy, size, fh); ctx.restore() }
    const pulse = reduced ? .65 : .6 + Math.sin(boss.age * 7) * .18
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.35)
    core.addColorStop(0, boss.phase === 'recover' ? '#d6ffed' : '#ffd5ff'); core.addColorStop(.2, boss.phase === 'recover' ? '#89edbb99' : '#d46bff99'); core.addColorStop(1, '#a06aff00')
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha *= pulse; ctx.fillStyle = core; ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8); ctx.restore()
    if (boss.phase === 'recover') { ctx.strokeStyle = '#c9ffe2aa'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke() }
  }
  ctx.restore()
}
