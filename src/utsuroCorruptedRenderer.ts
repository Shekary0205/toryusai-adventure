import { textSprite } from './utsuroFxRenderer'

// Decorative, fictional program fragments. Never render real application data.
const FRAGMENTS = [
  'world.restore(memory);', '∂Ψ / ∂t = −iĤΨ', 'ERR: REALITY_NOT_FOUND',
  'for (t = ∞; t > 0; t--) {', 'lim x→∞  M(x) ≠ 0', 'void.erase(origin);',
  'Σ memory[n] → ∞', 'if (hope) return tomorrow;', '∇ × world = undefined',
  '0x0000 : LOST_FRAME', '∫ past dt = future + C', 'reality.splice(0, ∞);',
  'while (記憶 !== null)', 'Δspace · Δtime ≥ ℏ/2', 'throw new VoidError();',
  'const us = memories.join();', 'f(t) = e^(−λt) + 想い', 'SEGMENT // 破損',
  '01001101 01000101 01001101', '|yesterday〉 + |tomorrow〉', 'return { 光, 声, 絆 };',
] as const
const TAU = Math.PI * 2
const rand = (seed: number) => { const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const wrap = (n: number, span: number) => ((n % span) + span) % span
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
function reuseGradient(ctx: CanvasRenderingContext2D, key: string, make: () => CanvasGradient) {
  let frames = gradientFrames.get(ctx)
  if (!frames) gradientFrames.set(ctx, frames = [new Map(), new Map()])
  const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make()
  frames[0].set(key, gradient)
  return gradient
}

const CODE_FONTS = [9, 12, 15].map(size => `${size}px ui-monospace, SFMono-Regular, Consolas, monospace`)
type Sprite = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
const shardCaches = new WeakMap<CanvasRenderingContext2D, { key: string; shards: Sprite[] }>()

// A shard's outline, its code lines and their clip never change; only its placement moves.
// Rasterise each once per canvas width and pixel ratio, in the shard's own (unrotated, unskewed) space.
function shardSprites(ctx: CanvasRenderingContext2D, w: number, dpr: number) {
  const key = `${w}|${dpr}`, cached = shardCaches.get(ctx)
  if (cached?.key === key) return cached.shards
  cached?.shards.forEach(shard => { shard.canvas.width = shard.canvas.height = 0 })
  const shards = Array.from({ length: w < 600 ? 9 : 16 }, (_, i) => {
    const sw = 65 + rand(i + 9) * Math.min(190, w * .32), sh = 40 + rand(i + 60) * 85, pad = 2
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
    canvas.width = Math.ceil((sw + pad * 2) * dpr); canvas.height = Math.ceil((sh + pad * 2) * dpr)
    c.scale(dpr, dpr); c.translate(sw / 2 + pad, sh / 2 + pad)
    c.beginPath(); c.moveTo(-sw / 2, -sh / 2); c.lineTo(sw * .4, -sh * .46); c.lineTo(sw * .5, sh * .15); c.lineTo(sw * .24, sh * .42); c.lineTo(-sw * .47, sh / 2); c.closePath()
    c.fillStyle = '#030611a6'; c.fill(); c.strokeStyle = i % 3 ? '#78acdc30' : '#f18ac448'; c.lineWidth = .8; c.stroke()
    c.clip(); c.font = '9px ui-monospace, monospace'; c.fillStyle = i % 3 ? '#93b5cb55' : '#d59cc36b'
    for (let line = 0; line < 5; line++) c.fillText(FRAGMENTS[(i * 3 + line) % FRAGMENTS.length], -sw / 2 + 9, -sh / 2 + 16 + line * 13)
    return { canvas, x: -sw / 2 - pad, y: -sh / 2 - pad, w: canvas.width / dpr, h: canvas.height / dpr }
  })
  shardCaches.set(ctx, { key, shards })
  return shards
}

export default function drawUtsuroCorrupted(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, focusY: number, hpRatio: number, dpr = 1) {
  const cx = w / 2, cy = focusY, scale = Math.min(w, h), pressure = 1 - Math.max(0, hpRatio)
  gradientFrames.set(ctx, [new Map(), gradientFrames.get(ctx)?.[0] ?? new Map()])
  ctx.globalAlpha = 1
  ctx.fillStyle = '#040610'; ctx.fillRect(0, 0, w, h)
  const fog = reuseGradient(ctx, `fog,${cx},${cy},${w},${h}`, () => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .76)
    g.addColorStop(0, '#1e1735'); g.addColorStop(.32, '#10122b'); g.addColorStop(.64, '#0a0d1d'); g.addColorStop(1, '#03050c')
    return g
  })
  ctx.fillStyle = fog; ctx.fillRect(0, 0, w, h)

  // A fractured perspective grid: strips slide separately, leaving missing space.
  const horizon = cy + scale * .16
  ctx.save(); ctx.lineWidth = .65
  for (let band = 0; band < 13; band++) {
    const depth = wrap(band / 13 + time * .017, 1), next = Math.min(1, depth + .035)
    const y = horizon + depth ** 2 * h * .7, y2 = horizon + next ** 2 * h * .7
    const shift = Math.sin(band * 3.2 + time * .3) * (15 + depth * 55)
    ctx.strokeStyle = `rgba(105,157,188,${.05 + depth * .17})`
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
    // Once the columns are 2px apart their strokes cannot overlap, so one path draws them identically.
    const merged = depth * w * .15 >= 2
    if (merged) {
      ctx.beginPath()
      for (let col = -8; col <= 8; col++) {
        if ((col + band * 3) % 5 === 0) continue
        ctx.moveTo(cx + col * depth * w * .15 + shift, y); ctx.lineTo(cx + col * next * w * .15 + shift, y2)
      }
      ctx.stroke()
    }
    for (let col = -8; col <= 8; col++) {
      if ((col + band * 3) % 5 === 0) continue
      const x = cx + col * depth * w * .15 + shift, x2 = cx + col * next * w * .15 + shift
      if (!merged) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke() }
      if ((col + band) % 7 === 0) {
        ctx.fillStyle = band % 2 ? '#76cddd0b' : '#d371bc0c'
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + depth * w * .13, y); ctx.lineTo(x2 + next * w * .13, y2); ctx.lineTo(x2, y2); ctx.fill()
      }
    }
  }
  ctx.restore()

  // Torn, hovering shards of the world, each with its own drifting code plane.
  const shards = shardSprites(ctx, w, dpr)
  for (let i = 0; i < shards.length; i++) {
    const side = i % 2 ? 1 : -1, shard = shards[i]
    const x = cx + side * w * (.18 + rand(i + 12) * .34) + Math.sin(time * .13 + i) * 14
    const y = wrap(rand(i + 40) * h - time * (3 + rand(i) * 6), h + 180) - 80
    ctx.save(); ctx.translate(x, y); ctx.rotate((rand(i + 3) - .5) * .6 + Math.sin(time * .14 + i) * .06)
    ctx.transform(1, .12 * side, -.15 * side, 1, 0, 0)
    ctx.drawImage(shard.canvas, shard.x, shard.y, shard.w, shard.h)
    ctx.restore()
  }

  // Fine orbital fractures pull the scenery toward an impossible, off-axis core.
  ctx.save(); ctx.translate(cx, cy)
  for (let ring = 0; ring < 4; ring++) {
    ctx.save(); ctx.rotate(time * (ring % 2 ? -.025 : .018) + ring * .63)
    ctx.strokeStyle = ring % 2 ? '#d08ac137' : '#7ccee332'; ctx.lineWidth = ring === 1 ? 1.2 : .65
    ctx.setLineDash(ring % 2 ? [35, 12, 2, 22] : [90, 12, 5, 23])
    const radius = scale * (.18 + ring * .075)
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.55, radius * .62, -.3, .13, TAU - .25); ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  // Three depths of text move in opposing currents, bend and occasionally lose glyphs.
  // Each phrase is rasterised once per size and colour; its opacity becomes globalAlpha.
  const count = w < 600 ? 38 : 72
  for (let i = 0; i < count; i++) {
    const depth = i % 3, speed = (3 + depth * 5) * (i % 2 ? 1 : -1)
    const x = wrap(rand(i + 150) * (w + 260) + time * speed, w + 260) - 130
    const y = wrap(rand(i + 280) * (h + 60) - time * (1.8 + depth) + Math.sin(time * .35 + i * .7) * 16, h + 60) - 20
    const central = Math.abs(x - cx) < w * .17 && Math.abs(y - cy) < scale * .25
    const alpha = (central ? .08 : .16 + depth * .13) * (1 + pressure * .15)
    const phrase = FRAGMENTS[(i + Math.floor(time / (7 + i % 5))) % FRAGMENTS.length], size = 9 + depth * 3
    const text = textSprite(ctx, phrase, CODE_FONTS[depth], size, i % 4 === 0 ? 'rgb(235,138,194)' : 'rgb(139,201,224)', dpr)
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * .16 + i) * .09)
    ctx.globalAlpha = alpha; ctx.drawImage(text.canvas, text.x, text.y, text.w, text.h)
    if (depth === 2 && i % 3 === 0) {
      const ghost = textSprite(ctx, phrase, CODE_FONTS[depth], size, 'rgb(242,110,177)', dpr)
      ctx.globalAlpha = alpha * .37; ctx.drawImage(ghost.canvas, 3 + Math.sin(time * 2 + i) * 2 + ghost.x, 1 + ghost.y, ghost.w, ghost.h)
    }
    ctx.restore()
  }

  // Persistent broken scan bands avoid whole-screen strobes.
  for (let i = 0; i < 5; i++) {
    const y = wrap(rand(i + 800) * h + time * (i % 2 ? 9 : -6), h)
    const length = w * (.12 + rand(i + 90) * .42), x = rand(i + 740) * w - length * .2
    ctx.fillStyle = i % 2 ? '#be7aaa13' : '#83cde51a'; ctx.fillRect(x, y, length, 1)
    ctx.fillStyle = '#02040ba0'; ctx.fillRect(x + 16, y + 2, length * .7, 3 + i % 3 * 3)
    ctx.fillStyle = '#9ad6e738'; ctx.fillRect(x, y, 12, 1)
  }
  for (let i = 0; i < 44; i++) {
    const x = wrap(rand(i + 901) * w + Math.sin(time * .18 + i) * 18, w)
    const y = wrap(rand(i + 960) * h - time * (2 + i % 4 * 2), h)
    ctx.fillStyle = i % 3 ? '#a0cef044' : '#f1abd975'; ctx.fillRect(x, y, i % 7 === 0 ? 8 : 1, 1)
  }
  const vignette = reuseGradient(ctx, `vignette,${cx},${cy},${scale},${w},${h}`, () => {
    const g = ctx.createRadialGradient(cx, cy, scale * .15, cx, cy, Math.max(w, h) * .82)
    g.addColorStop(0, '#02030b00'); g.addColorStop(.65, '#02030b18'); g.addColorStop(1, '#02030bc4')
    return g
  })
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h)
}
