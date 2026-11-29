import { coursePoint, courseCamera, createCourseSamples, sampleCourse, COURSE_LOOPS } from './capsuleCoursePath'
import { COURSE_END, ROLL_BPM, ROLL_BASE_SPEED, RHYTHM_JUMP_SECONDS, rollZone, rollItemX, trackCenter, trackHalfWidth, type RollState, type RollItem, type RollEvent } from './capsuleRollRules'
import { perfCount } from './perf'
export interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
const TAU = Math.PI * 2
// Glowing pieces are drawn once with their canvas shadow into sprites at the course's device scale, then stamped.
// Shadow blurs were device pixels at the former canvas ratio (up to 2); `blurScale` keeps their CSS size.
// A shadow ignores the transform, so the loops' zoom (down to about .45) shrank the pieces but not their glow. Sprites are
// therefore kept per zoom stage, drawn at the smallest stage not below the zoom with the same device blur: a stamp shrinks
// by at most about 1.25x (no broken thin lines) and its glow keeps roughly 80-100% of the former size.
type Sprite = { canvas: HTMLCanvasElement; halfW: number; halfH: number }
const STAGES = [1, .8, .64, .5, .4]
const sprites = STAGES.map(() => new Map<string, Sprite>())
let spriteScale = 0, blurScale = 1
function spriteStage(zoom: number) {
  let stage = 0
  while (stage + 1 < STAGES.length && STAGES[stage + 1] >= zoom - 1e-3) stage++
  return stage
}
function sprite(stage: number, key: string, halfW: number, halfH: number, blur: number, draw: (c: CanvasRenderingContext2D, blur: number) => void) {
  const cache = sprites[stage]
  let made = cache.get(key)
  if (made) return made
  const scale = spriteScale * STAGES[stage], device = blur * blurScale, pad = (Math.ceil(device * 1.5) + 2) / scale, canvas = document.createElement('canvas')
  canvas.width = Math.ceil((halfW + pad) * 2 * scale); canvas.height = Math.ceil((halfH + pad) * 2 * scale)
  const c = canvas.getContext('2d')!
  c.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2); draw(c, device)
  made = { canvas, halfW: canvas.width / 2 / scale, halfH: canvas.height / 2 / scale }
  cache.set(key, made)
  return made
}
function stampSprite(c: CanvasRenderingContext2D, made: Sprite, x: number, y: number, scale = 1) {
  c.drawImage(made.canvas, x - made.halfW * scale, y - made.halfH * scale, made.halfW * 2 * scale, made.halfH * 2 * scale)
}
// The nebulae are radial gradients from one colour to transparent; a scaled 256px sprite shades the same pixels.
function nebulaSprite(odd: boolean) {
  const key = odd ? 'nebula-odd' : 'nebula-even'
  let made = sprites[0].get(key)
  if (!made) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
    const c = canvas.getContext('2d')!, gradient = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, odd ? '#9c00f020' : '#ff008838'); gradient.addColorStop(1, '#d200a000')
    c.fillStyle = gradient; c.fillRect(0, 0, 256, 256)
    made = { canvas, halfW: 128, halfH: 128 }; sprites[0].set(key, made)
  }
  return made.canvas
}
/** Frees every sprite of every zoom stage; they are rebuilt on the next frame that needs them. */
export function releaseRollSprites() {
  for (const cache of sprites) { for (const made of cache.values()) made.canvas.width = made.canvas.height = 0; cache.clear() }
  spriteScale = 0
}
// The rails' glow was a shadow (blur 22 + pulse * 5) of their 4-unit stroke: a Gaussian across the rail, here five stacked
// translucent strokes. Band edges are in multiples of sigma; each band's alpha matches the Gaussian at its middle.
const RAIL_BANDS = [.5, 1, 1.5, 2.1, 2.9]
const RAIL_MIDDLES = [.25, .75, 1.25, 1.8, 2.5].map(at => Math.exp(-at * at / 2))
// A gradient is reused only on the same context with identical coordinates and colour stops.
const gradients = new WeakMap<CanvasRenderingContext2D, Map<string, { key: number[]; gradient: CanvasGradient }>>()
function reuseGradient(c: CanvasRenderingContext2D, slot: string, key: number[], create: () => CanvasGradient) {
  let slots = gradients.get(c)
  if (!slots) gradients.set(c, slots = new Map())
  const hit = slots.get(slot)
  if (hit && hit.key.length === key.length && hit.key.every((value, i) => value === key[i])) return hit.gradient
  const gradient = create(); slots.set(slot, { key, gradient })
  return gradient
}
// The road and rails share one centre-line sample per frame instead of ~16 coursePoint calls per point.
const centre = createCourseSamples()
let halfWidths = new Float64Array(0)
export function drawCapsule(c: CanvasRenderingContext2D, x: number, y: number, radius: number, rotation: number) {
  c.save(); c.translate(x, y); c.rotate(rotation); c.scale(radius / 23, radius / 23)
  const base = reuseGradient(c, 'capsule', [], () => {
    const gradient = c.createLinearGradient(-20, -20, 20, 20)
    gradient.addColorStop(0, '#fff0ff'); gradient.addColorStop(.6, '#af8cbd'); gradient.addColorStop(1, '#452b68')
    return gradient
  })
  circle(c, 0, 0, 23, base)
  c.beginPath(); c.arc(0, 0, 23, Math.PI, TAU); c.fillStyle = '#ff0c9c'; c.fill()
  c.beginPath(); c.moveTo(-23, 0); c.lineTo(23, 0); c.strokeStyle = '#ffbbed'; c.lineWidth = 2; c.stroke()
  c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.strokeStyle = '#fff4ff'; c.lineWidth = 2; c.stroke()
  c.beginPath(); c.ellipse(-7, -12, 9, 4, -.35, 0, TAU); c.fillStyle = '#fff3ffce'; c.fill()
  c.restore()
}
export function rollView(width: number, height: number) {
  const scale = Math.min(width / 600, height / 880)
  return { scale, offset: (width / scale - 600) / 2 }
}
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill()
}
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, rotation = 0) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5 + rotation, radius = i % 2 ? r * .47 : r
    const px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius
    if (!i) c.moveTo(px, py); else c.lineTo(px, py)
  }
  c.closePath()
}
function polygon(c: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number, angle: number) {
  c.beginPath()
  for (let i = 0; i < sides; i++) { const a = angle + i * TAU / sides; if (i === 0) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) }
  c.closePath()
}
export function emitSparks(sparks: Spark[], event: RollEvent) {
  const color = event.kind === 'boost' ? '#59fff5' : event.kind === 'flower' || event.kind === 'obstacle' ? '#ff2bad' : '#ffd0fa'
  for (let i = 0, count = perfCount(event.kind === 'wall' ? 7 : 18); i < count; i++) {
    const a = i * 2.399, speed = 45 + (i % 5) * 32
    sparks.push({ x: event.x, y: event.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: .5 + (i % 3) * .12, color, size: 3 + i % 4 })
  }
  if (sparks.length > 160) sparks.splice(0, sparks.length - 160)
}
export function drawRoll(c: CanvasRenderingContext2D, width: number, height: number, state: RollState,
  items: readonly RollItem[], sparks: Spark[], elapsed: number, reduced: boolean, musicTime = state.time,
  presentation: { showPlayer?: boolean; playerScreenY?: number } = {}) {
  const { scale, offset } = rollView(width, height)
  const w = width / scale, h = height / scale, camera = state.y - (presentation.playerScreenY ?? height * .38) / scale
  const showPlayer = presentation.showPlayer !== false
  const zone = rollZone(state.y), beat = musicTime * ROLL_BPM / 60
  // Only local glow changes on the beat; no full-screen flashes.
  // Reduced motion must keep ignoring elapsed and musicTime: IndoorGachaGame skips frames whose inputs are unchanged.
  const pulse = reduced ? .35 : (1 + Math.cos(beat * TAU)) / 2
  const movingTime = reduced ? 0 : elapsed
  // The caller's transform is a plain scale of the canvas ratio. Sprites follow the course scale times their zoom stage.
  const ratio = c.getTransform().a, blurs = ratio / Math.min(window.devicePixelRatio || 1, 2)
  if (spriteScale !== ratio * scale || blurScale !== blurs) { releaseRollSprites(); spriteScale = ratio * scale; blurScale = blurs }
  c.save(); c.scale(scale, scale); c.translate(offset, 0)
  const bg = reuseGradient(c, 'bg', [h, zone], () => {
    const gradient = c.createLinearGradient(0, 0, 600, h)
    gradient.addColorStop(0, ['#10051e', '#180524', '#150222'][zone]); gradient.addColorStop(1, '#070310')
    return gradient
  })
  c.fillStyle = bg; c.fillRect(-offset, 0, w, h)
  // Enormous pink nebulae behind floating geometry establish an otherworldly road.
  for (let i = 0; i < 4; i++) {
    const x = -offset + w * (.12 + i * .26), y = h * (.15 + .22 * (i % 3)) + Math.sin(movingTime * .2 + i) * 50, r = w * .38
    c.drawImage(nebulaSprite(i % 2 === 1), x - r, y - r, r * 2, r * 2)
  }
  // The moving pink lattice sits far below the suspended track.
  c.strokeStyle = '#f019cd18'; c.lineWidth = 1
  const shift = camera * .38 % 95
  c.beginPath()
  for (let y = -100; y < h + 100; y += 95) { c.moveTo(-offset, y - shift); c.lineTo(600 + offset, y - shift + 100) }
  for (let x = -offset - h; x < 700 + offset; x += 125) { c.moveTo(x, 0); c.lineTo(x + h * .6, h) }
  c.stroke()
  // Dust in one fill per size and colour (bit 0: large, bit 1: pale).
  const dust = perfCount(Math.ceil(w / 13))
  for (let style = 0; style < 4; style++) {
    c.beginPath()
    for (let i = 0; i < dust; i++) {
      if ((i % 6 === 0) !== ((style & 1) === 1) || (i % 4 === 0) !== style > 1) continue
      const x = i * 137.508 % w - offset, y = ((i * 119.4 - camera * .15) % h + h) % h, r = style & 1 ? 2.2 : 1
      c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU)
    }
    c.fillStyle = style > 1 ? '#ffd6f9a0' : '#cf74ec70'; c.fill()
  }
  for (let i = 0; i < Math.ceil(w / 150); i++) {
    const x = -offset + i * 156 + Math.sin(i * 9) * 40
    const y = ((i * 247 - camera * .48) % (h + 180) + h + 180) % (h + 180) - 70
    const r = 25 + i % 4 * 18
    polygon(c, x, y, r, i % 2 ? 3 : 4, movingTime * .1 + i)
    c.strokeStyle = '#ff24cc44'; c.lineWidth = 1.4; c.stroke()
    polygon(c, x, y, r * .65, 3, -movingTime * .16 + i)
    c.fillStyle = '#b7009e13'; c.fill(); c.strokeStyle = '#df48ff26'; c.stroke()
  }
  const view = courseCamera(state.y, w, h, (presentation.playerScreenY ?? height * .38) / scale)
  // Sprites under the view come from its zoom's stage; every stage stays cached until the course scale changes.
  const stage = spriteStage(view.zoom)
  c.save(); c.translate(view.screenX, view.screenY); c.scale(view.zoom, view.zoom)
  c.rotate(view.heading); c.translate(-view.x, -view.y)
  const nearbyLoop = COURSE_LOOPS.find(loop => state.y > loop.start - 900 && state.y < loop.end + 900)
  const from = Math.floor((nearbyLoop ? nearbyLoop.start - 1200 : state.y - 900) / 16) * 16
  const to = nearbyLoop ? nearbyLoop.end + 1200 : state.y + Math.max(2000, h + 500)
  const path = (distance: number, lateral = 0) => coursePoint(distance, lateral)
  // Same distances as the loops below; lateral offsets are applied exactly as coursePoint does.
  const { count, x: cx, y: cy, cos, sin } = sampleCourse(centre, from, to, 16)
  if (halfWidths.length < count) halfWidths = new Float64Array(cx.length)
  for (let i = 0, y = from; i < count; i++, y += 16) halfWidths[i] = trackHalfWidth(y)
  const road = (extra: number) => {
    c.beginPath()
    for (let i = 0; i < count; i++) {
      const lateral = -halfWidths[i] - extra, x = cx[i] + cos[i] * lateral, y = cy[i] - sin[i] * lateral
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y)
    }
    for (let y = Math.floor((to - from) / 16) * 16 + from; y >= from; y -= 16) {
      const i = (y - from) / 16
      if (i < count) { const lateral = halfWidths[i] + extra; c.lineTo(cx[i] + cos[i] * lateral, cy[i] - sin[i] * lateral) }
      else { const p = path(y, trackHalfWidth(y) + extra); c.lineTo(p.x, p.y) }
    }
    c.closePath()
  }
  // Layers of emissive rails form a bright pink highway suspended over the void.
  road(21); c.fillStyle = '#ff009d09'; c.fill()
  road(13); c.fillStyle = '#ff009e19'; c.fill()
  road(7); c.fillStyle = '#ef008d'; c.fill()
  road(2)
  const asphalt = reuseGradient(c, 'asphalt', [view.x, view.y], () => {
    const gradient = c.createLinearGradient(view.x - 150, view.y, view.x + 450, view.y)
    gradient.addColorStop(0, '#651049'); gradient.addColorStop(.4, '#2b0a30'); gradient.addColorStop(1, '#4c0b40')
    return gradient
  })
  c.fillStyle = asphalt; c.fill()
  // Both rails share each stroke; they never overlap each other.
  const rails = (inset: number) => {
    c.beginPath()
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) { const lateral = side * (halfWidths[i] - inset), x = cx[i] + cos[i] * lateral, y = cy[i] - sin[i] * lateral; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y) }
    }
  }
  // Measured in device pixels like the former shadow, so the glow keeps its size through the loops' zoom.
  const toDevice = c.getTransform(), unit = Math.hypot(toDevice.a, toDevice.b), opacity = c.globalAlpha
  const sigma = Math.hypot((22 + pulse * 5) / 2 * blurScale, 4 * unit / Math.sqrt(12)), peak = Math.min(1, 4 * unit / (sigma * Math.sqrt(TAU)))
  rails(0); c.strokeStyle = '#ff009d'
  for (let band = RAIL_BANDS.length - 1; band >= 0; band--) {
    const inside = peak * RAIL_MIDDLES[band], outside = band + 1 < RAIL_BANDS.length ? peak * RAIL_MIDDLES[band + 1] : 0
    c.globalAlpha = opacity * (1 - (1 - inside) / (1 - outside)); c.lineWidth = RAIL_BANDS[band] * sigma * 2 / unit; c.stroke()
  }
  c.globalAlpha = opacity
  c.strokeStyle = '#ff77df'; c.lineWidth = 4; c.stroke()
  c.strokeStyle = '#ffe0fa'; c.lineWidth = 1.4; c.stroke()
  rails(12); c.strokeStyle = '#fe3ca666'; c.lineWidth = 2; c.setLineDash([20, 28]); c.stroke(); c.setLineDash([])
  rails(-20); c.strokeStyle = '#ec128e55'; c.lineWidth = 1; c.stroke()
  // Distance chevrons and edge marks, one stroke each.
  const chevrons = new Path2D(), marks = new Path2D()
  for (let y = Math.floor(from / 100) * 100; y < to; y += 100) {
    const p = path(y), ux = Math.cos(p.heading), uy = -Math.sin(p.heading), at = (lx: number, ly: number) => [p.x + lx * ux - ly * uy, p.y + lx * uy + ly * ux] as const
    chevrons.moveTo(...at(-12, -7)); chevrons.lineTo(...at(0, 5)); chevrons.lineTo(...at(12, -7))
    for (const side of [-1, 1]) { const edge = side * (trackHalfWidth(y) + 13); marks.moveTo(...at(edge, 0)); marks.lineTo(...at(edge, 14)) }
  }
  c.strokeStyle = '#f950c43b'; c.lineWidth = 2; c.stroke(chevrons)
  c.strokeStyle = '#ff32b0'; c.lineWidth = 3; c.stroke(marks)
  // Giant wireframe diamonds drift past the road like portals in another dimension.
  for (let y = Math.floor(from / 900) * 900; y < to; y += 900) {
    const side = Math.floor(y / 900) % 2 ? 1 : -1, p = path(y, side * 275), x = p.x
    c.save(); c.translate(0, p.y - y)
    const outer = sprite(stage, 'diamond-outer', 67, 67, 15, (s, blur) => { s.shadowColor = '#ff1bb7'; s.shadowBlur = blur; polygon(s, 0, 0, 65, 4, Math.PI / 4); s.strokeStyle = '#fb2bbd90'; s.lineWidth = 2; s.stroke() })
    const inner = sprite(stage, 'diamond-inner', 48, 48, 15, (s, blur) => { s.shadowColor = '#ff1bb7'; s.shadowBlur = blur; polygon(s, 0, 0, 46, 4, Math.PI / 4); s.strokeStyle = '#a553f980'; s.lineWidth = 1; s.stroke() })
    c.save(); c.translate(x, y); c.rotate(movingTime * .12); stampSprite(c, outer, 0, 0); c.rotate(-movingTime * .21); stampSprite(c, inner, 0, 0); c.restore()
    circle(c, x, y, 4, '#ffbfeb'); c.restore()
  }
  if (COURSE_END < to + 120) {
    const p = path(COURSE_END), x = 0
    c.save(); c.translate(p.x, p.y); c.rotate(-p.heading); c.translate(0, -COURSE_END)
    stampSprite(c, sprite(stage, 'finish', 140, 27, 22, (s, blur) => { s.shadowColor = '#ff00b3'; s.shadowBlur = blur; s.fillStyle = '#ff36bb'; s.fillRect(-140, -27, 280, 54) }), x, COURSE_END + 15)
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) {
      c.fillStyle = (i + j) % 2 ? '#fff0fd' : '#35103e'; c.fillRect(x - 132 + i * 22, COURSE_END - 8 + j * 22, 22, 22)
    }
    c.font = '900 28px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff3fc'; c.fillText('FINISH', x, COURSE_END - 40); c.restore()
  }
  for (const item of items) {
    if (item.y < from || item.y > to) continue
    if (state.collected.has(item.id) && (item.kind === 'star' || item.kind === 'boost')) continue
    const itemX = rollItemX(item, state.time), p = path(item.y, itemX - trackCenter(item.y))
    c.save(); c.translate(p.x, p.y); c.rotate(-p.heading)
    const x = 0, y = 0
    // Each glowing item is its former drawing (shadow included) replayed once into a sprite; faded copies bake their alpha.
    const collected = state.collected.has(item.id), faded = collected ? .35 : 1
    if (item.kind === 'star') {
      const shape = sprite(stage, 'star', 21, 21, 20, (s, blur) => {
        s.shadowColor = '#ff22cd'; s.shadowBlur = blur
        star(s, 0, 0, 16, -.15); s.fillStyle = '#ff5acb'; s.fill(); s.strokeStyle = '#ffe3fa'; s.lineWidth = 2.5; s.stroke()
      })
      stampSprite(c, shape, x, y, (16 + (reduced ? 0 : Math.sin(movingTime * 3 + item.id) * 1.2)) / 16)
      star(c, x - 2, y - 2, 6); c.fillStyle = '#fff3fe'; c.fill()
    } else if (item.kind === 'flower') {
      const shape = sprite(stage, `flower${collected}`, 35, 35, collected ? 4 : 17, (s, blur) => {
        s.shadowColor = '#fe008e'; s.shadowBlur = blur
        for (let j = 0; j < 6; j++) {
          const a = j * TAU / 6
          polygon(s, Math.cos(a) * 20, Math.sin(a) * 20, 13, 4, a)
          s.fillStyle = collected ? '#612252' : '#ce006f'; s.fill(); s.strokeStyle = '#ff8acb'; s.lineWidth = 1.5; s.stroke()
        }
        circle(s, 0, 0, 13, '#ff137f'); circle(s, 0, 0, 6, '#ffddf9')
      })
      c.save(); c.translate(x, y); c.rotate(reduced ? 0 : elapsed * 1.1 + item.id); stampSprite(c, shape, 0, 0); c.restore()
    } else if (item.kind === 'bumper') {
      stampSprite(c, sprite(stage, `bumper${collected}`, 41, 41, 16, (s, blur) => {
        s.globalAlpha = faded; s.shadowColor = '#f9aa26'; s.shadowBlur = blur
        polygon(s, 0, 0, 32, 6, Math.PI / 6); s.fillStyle = '#7b2e52'; s.fill(); s.strokeStyle = '#ffc96a'; s.lineWidth = 4; s.stroke()
        circle(s, 0, 0, 20, '#ff9645'); circle(s, -5, -5, 7, '#fff1ae')
        s.strokeStyle = '#ffc96a80'; s.lineWidth = 2; s.beginPath(); s.arc(0, 0, 39, 0, TAU); s.stroke()
      }), x, y)
    } else if (item.kind === 'barrier') {
      stampSprite(c, sprite(stage, `barrier${collected}`, 53, 14, 15, (s, blur) => {
        s.globalAlpha = faded; s.shadowColor = '#ff4e7b'; s.shadowBlur = blur
        s.beginPath(); s.roundRect(-51, -12, 102, 24, 5); s.fillStyle = '#f03579'; s.fill()
        s.strokeStyle = '#fff0c0'; s.lineWidth = 3; s.stroke()
        s.save(); s.clip(); s.strokeStyle = '#421239'; s.lineWidth = 9
        for (let stripe = -65; stripe < 65; stripe += 22) { s.beginPath(); s.moveTo(stripe, -12); s.lineTo(stripe + 20, 12); s.stroke() }
        s.restore(); circle(s, -46, 0, 4, '#fff0c0'); circle(s, 46, 0, 4, '#fff0c0')
      }), x, y)
    } else if (item.kind === 'sweeper') {
      c.save(); c.globalAlpha *= faded
      c.strokeStyle = '#82efff55'; c.lineWidth = 2; c.setLineDash([5, 8])
      c.beginPath(); c.moveTo(item.x - itemX - 86, y); c.lineTo(item.x - itemX + 86, y); c.stroke(); c.setLineDash([])
      c.restore()
      stampSprite(c, sprite(stage, `sweeper${collected}`, 28, 28, 18, (s, blur) => {
        s.globalAlpha = faded; s.shadowColor = '#58d6ff'; s.shadowBlur = blur
        circle(s, 0, 0, 26, '#27316e'); s.strokeStyle = '#8deeff'; s.lineWidth = 3; s.stroke()
        for (const side of [-1, 1]) {
          s.beginPath(); s.moveTo(side * 6, -8); s.lineTo(side * 15, 0); s.lineTo(side * 6, 8)
          s.strokeStyle = '#b8ffff'; s.lineWidth = 3; s.stroke()
        }
      }), x, y)
    } else {
      stampSprite(c, sprite(stage, 'boost', 40, 39, 20, (s, blur) => {
        s.shadowColor = '#ff00ab'; s.shadowBlur = blur
        s.fillStyle = '#a40083'; s.strokeStyle = '#ffbcf6'; s.lineWidth = 2
        s.beginPath(); s.roundRect(-39, -38, 78, 76, 8); s.fill(); s.stroke()
        for (let i = -1; i <= 1; i++) {
          s.beginPath(); s.moveTo(-19, i * 17 - 9); s.lineTo(0, i * 17 + 4); s.lineTo(19, i * 17 - 9)
          s.strokeStyle = '#b4fffc'; s.lineWidth = 4; s.stroke()
        }
      }), x, y)
    }
    c.restore()
  }
  if (!reduced && showPlayer) {
    c.save()
    for (const spark of sparks) {
      const p = path(spark.y, spark.x - trackCenter(spark.y))
      const shape = sprite(stage, `spark${spark.color}${spark.size}`, spark.size + 1, spark.size + 1, 12, (s, blur) => {
        s.shadowColor = '#ff12bb'; s.shadowBlur = blur; star(s, 0, 0, spark.size); s.fillStyle = spark.color; s.fill()
      })
      c.globalAlpha = Math.min(1, spark.life * 2)
      c.translate(p.x, p.y); c.rotate(elapsed); stampSprite(c, shape, 0, 0); c.rotate(-elapsed); c.translate(-p.x, -p.y)
    }
    c.globalAlpha = 1
    for (let i = 14; i >= 1; i--) {
      const p = path(state.y - i * (state.boost > 0 ? 16 : 10), state.x - trackCenter(state.y) - state.vx * .003 * i)
      stampSprite(c, sprite(stage, `trail${i}${state.boost > 0}`, 19 - i, 19 - i, 12, (s, blur) => {
        s.shadowColor = '#ff12bb'; s.shadowBlur = blur
        circle(s, 0, 0, 18 - i, state.boost > 0 ? `rgba(99,255,240,${.38 - i * .025})` : `rgba(255,22,176,${.38 - i * .025})`)
      }), p.x, p.y)
    }
    c.restore()
  }
  if (showPlayer) {
    c.save()
    const p = path(state.y, state.x - trackCenter(state.y))
    const jump = Math.sin(state.jump / RHYTHM_JUMP_SECONDS * Math.PI)
    circle(c, p.x, p.y, 30 + pulse * 2, state.boost > 0 ? '#8fffff18' : '#ff23b928')
    if (state.jump > 0) { circle(c, p.x, p.y, 22, '#09021099'); c.strokeStyle = '#aafffa'; c.lineWidth = 3; c.stroke() }
    const glow = state.boost > 0 ? '#79ffff' : '#ff1bbe'
    const capsule = sprite(stage, `capsule${glow}`, 24, 24, 28, (s, blur) => { s.shadowColor = glow; s.shadowBlur = blur; drawCapsule(s, 0, 0, 23, 0) })
    c.translate(p.x, p.y - jump * 35); c.rotate(state.rotation); stampSprite(c, capsule, 0, 0, (23 + jump * 7) / 23)
    c.restore()
  }
  c.restore()
  if (!reduced && showPlayer) {
    // Speed lines, one stroke per colour.
    c.lineWidth = state.boost > 0 ? 2 : 1.2
    for (const accent of [false, true]) {
      c.beginPath()
      for (let i = accent ? 0 : 1; i < 18; i += accent ? 3 : i % 3 === 2 ? 2 : 1) {
        const x = i < 9 ? -offset + 12 + i * 13 : 588 + offset - (i - 9) * 13
        const y = (state.y * 1.7 + i * 103) % h
        c.moveTo(x, y); c.lineTo(x, y - 60 * (state.speed / ROLL_BASE_SPEED))
      }
      c.strokeStyle = accent ? state.boost > 0 ? '#a0ffff80' : '#ffd7f760' : '#ff3cbb40'; c.stroke()
    }
  }
  const vignette = reuseGradient(c, 'vignette', [h], () => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#0d021168'); gradient.addColorStop(.2, '#0d021100'); gradient.addColorStop(.8, '#0d021100'); gradient.addColorStop(1, '#0d02114a')
    return gradient
  })
  // Between 20% and 80% of the height the vignette is fully transparent; only its two bands are filled.
  c.fillStyle = vignette; c.fillRect(-offset, 0, w, h * .2); c.fillRect(-offset, h * .8, w, h * .2)
  c.restore()
}
