import { UTSURO_FALL_IMPACT } from './subspaceSequence'
import { drawUtsuro, drawUtsuroFall } from './timeHoleUtsuroRenderer'
import { drawClimaxEnemy, drawTimeRift, radialSprite, releaseRadialSprites } from './timeHoleClimaxRenderer'
import { timeHoleShootingActive, enemyRadius, type TimeHoleEnemy, type TimeHoleGame } from './timeHoleRules'
import { drawTimeHoleBoss } from './timeHoleBossRenderer'
import { dragonLength, playerHitPoint, timeHoleViewport } from './timeHoleLayout'
import { perfCount } from './perf'

/** Glow flipbook geometry: `sigma` and `pad` are in units of the 720px-wide frame, `scale` is glow pixels per such unit. */
export type DragonGlowLayout = { sigma: number; scale: number; pad: number }
export type TimeHoleArt = { frames: HTMLCanvasElement[]; glows: HTMLCanvasElement[]; glow: DragonGlowLayout; bossFrames: HTMLCanvasElement[]; rider: HTMLImageElement; suketto: HTMLImageElement; ellie: HTMLImageElement; realm: HTMLImageElement; utsuro: HTMLImageElement }
export const FLIGHT_FRAME_COUNT = 24
const TAU = Math.PI * 2
const DRAGON_GLOW = '#a6f9e0'
// Canvas shadows are sized in device pixels, so former blurs keep their CSS size from the former 1.75 canvas ratio.
const formerRatio = () => Math.min(window.devicePixelRatio || 1, 1.75)
function heroDragonSize(w: number, h: number) {
  const mobile = w < 700 && h > w
  return mobile ? Math.min(w * .86, h * (h < 700 ? .38 : .43)) : Math.min(w * .47, h * .83, 660)
}
const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU) }
const wrap = (value: number, size: number) => ((value % size) + size) % size
// A gradient is reused only on the same context with identical coordinates and colour stops.
const gradients = new WeakMap<CanvasRenderingContext2D, Map<string, { key: number[]; gradient: CanvasGradient }>>()
function reuseGradient(ctx: CanvasRenderingContext2D, slot: string, key: number[], create: () => CanvasGradient) {
  let slots = gradients.get(ctx)
  if (!slots) gradients.set(ctx, slots = new Map())
  const hit = slots.get(slot)
  if (hit && hit.key.length === key.length && hit.key.every((value, i) => value === key[i])) return hit.gradient
  const gradient = create(); slots.set(slot, { key, gradient })
  return gradient
}
const bendAt = (phase: number, t: number) => Math.sin(phase - t * 7) * (1 - t) ** 1.4 * 37 + Math.sin(phase * 2 - t * 10) * (1 - t) * 5 + Math.sin(phase) * 2

/** A 24-pose flipbook with a travelling body wave and an independently flexing tail. */
export function createDragonFlightFrames(source: HTMLImageElement): HTMLCanvasElement[] {
  return Array.from(generateDragonFlightFrames(source))
}

export function* generateDragonFlightFrames(source: HTMLImageElement): Generator<HTMLCanvasElement> {
  for (let frame = 0; frame < FLIGHT_FRAME_COUNT; frame++) {
    const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 330
    const ctx = canvas.getContext('2d')!, phase = frame / FLIGHT_FRAME_COUNT * TAU
    for (let x = 0; x < 720; x += 2) {
      const t = x / 720
      ctx.drawImage(source, t * source.width, 0, source.width / 360 + 1, source.height, x, 44 + bendAt(phase, t), 3, 240)
    }
    yield canvas
  }
}
/** The dragon's glow, formerly a canvas shadow of 13px in flight and 22px on the title. Baked into frame units it scales
 * with the dragon, so its spread is the geometric mean of both at this viewport's flight and title sizes. */
export function dragonGlowLayout(width: number, height: number): DragonGlowLayout {
  const w = Math.max(320, width), h = Math.max(320, height), former = formerRatio()
  const flight = 13 / 2 / former * 720 / (dragonLength(timeHoleViewport(w, h).aspect) * w), title = 22 / 2 / former * 720 / heroDragonSize(w, h)
  const sigma = Math.sqrt(flight * title)
  // The blurred glow is smooth, so a few glow pixels per sigma are enough.
  return { sigma, scale: Math.min(.5, 3.5 / sigma), pad: Math.ceil(sigma * 3) + 2 }
}
/** Glow poses drawn under each frame: a small copy of the frame with its shadow, all tinted to the glow colour.
 * The full frame drawn on top covers the copy, so only the glow around the dragon remains visible. */
export function* generateDragonGlowFrames(frames: HTMLCanvasElement[], layout: DragonGlowLayout): Generator<HTMLCanvasElement> {
  const { sigma, scale, pad } = layout
  for (const frame of frames) {
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil((720 + pad * 2) * scale); canvas.height = Math.ceil((330 + pad * 2) * scale)
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.shadowColor = DRAGON_GLOW; ctx.shadowBlur = sigma * 2 * scale
    ctx.drawImage(frame, pad * scale, pad * scale, 720 * scale, 330 * scale)
    ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = DRAGON_GLOW; ctx.fillRect(0, 0, canvas.width, canvas.height)
    yield canvas
  }
}
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number) {
  if (!(radius > 0)) return
  const previous = ctx.globalAlpha; ctx.globalAlpha = alpha
  ctx.drawImage(radialSprite(color, false), x - radius, y - radius, radius * 2, radius * 2); ctx.globalAlpha = previous
}
// Small pieces with a canvas shadow are rendered once per shape and canvas ratio, then stamped. Offsets and sizes are in CSS px.
type Stamp = { key: string; canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
const stamps = new Map<string, Stamp>()
function stamp(slot: string, key: string, ratio: number, left: number, top: number, right: number, bottom: number, blur: number, draw: (c: CanvasRenderingContext2D) => void) {
  const hit = stamps.get(slot)
  if (hit?.key === key) return hit
  if (hit) hit.canvas.width = hit.canvas.height = 0
  const pad = (Math.ceil(blur * 1.5) + 2) / ratio, canvas = document.createElement('canvas')
  canvas.width = Math.ceil((left + right + pad * 2) * ratio); canvas.height = Math.ceil((top + bottom + pad * 2) * ratio)
  const c = canvas.getContext('2d')!
  c.setTransform(ratio, 0, 0, ratio, (left + pad) * ratio, (top + pad) * ratio); draw(c)
  const made = { key, canvas, x: -left - pad, y: -top - pad, w: canvas.width / ratio, h: canvas.height / ratio }
  stamps.set(slot, made)
  return made
}
// The static dial (rings, ticks, numerals) is drawn once, already tilted and squashed, at the canvas ratio.
let dial: { size: number; ratio: number; canvas: HTMLCanvasElement } | null = null
function relicDial(size: number, ratio: number) {
  if (dial && dial.size === size && dial.ratio === ratio) return dial.canvas
  if (dial) dial.canvas.width = dial.canvas.height = 0
  // Every stroke and numeral lies within `size` + 1px of the centre; this is that circle's tilted, squashed bounding box.
  const reach = size + 2, cos = Math.cos(-.22), sin = Math.sin(-.22)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(Math.hypot(reach * .52 * cos, reach * sin) * ratio * 2 + 4); canvas.height = Math.ceil(Math.hypot(reach * .52 * sin, reach * cos) * ratio * 2 + 4)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(ratio, 0, 0, ratio, canvas.width / 2, canvas.height / 2); ctx.rotate(-.22); ctx.scale(.52, 1)
  ctx.strokeStyle = '#d4bf90'; ctx.lineWidth = 1
  for (const scale of [1, .96, .84, .81]) { circle(ctx, 0, 0, size * scale); ctx.stroke() }
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * size * .86, Math.sin(a) * size * .86)
    ctx.lineTo(Math.cos(a) * size * (i % 5 ? .885 : .925), Math.sin(a) * size * (i % 5 ? .885 : .925)); ctx.stroke()
  }
  ctx.font = `${size * .095}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e0d3ae'
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU - Math.PI / 2
    ctx.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], Math.cos(a) * size * .72, Math.sin(a) * size * .72)
  }
  dial = { size, ratio, canvas }
  return canvas
}
function clockRelic(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, time: number, alpha: number, ratio: number) {
  const face = relicDial(size, ratio), m = ctx.getTransform()
  ctx.save(); ctx.globalAlpha = alpha
  if (m.a === ratio && m.d === ratio && !m.b && !m.c) {
    // Unscaled and unrotated: copy the dial onto whole device pixels.
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(face, Math.round(m.a * x + m.e - face.width / 2), Math.round(m.d * y + m.f - face.height / 2))
    ctx.setTransform(m)
  } else ctx.drawImage(face, x - face.width / 2 / ratio, y - face.height / 2 / ratio, face.width / ratio, face.height / ratio)
  ctx.translate(x, y); ctx.rotate(-.22); ctx.scale(.52, 1)
  ctx.strokeStyle = '#d4bf90'; ctx.lineWidth = 1
  ctx.rotate(time * .06); ctx.beginPath(); ctx.moveTo(-size * .12, 0); ctx.lineTo(size * .65, 0); ctx.moveTo(0, size * .14); ctx.lineTo(0, -size * .48); ctx.stroke()
  circle(ctx, 0, 0, size * .055); ctx.stroke(); ctx.restore()
}
const realmVeil = (ctx: CanvasRenderingContext2D, h: number) => reuseGradient(ctx, 'veil', [h], () => {
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, '#090d28aa'); gradient.addColorStop(.27, '#0c16353d'); gradient.addColorStop(.55, '#0812265c'); gradient.addColorStop(.79, '#0d142f4d'); gradient.addColorStop(1, '#080d23dd')
  return gradient
})
// One realm tile composed once per viewport: the backdrop colour, the realm at its .79 alpha and the veil (which depends
// only on y), pre-scaled to the canvas height. Each frame copies it instead of resampling the source and shading the veil.
let realmCache: { key: string; canvas: HTMLCanvasElement } | null = null
function realmTile(image: HTMLImageElement, w: number, h: number, ratio: number) {
  const key = `${w}:${h}:${ratio}`
  if (realmCache?.key === key && realmCache.canvas.width) return realmCache.canvas
  if (realmCache) realmCache.canvas.width = realmCache.canvas.height = 0
  const scale = Math.max(w / image.width, h / image.height), tileW = image.width * scale, tileH = image.height * scale
  const canvas = document.createElement('canvas'); canvas.width = Math.ceil(tileW * ratio) + 1; canvas.height = Math.round(h * ratio)
  const ctx = canvas.getContext('2d', { alpha: false })!, width = canvas.width / ratio
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.fillStyle = '#0a1127'; ctx.fillRect(0, 0, width, h)
  ctx.globalAlpha = .79; ctx.drawImage(image, 0, (h - tileH) / 2, tileW + 1, tileH); ctx.globalAlpha = 1
  ctx.fillStyle = realmVeil(ctx, h); ctx.fillRect(0, 0, width, h)
  realmCache = { key, canvas }
  return canvas
}
/** Frees the stamped sprites; they are rebuilt on the next frame that needs them. */
export function releaseTimeHoleSprites() {
  for (const made of stamps.values()) made.canvas.width = made.canvas.height = 0
  stamps.clear(); releaseRadialSprites()
  if (dial) dial.canvas.width = dial.canvas.height = 0
  if (realmCache) realmCache.canvas.width = realmCache.canvas.height = 0
  dial = null; realmCache = null
}
// Every stroke and numeral of a relic lies within `size` + 1px of its centre (the .52 squash only shrinks it),
// so a relic whose bounding circle maps entirely off the bitmap would not change a single pixel.
function relicOnCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const m = ctx.getTransform(), r = size + 2, cx = m.a * x + m.c * y + m.e, cy = m.b * x + m.d * y + m.f
  const rx = r * Math.hypot(m.a, m.c) + 2, ry = r * Math.hypot(m.b, m.d) + 2
  return cx + rx > 0 && cx - rx < ctx.canvas.width && cy + ry > 0 && cy - ry < ctx.canvas.height
}
function drawRealm(ctx: CanvasRenderingContext2D, w: number, h: number, game: TimeHoleGame, art: TimeHoleArt | null, time: number, reduced: boolean, ratio: number, continuousTravel?: number) {
  const playing = game.phase !== 'ready'
  const travel = continuousTravel ?? (playing ? game.distance * .58 : time * 17) * (reduced ? .32 : 1)
  if (art) {
    const scale = Math.max(w / art.realm.width, h / art.realm.height), tileW = art.realm.width * scale
    const offset = travel * .15, index = Math.floor(offset / tileW), left = -wrap(offset, tileW)
    const tile = realmTile(art.realm, w, h, ratio), m = ctx.getTransform(), plain = m.a === ratio && m.d === ratio && !m.b && !m.c
    // Alternate mirrored tiles meet edge-to-edge without a visible scroll reset.
    for (let i = 0; i < Math.ceil(w / tileW) + 1; i++) {
      const mirrored = (i + index) % 2 === 1, x = left + i * tileW
      ctx.save()
      if (plain) {
        // Copied 1:1 on whole device pixels; the realm scrolls slowly enough that single-pixel steps do not show.
        const start = Math.round(m.a * x + m.e), end = Math.round(m.a * (x + tileW) + m.e)
        ctx.setTransform(mirrored ? -1 : 1, 0, 0, 1, mirrored ? end : start, Math.round(m.f))
        ctx.drawImage(tile, mirrored ? -1 : 0, 0)
      } else {
        ctx.translate(x, 0)
        if (mirrored) { ctx.translate(tileW, 0); ctx.scale(-1, 1) }
        ctx.drawImage(tile, 0, 0, tile.width / ratio, tile.height / ratio)
      }
      ctx.restore()
    }
  } else {
    ctx.fillStyle = '#0a1127'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = realmVeil(ctx, h); ctx.fillRect(0, 0, w, h)
  }
  const spacing = Math.max(w * .7, 570)
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * spacing - travel * .32, spacing * 3) - spacing * .4, y = h * (.49 + i % 2 * .06)
    if (relicOnCanvas(ctx, x, y, h * .47)) clockRelic(ctx, x, y, h * .47, time + i * 41, .17, ratio)
  }
  // Time currents occupy separate depth planes, all flowing right-to-left.
  ctx.save(); ctx.globalCompositeOperation = 'screen'
  for (let ribbon = 0; ribbon < 7; ribbon++) {
    const base = h * (ribbon < 3 ? .2 + ribbon * .032 : .76 + (ribbon - 3) * .034)
    ctx.beginPath()
    for (let x = -20; x <= w + 20; x += 14) {
      const phase = (x + travel * (ribbon % 2 ? 1.1 : .75)) / 250
      const y = base + Math.sin(phase + ribbon) * h * .023 + Math.sin(phase * .48 + ribbon * 2) * h * .018
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = ribbon % 3 ? '#85dfec18' : '#b9a9f332'; ctx.lineWidth = ribbon % 3 ? 1 : 2; ctx.stroke()
  }
  const count = reduced ? 16 : perfCount(42)
  for (let layer = 0; layer < 3; layer++) {
    const speed = [.28, .8, 1.9][layer]
    // One stroke per colour and width (bit 0: warm colour, bit 1: thick) instead of one per mote.
    for (let style = 0; style < 4; style++) {
      const warm = (style & 1) === 1, thick = style > 1
      if (layer === 2 && warm) continue
      ctx.beginPath()
      for (let i = 0; i < count; i++) {
        if ((i % 9 === 0) !== thick || (layer !== 2 && (i % 7 === 0) !== warm)) continue
        const x = wrap(i * 137.73 + layer * 223 - travel * speed, w + 80) - 40
        const y = wrap(i * 83.43 + layer * 131, h)
        const length = layer === 2 ? 9 + i % 8 * 2 : 1 + layer * 2
        ctx.moveTo(x, y); ctx.lineTo(x - length, y)
        if (i % 13 === 0 && layer === 1) { ctx.moveTo(x, y - 3); ctx.lineTo(x, y + 3) }
      }
      ctx.strokeStyle = layer === 2 ? '#b8eff940' : warm ? '#ffe7b287' : '#b9d9ee59'
      ctx.lineWidth = thick ? 1.6 : .8; ctx.stroke()
    }
  }
  ctx.restore()
  // Near fragments pass more quickly at the edge of the corridor.
  for (let i = 0; i < 11; i++) {
    const x = wrap(i * 253 - travel * 1.15, w + 300) - 150
    const y = i % 2 ? h * .91 + Math.sin(i * 3) * 28 : h * .13 + Math.sin(i * 3) * 24
    ctx.save(); ctx.translate(x, y); ctx.rotate(i * 2.4 + time * .035)
    const size = 12 + i % 4 * 12
    ctx.beginPath(); ctx.moveTo(-size, -size * .35); ctx.lineTo(-size * .45, -size * .58); ctx.lineTo(size * .2, -size); ctx.lineTo(size * .57, -size * .4); ctx.lineTo(size * .7, 0); ctx.lineTo(size * .18, size * .34); ctx.lineTo(-size * .4, size * .5); ctx.closePath()
    const rock = reuseGradient(ctx, `rock${size}`, [size], () => {
      const gradient = ctx.createLinearGradient(-size, -size, size, size); gradient.addColorStop(0, '#39304abb'); gradient.addColorStop(.4, '#171b35d9'); gradient.addColorStop(1, '#0c142aaa')
      return gradient
    })
    ctx.fillStyle = rock; ctx.fill(); ctx.strokeStyle = '#ada7db28'; ctx.lineWidth = 1; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-size, -size * .35); ctx.lineTo(-size * .15, -size * .18); ctx.lineTo(size * .2, -size); ctx.moveTo(-size * .15, -size * .18); ctx.lineTo(size * .18, size * .34); ctx.strokeStyle = '#c6bee13c'; ctx.stroke(); ctx.restore()
  }
}
function drawEnemy(ctx: CanvasRenderingContext2D, enemy: TimeHoleEnemy, w: number, h: number, time: number, reduced: boolean, ratio: number) {
  if (enemy.kind === 'hunter' || enemy.kind === 'weaver') { drawClimaxEnemy(ctx, enemy, w, h, reduced); return }
  const x = enemy.x * w, y = enemy.y * h, r = enemyRadius(enemy) * h
  if (x > w + r * 4 || x < -r * 4) return
  const memory = enemy.kind === 'memory', crystal = enemy.kind === 'crystal'
  const color = memory ? '#ffe0a4' : crystal ? '#c3a1ff' : '#fb9ecf'
  glow(ctx, x, y, r * 3.5, color, .19)
  ctx.save(); ctx.translate(x, y)
  if (memory) {
    ctx.rotate(Math.sin(time * 2 + enemy.seed) * .18)
    ctx.strokeStyle = '#f5da9c77'; ctx.lineWidth = 1; circle(ctx, 0, 0, r * 1.65); ctx.stroke()
    ctx.rotate(time * .6); ctx.setLineDash([3, 7]); circle(ctx, 0, 0, r * 2); ctx.stroke(); ctx.setLineDash([]); ctx.rotate(-time * .6)
    ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(r, 0); ctx.lineTo(0, r * 1.2); ctx.lineTo(-r, 0); ctx.closePath()
    const fill = reuseGradient(ctx, 'memory', [r], () => {
      const gradient = ctx.createLinearGradient(-r, -r, r, r); gradient.addColorStop(0, '#fff2ba'); gradient.addColorStop(.5, '#937746'); gradient.addColorStop(1, '#e8b968')
      return gradient
    })
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#ffedb7'; ctx.stroke()
    ctx.fillStyle = '#fff9de'; ctx.font = `600 ${r * .95}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('縁', 0, 0)
  } else if (crystal) {
    ctx.rotate(time * .28 + enemy.seed)
    ctx.strokeStyle = '#c3a1ff4d'; ctx.lineWidth = 1
    circle(ctx, 0, 0, r * 1.36); ctx.stroke()
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2)
      ctx.beginPath(); ctx.moveTo(0, -r * 1.72); ctx.lineTo(r * .24, -r * 1.16); ctx.lineTo(-r * .24, -r * 1.16); ctx.closePath()
      ctx.fillStyle = '#bdadf9'; ctx.fill(); ctx.restore()
    }
    ctx.beginPath(); ctx.moveTo(-r * .94, 0); ctx.lineTo(-r * .17, -r); ctx.lineTo(r * .8, -r * .55); ctx.lineTo(r * .94, r * .35); ctx.lineTo(0, r); ctx.closePath()
    const gem = reuseGradient(ctx, 'gem', [r], () => {
      const gradient = ctx.createLinearGradient(-r, -r, r, r); gradient.addColorStop(0, '#ecc3ff'); gradient.addColorStop(.4, '#6b3b98'); gradient.addColorStop(1, '#17122e')
      return gradient
    })
    ctx.fillStyle = enemy.flash > 0 ? '#fff5ff' : gem; ctx.fill(); ctx.strokeStyle = '#e0c9ff'; ctx.lineWidth = 1.5; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-r * .94, 0); ctx.lineTo(0, -r * .17); ctx.lineTo(-r * .17, -r); ctx.moveTo(0, -r * .17); ctx.lineTo(r * .94, r * .35); ctx.moveTo(0, -r * .17); ctx.lineTo(0, r)
    ctx.strokeStyle = '#f4dbff87'; ctx.lineWidth = 1; ctx.stroke()
    ctx.rotate(-time * .28 - enemy.seed)
    glow(ctx, -r * .15, 0, r * .64, '#fbb7eb', .8)
    ctx.fillStyle = '#fff1fa'; ctx.beginPath(); ctx.ellipse(-r * .15, 0, r * .39, r * .12, 0, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#e3d3ff91'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 1.97, -Math.PI / 2, -Math.PI / 2 + enemy.hp / enemy.maxHp * TAU); ctx.stroke()
    if (enemy.fireIn > 0 && enemy.fireIn < .7) {
      ctx.strokeStyle = '#ffb3aa'; ctx.lineWidth = 1.5; circle(ctx, -r, 0, r * (.8 - enemy.fireIn * .7)); ctx.stroke()
      glow(ctx, -r, 0, r * 1.5, '#ffacaa', (1 - enemy.fireIn / .7) * .7)
    }
  } else {
    // A translucent, flame-tailed spirit with a luminous eye and a solid dark core.
    const wave = Math.sin(time * 7 + enemy.seed)
    const smoke = reuseGradient(ctx, 'smoke', [r], () => {
      const gradient = ctx.createLinearGradient(-r, 0, r * 3.4, 0); gradient.addColorStop(0, '#b44f9ec7'); gradient.addColorStop(1, '#6f4c9900')
      return gradient
    })
    ctx.fillStyle = smoke; ctx.beginPath(); ctx.moveTo(-r * .7, -r * .3)
    ctx.bezierCurveTo(r * .4, -r * 1.8, r * 1.4, r * .2, r * 3.4, -r * (.7 + wave * .3))
    ctx.bezierCurveTo(r * 2, r * 1.4, r * .4, r * 1.25, -r * .7, r * .3); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(-r * 1.2, 0); ctx.bezierCurveTo(-r, -r * 1.04, r * .17, -r * 1.26, r * .82, -r * .4)
    ctx.bezierCurveTo(r * 1.18, r * .6, -r * .34, r * 1.22, -r * 1.2, 0); ctx.closePath()
    const body = reuseGradient(ctx, 'wisp', [r], () => {
      const gradient = ctx.createRadialGradient(-r * .3, -r * .45, 0, 0, 0, r * 1.5)
      gradient.addColorStop(0, '#d896c5'); gradient.addColorStop(.45, '#683f78'); gradient.addColorStop(1, '#161b38')
      return gradient
    })
    ctx.fillStyle = enemy.flash > 0 ? '#fff3ff' : body; ctx.fill(); ctx.strokeStyle = '#e4a4d7b0'; ctx.lineWidth = 1.2; ctx.stroke()
    ctx.fillStyle = '#1b1836'; ctx.beginPath(); ctx.ellipse(-r * .4, 0, r * .65, r * .37, -.1, 0, TAU); ctx.fill()
    const blur = 10 * ratio / formerRatio(), eye = stamp('eye', `${r}:${ratio}:${blur}`, ratio, r * .35, r * .35, r * .35, r * .35, blur, c => {
      c.shadowColor = '#ffb7df'; c.shadowBlur = blur; c.fillStyle = '#ffe2f3'; c.beginPath(); c.ellipse(0, 0, r * .35, r * .14, -.14, 0, TAU); c.fill()
    })
    ctx.drawImage(eye.canvas, -r * .47 + eye.x, eye.y, eye.w, eye.h)
    ctx.fillStyle = '#b3499b'; circle(ctx, -r * .55, 0, r * .1); ctx.fill()
  }
  ctx.restore()
}
function drawDragon(ctx: CanvasRenderingContext2D, art: TimeHoleArt, x: number, y: number, size: number, game: TimeHoleGame, time: number, reduced: boolean, ready: boolean, entryBlend = 0) {
  const hitAge = game.fallTime === null ? 0 : Math.max(0, game.fallTime - UTSURO_FALL_IMPACT)
  // The hit arrests the swimming cycle; the entire body loses lift together.
  if (hitAge > 0) time = time - hitAge + Math.min(hitAge, .13) * .2
  const pose = Math.floor(time * 20) % FLIGHT_FRAME_COUNT, phase = pose / FLIGHT_FRAME_COUNT * TAU
  const tilt = ready ? Math.sin(time * 1.8) * .025 * (1 - entryBlend) : Math.max(-.13, Math.min(.13, (game.aim.y - game.player.y) * .9))
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt)
  // Three flowing contrails follow the tail rather than the screen centre.
  for (let trail = 0; trail < 3; trail++) {
    ctx.beginPath()
    for (let j = 0; j <= 24; j++) {
      const t = j / 24, px = -size * (.85 + t * .7)
      const py = size * (.13 + Math.sin(time * 4 - t * 5 + trail) * .025 + trail * .016)
      if (!j) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
    const gradient = reuseGradient(ctx, 'contrail', [size], () => {
      const contrail = ctx.createLinearGradient(-size * 1.55, 0, -size * .85, 0); contrail.addColorStop(0, '#b5f4e000'); contrail.addColorStop(1, '#b5f4e056')
      return contrail
    })
    ctx.strokeStyle = gradient; ctx.lineWidth = trail === 0 ? 2 : 1; ctx.stroke()
  }
  if (game.invincible > 0 && !ready && timeHoleShootingActive(game)) ctx.globalAlpha = reduced ? .78 : .62 + Math.sin(time * 29) * .25
  // Map each attachment through the same wave used to build the dragon's 24 poses.
  const attachment = (t: number, sourceY: number) => ({
    x: (t - .978) * size,
    y: (-.18 + (44 + bendAt(phase, t) + sourceY * 240) / 720) * size,
  })
  const foot = attachment(.755, .88), ellieW = size * .17, ellieH = ellieW * art.ellie.height / art.ellie.width
  ctx.save(); ctx.translate(foot.x, foot.y)
  // The joined hands stay fixed; the body swings behind them in the slipstream.
  ctx.rotate(.18 + (reduced ? 0 : Math.sin(time * 3.4 - .7) * .16) - tilt * .6)
  ctx.drawImage(art.ellie, -ellieW * .583, -ellieH * .04, ellieW, ellieH); ctx.restore()
  // The baked glow pose sits under the frame where its canvas shadow used to be drawn.
  const halo = art.glows[pose], unit = size / 720
  if (halo) ctx.drawImage(halo, -size * .978 - art.glow.pad * unit, -size * .18 - art.glow.pad * unit, halo.width / art.glow.scale * unit, halo.height / art.glow.scale * unit)
  ctx.drawImage(art.frames[pose], -size * .978, -size * .18, size, size * 330 / 720)
  const seat = attachment(.55, .39), sukettoW = size * .19, sukettoH = sukettoW * art.suketto.height / art.suketto.width
  ctx.save(); ctx.translate(seat.x, seat.y); ctx.rotate(.11 - tilt * .5 + (reduced ? 0 : Math.sin(phase - .7) * .025))
  ctx.drawImage(art.suketto, -sukettoW * .64, -sukettoH * .70, sukettoW, sukettoH); ctx.restore()
  const riderW = size * .12, saddle = bendAt(phase, .7) / 720 * size
  ctx.save(); ctx.translate(-size * .32, -size * .068 + saddle); ctx.rotate(-tilt * .55 + Math.sin(phase) * .025)
  ctx.drawImage(art.rider, 0, 0, riderW, riderW * art.rider.height / art.rider.width); ctx.restore()
  ctx.strokeStyle = '#ead49b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-size * .24, size * .04 + saddle); ctx.quadraticCurveTo(-size * .13, size * .09, -size * .11, 0); ctx.stroke()
  if (!ready && timeHoleShootingActive(game)) {
    const flash = Math.max(0, 1 - (game.elapsed % .145) / .11)
    glow(ctx, size * .012, 0, size * .095, '#b6ffe9', flash * .8)
    ctx.fillStyle = `rgba(237,255,244,${flash})`; ctx.beginPath(); ctx.ellipse(size * .025, 0, size * .025, size * .012, 0, 0, TAU); ctx.fill()
  }
  ctx.restore()
}
export function drawTimeHole(ctx: CanvasRenderingContext2D, w: number, h: number, game: TimeHoleGame, art: TimeHoleArt | null, time: number, reduced: boolean, presentation?: { travel: number; launchProgress?: number }) {
  // The caller sets a plain scale of the canvas ratio before every frame.
  const ratio = ctx.getTransform().a
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  const impactAge = game.fallTime === null ? -1 : game.fallTime - UTSURO_FALL_IMPACT
  if (!reduced && impactAge >= 0 && impactAge < 2) {
    const kick = Math.exp(-impactAge * 2.5) * Math.min(23, w * .045)
    ctx.translate(w / 2 + Math.sin(impactAge * 83 + 1) * kick, h / 2 + Math.sin(impactAge * 109) * kick * .65)
    ctx.rotate(Math.sin(impactAge * 61) * kick * .00065)
    const zoom = 1 + Math.max(kick * 3 / w, kick * 3 / h)
    ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h / 2)
  }
  drawRealm(ctx, w, h, game, art, time, reduced, ratio, presentation?.travel)
  const ready = game.phase === 'ready', view = timeHoleViewport(w, h), fieldH = view.height
  if (ready) {
    if (art) {
      const mobile = w < 700 && h > w
      const p = presentation?.launchProgress ?? 0, ease = p * p * (3 - 2 * p)
      const heroSize = heroDragonSize(w, h)
      const size = heroSize + (dragonLength(view.aspect) * w - heroSize) * ease
      const x = w * (.95 + (game.player.x - .95) * ease + (reduced ? 0 : Math.sin(p * Math.PI) * .09))
      const heroY = h * (mobile ? (h < 700 ? .84 : .76) : .55)
      const y = heroY + (view.top + game.player.y * fieldH - heroY) * ease
      if (p > 0 && !reduced) {
        const strength = Math.sin(p * Math.PI)
        ctx.save(); ctx.globalCompositeOperation = 'screen'
        for (let i = 0; i < 35; i++) {
          const sx = wrap(i * 173.7 - p * w * 3.5, w + 400) - 200, sy = wrap(i * 91.3, h)
          const length = (35 + i % 6 * 18) * strength
          const beam = ctx.createLinearGradient(sx - length, sy, sx, sy)
          beam.addColorStop(0, '#9edee600'); beam.addColorStop(1, `rgba(180,239,235,${strength * .4})`)
          ctx.strokeStyle = beam; ctx.lineWidth = i % 5 ? 1 : 2; ctx.beginPath(); ctx.moveTo(sx - length, sy); ctx.lineTo(sx, sy); ctx.stroke()
        }
        const gateX = w * (1.3 - p * 1.7)
        ctx.translate(gateX, h * .5); ctx.strokeStyle = `rgba(188,243,226,${strength * .6})`; ctx.shadowColor = '#a1ffe4'; ctx.shadowBlur = 25; ctx.lineWidth = 3
        ctx.beginPath(); ctx.ellipse(0, 0, w * .07, h * .72, -.12, 0, TAU); ctx.stroke(); ctx.restore()
      }
      glow(ctx, x - size * .4, y + size * .03, size * .66, '#8adcc6', .14 * (1 - ease))
      drawDragon(ctx, art, x, y, size, game, time, reduced, true, ease)
    }
    ctx.restore(); return
  }
  ctx.save(); ctx.translate(0, view.top)
  if (!reduced && game.damageFlash > 0) ctx.translate(Math.sin(time * 92) * 4 * game.damageFlash, Math.cos(time * 73) * 3 * game.damageFlash)
  const px = game.player.x * w, py = game.player.y * fieldH
  // The dotted line communicates that firing is horizontal, without a target reticle.
  if (timeHoleShootingActive(game)) {
    const guide = ctx.createLinearGradient(px + 20, py, Math.min(w, px + w * .35), py)
    guide.addColorStop(0, '#c8fce832'); guide.addColorStop(1, '#c8fce800')
    ctx.strokeStyle = guide; ctx.lineWidth = 1; ctx.setLineDash([2, 10]); ctx.beginPath(); ctx.moveTo(px + 20, py); ctx.lineTo(w, py); ctx.stroke(); ctx.setLineDash([])
  }
  drawTimeRift(ctx, game, w, fieldH, reduced)
  for (const enemy of game.enemies) drawEnemy(ctx, enemy, w, fieldH, time, reduced, ratio)
  if (game.boss && art) drawTimeHoleBoss(ctx, game.boss, art.bossFrames, w, fieldH, view.aspect, reduced)
  if (game.utsuro && art) drawUtsuro(ctx, game, art.utsuro, w, fieldH, reduced)
  if (game.shots.length) {
    // Every breath shot has the same glowing shape for this field size.
    const length = Math.min(65, w * .055), r = Math.max(2, fieldH * .006), blur = 12 * ratio / formerRatio()
    const shape = stamp('shot', `${length}:${r}:${ratio}:${blur}`, ratio, length, r, r * 2, r, blur, c => {
      const tail = c.createLinearGradient(-length, 0, r * 2, 0)
      tail.addColorStop(0, '#73f8cf00'); tail.addColorStop(.75, '#92ffd6ae'); tail.addColorStop(1, '#f3ffec')
      c.shadowColor = '#95f7d7'; c.shadowBlur = blur; c.fillStyle = tail
      c.beginPath(); c.moveTo(-length, 0); c.quadraticCurveTo(0, -r * 2, r * 2, 0); c.quadraticCurveTo(0, r * 2, -length, 0); c.fill()
    })
    for (const shot of game.shots) ctx.drawImage(shape.canvas, shot.x * w + shape.x, shot.y * fieldH + shape.y, shape.w, shape.h)
  }
  for (const shot of game.hostiles) {
    const x = shot.x * w, y = shot.y * fieldH, r = fieldH * .012
    glow(ctx, x, y, r * 4, shot.kind === 'boss' ? '#d78bff' : '#ffa59b', .48)
    ctx.strokeStyle = '#ffadba6b'; ctx.lineWidth = r * 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - shot.vx * w * .09, y - shot.vy * fieldH * .09); ctx.stroke()
    circle(ctx, x, y, r); ctx.fillStyle = '#fff0d9'; ctx.fill(); ctx.strokeStyle = shot.kind === 'boss' ? '#eab8ff' : '#ff979b'; ctx.lineWidth = 1.5; ctx.stroke()
  }
  if (art) {
    ctx.save()
    const fall = game.fallTime === null ? 0 : Math.max(0, game.fallTime - UTSURO_FALL_IMPACT)
    if (fall > 0) {
      const gravity = Math.max(0, fall - .13)
      const drop = Math.min(2.1, gravity * gravity * .14)
      const recoil = reduced ? 0 : Math.sin(Math.min(1, fall / .24) * Math.PI) * Math.min(w * .08, 65)
      ctx.translate(px - fall * w * .025 - recoil, py + drop * fieldH - recoil * .35)
      ctx.rotate(reduced ? .12 : Math.min(.78, gravity * .35) - Math.sin(Math.min(1, fall / .3) * Math.PI) * .3)
      ctx.translate(-px, -py)
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, fall - 3) / 3)
    }
    drawDragon(ctx, art, px, py, dragonLength(view.aspect) * w, game, time, reduced, false)
    ctx.restore()
  }
  drawUtsuroFall(ctx, game, w, fieldH, reduced)
  const hit = playerHitPoint(game.player, view.aspect)
  if (game.invincible > 0 && timeHoleShootingActive(game)) {
    ctx.save(); ctx.translate(hit.x * w, hit.y * fieldH); ctx.strokeStyle = '#afffe58a'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.ellipse(0, 0, fieldH * .084, fieldH * .09, 0, -.4 * Math.PI, .4 * Math.PI); ctx.stroke(); ctx.restore()
  }
  for (const burst of game.bursts) {
    const t = burst.age / .85, x = burst.x * w, y = burst.y * fieldH, size = fieldH * (burst.kind === 'hit' ? .038 : .09)
    const color = burst.kind === 'hurt' ? '#ffacbb' : burst.kind === 'memory' ? '#ffe4a6' : '#d4b8ff'
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t)
    glow(ctx, x, y, size * (1 + t), color, (1 - t) * .55)
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(.5, (1 - t) * 2); circle(ctx, x, y, size * (.2 + t * 1.4)); ctx.stroke()
    for (let i = 0; i < (burst.kind === 'hit' ? 6 : 17); i++) {
      const angle = i * 2.399 + burst.seed, distance = size * (.1 + t * (1 + i % 3 * .35))
      ctx.save(); ctx.translate(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance + t * t * 25); ctx.rotate(angle + t * 3)
      ctx.fillStyle = i % 3 ? color : '#f6fff4'; ctx.fillRect(-2, -1, (1 - t) * (i % 3 ? 5 : 9), (1 - t) * 3); ctx.restore()
    }
    if (burst.points && t > .12) {
      ctx.fillStyle = burst.kind === 'memory' ? '#ffe9bb' : '#e7fff4'; ctx.font = `600 ${Math.max(11, fieldH * .025)}px 'Nunito',sans-serif`; ctx.textAlign = 'center'
      ctx.fillText(burst.kind === 'memory' ? '縁 +23' : `+${burst.points}`, x, y - size * .65 - t * 30)
    }
    ctx.restore()
  }
  if (game.pulse > 0) {
    const p = game.pulse, length = w - px, half = Math.sin(p * Math.PI) * fieldH * .3 + fieldH * .035
    ctx.save(); ctx.globalCompositeOperation = 'screen'
    const beam = ctx.createLinearGradient(px, py - half, px, py + half)
    beam.addColorStop(0, '#a4ffdf00'); beam.addColorStop(.34, `rgba(102,235,186,${p * .46})`); beam.addColorStop(.5, `rgba(242,255,225,${p * .8})`); beam.addColorStop(.66, `rgba(102,235,186,${p * .46})`); beam.addColorStop(1, '#a4ffdf00')
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(w + 20, py - half); ctx.lineTo(w + 20, py + half); ctx.closePath(); ctx.fill()
    for (let i = 0; i < 5; i++) {
      const progress = wrap((1 - p) * 2.1 + i * .2, 1), x = px + progress * length
      ctx.strokeStyle = `rgba(214,255,227,${p * (1 - progress) * .7})`; ctx.lineWidth = reduced ? 1 : 2
      ctx.beginPath(); ctx.ellipse(x, py, fieldH * .025, half * progress + 6, 0, 0, TAU); ctx.stroke()
    }
    glow(ctx, px, py, fieldH * .2, '#d3ffe7', p * .8); ctx.restore()
  }
  ctx.restore()
  if (game.damageFlash > 0) {
    const warning = ctx.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, Math.max(w, h) * .7)
    warning.addColorStop(0, '#ff749900'); warning.addColorStop(1, `rgba(236,86,123,${game.damageFlash * (reduced ? .12 : .4)})`)
    ctx.fillStyle = warning; ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}
