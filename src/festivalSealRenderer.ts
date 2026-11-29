import type { EndingScene } from './festivalEndingSequence'
import type { EndingArtwork } from './festivalAwakeningRenderer'
import { clamp01, smooth } from './festivalAwakeningMotion'
import { drawFalloff, type Falloff } from './festivalAwakeningAtmosphere'
import { sealLayout, sealMotion, sealTime, sealVine, type VinePoint } from './festivalSealMotion'
import { perfCount } from './perf'

const TAU = Math.PI * 2
const random = (seed: number) => { const n = Math.sin(seed * 127.1 + 31.7) * 43758.5453; return n - Math.floor(n) }
const flowers: HTMLCanvasElement[] = []

const GLOW: Falloff = [[0, 1], [.3, .48], [.7, .08], [1, 0]]
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, rgb: string, alpha: number) {
  drawFalloff(ctx, x, y, radius, radius, rgb, GLOW, alpha)
}

function leafBody(ctx: CanvasRenderingContext2D, size: number) {
  const g = ctx.createLinearGradient(0, -size * .28, 0, size * .3)
  g.addColorStop(0, '#b6bc8b'); g.addColorStop(.45, '#728967'); g.addColorStop(1, '#283b39')
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0)
  ctx.bezierCurveTo(size * .22, -size * .42, size * .72, -size * .36, size, 0)
  ctx.bezierCurveTo(size * .65, size * .30, size * .3, size * .32, 0, 0); ctx.fill()
}
const VEIN = '#d4d1a178'

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); leafBody(ctx, size)
  ctx.strokeStyle = VEIN; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(size * .92, 0); ctx.stroke(); ctx.restore()
}

// Branch foliage stamps a shaded leaf body painted once per size step, instead of building a gradient for each
// of the ~170 leaves on every frame. The step nearest above the on-screen size keeps edges from aliasing;
// the 0.6px midribs stay vector lines, stroked once per twig in vines().
const leafStamps: HTMLCanvasElement[] = []
function leafStamp(step: number) {
  if (leafStamps[step]) return leafStamps[step]
  const canvas = leafStamps[step] = document.createElement('canvas'); canvas.width = step + 2; canvas.height = Math.ceil(1 + step * .54 + 1)
  const c = canvas.getContext('2d')!; c.translate(1, 1 + step * .3); leafBody(c, step)
  return canvas
}
function stampLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number, scale: number) {
  const device = size * scale, step = device <= 8 ? 8 : device <= 16 ? 16 : device <= 32 ? 32 : 64, stamp = leafStamp(step), k = size / step
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
  ctx.drawImage(stamp, -k, -(1 + step * .3) * k, stamp.width * k, stamp.height * k); ctx.restore()
}

// Detailed botanical stamps are drawn once. Hundreds of shaded petals can then
// move with the living branches without creating gradients every video frame.
function flowerCluster(variant: number) {
  if (flowers[variant]) return flowers[variant]
  const canvas = document.createElement('canvas'); canvas.width = 192; canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.lineCap = 'round'
  for (let sprig = 0; sprig < 3; sprig++) {
    const sx = 93 + (sprig - 1) * 24, length = 128 + random(variant * 20 + sprig) * 72
    ctx.strokeStyle = '#626352'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(96, 12); ctx.quadraticCurveTo(sx + 12, 60, sx - 5, length + 34); ctx.stroke()
    for (let row = 0; row < 13; row++) {
      const p = row / 13, cy = 36 + p * length, spread = 25 * (1 - p) + 3
      for (let side = -1; side <= 1; side++) {
        const seed = variant * 131 + sprig * 37 + row * 3 + side
        const x = sx + side * spread * .65 + (random(seed) - .5) * 8, y = cy + random(seed + 4) * 7
        const size = (12 - p * 7) * (.85 + random(seed + 9) * .3)
        ctx.save(); ctx.translate(x, y); ctx.rotate(side * .28 + (random(seed + 2) - .5) * .4)
        const g = ctx.createLinearGradient(-size, -size * .3, size * .55, size * 1.4)
        g.addColorStop(0, '#eee0ff'); g.addColorStop(.3, variant % 2 ? '#c1a3dd' : '#ba91da')
        g.addColorStop(.68, '#8a61ac'); g.addColorStop(1, '#443458')
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -size * .48)
        ctx.bezierCurveTo(-size * 1.1, -size * .55, -size * .85, size * .58, 0, size * 1.15)
        ctx.bezierCurveTo(size * .88, size * .58, size * .95, -size * .4, 0, -size * .48); ctx.fill()
        ctx.strokeStyle = '#f5e4fb65'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(-size * .44, -size * .18)
        ctx.quadraticCurveTo(-size * .53, size * .29, -size * .12, size * .66); ctx.stroke()
        ctx.fillStyle = '#e4cea6'; ctx.beginPath(); ctx.ellipse(0, 0, size * .14, size * .25, 0, 0, TAU); ctx.fill()
        ctx.restore()
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    leaf(ctx, 96 + (i - 3) * 4, 14 + i * 3, 22 + i % 3 * 5, i % 2 ? -.65 : -2.55)
  }
  flowers[variant] = canvas
  return canvas
}

// Grain lines wander off the branch; `grain` < 0 strokes the branch's own centre line.
// Positions are computed in place, so no point arrays are allocated per frame.
function strokePoints(ctx: CanvasRenderingContext2D, points: VinePoint[], color: string, width: number, offset = 0, grain = -1) {
  const px = (p: VinePoint) => grain < 0 ? p.x : p.x + Math.sin(p.p * 58 + grain * 3) * p.width * .12
  const py = (p: VinePoint) => grain < 0 ? p.y : p.y + Math.cos(p.p * 42 + grain) * p.width * .09
  ctx.beginPath()
  for (let i = 0; i < points.length; i++) {
    const p = points[i], prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)]
    const dx = px(next) - px(prev), dy = py(next) - py(prev), length = Math.hypot(dx, dy) || 1
    const x = px(p) - dy / length * p.width * offset, y = py(p) + dx / length * p.width * offset
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
  }
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke()
}

const normals: number[] = []
function wood(ctx: CanvasRenderingContext2D, points: VinePoint[], front: boolean, u: number) {
  if (points.length < 2) return
  // A tapered silhouette, shaded edges and wandering grain give the branches
  // a woody cross section instead of a uniform luminous line.
  normals.length = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    normals.push(-(b.y - a.y) / length, (b.x - a.x) / length)
  }
  ctx.beginPath()
  for (let i = 0; i < points.length; i++) {
    const p = points[i], x = p.x + normals[i * 2] * p.width, y = p.y + normals[i * 2 + 1] * p.width
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
  }
  for (let i = points.length - 1; i >= 0; i--) { const p = points[i]; ctx.lineTo(p.x - normals[i * 2] * p.width, p.y - normals[i * 2 + 1] * p.width) }
  ctx.closePath()
  const first = points[0], last = points[points.length - 1]
  const gradient = ctx.createLinearGradient(first.x, first.y - u * .12, last.x + 1, last.y + u * .1)
  gradient.addColorStop(0, front ? '#796773' : '#494050')
  gradient.addColorStop(.38, front ? '#a29099' : '#75657c')
  gradient.addColorStop(.7, front ? '#655465' : '#4b4359')
  gradient.addColorStop(1, front ? '#a79b8c' : '#807189')
  ctx.fillStyle = gradient; ctx.fill()
  ctx.save(); ctx.clip()
  strokePoints(ctx, points, '#171b2980', Math.max(1, u * .0038), .74)
  strokePoints(ctx, points, front ? '#e0c8b566' : '#b8a6c244', Math.max(.7, u * .0024), -.65)
  for (let grain = 0; grain < 4; grain++) {
    strokePoints(ctx, points, grain % 2 ? '#ceadc33a' : '#25263955', Math.max(.5, u * .0008), -.4 + grain * .25, grain)
  }
  for (let i = 2; i < points.length - 2; i += 3) {
    const p = points[i], nx = normals[i * 2], ny = normals[i * 2 + 1], length = p.width * (.4 + random(i) * .7)
    ctx.strokeStyle = '#332c3d55'; ctx.lineWidth = Math.max(.6, u * .0008)
    ctx.beginPath(); ctx.moveTo(p.x + nx * length, p.y + ny * length)
    ctx.quadraticCurveTo(p.x - ny * length * .7, p.y + nx * length * .7, p.x - nx * length * .6, p.y - ny * length * .6); ctx.stroke()
  }
  ctx.restore()
}

function vines(ctx: CanvasRenderingContext2D, paths: VinePoint[][], front: boolean, time: number, u: number, reduced: boolean) {
  const m = sealMotion(time, reduced)
  if (m.branches <= 0) return
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  // Device pixels per canvas unit, for picking leaf stamp sizes (the twigs below only translate and rotate).
  const matrix = ctx.getTransform(), scale = Math.hypot(matrix.a, matrix.b)
  paths.forEach((points, branch) => {
    ctx.globalAlpha = m.branches * (front ? 1 : .88)
    let segment: VinePoint[] = []
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      if ((p.z > 0) === front) {
        if (!segment.length && i > 0) segment.push(points[i - 1])
        segment.push(p)
      } else if (segment.length) { segment.push(p); wood(ctx, segment, front, u); segment = [] }
    }
    wood(ctx, segment, front, u)
    // Small forks and compound foliage belong to the same depth plane as their stem.
    for (let j = 10; j < points.length - 5; j += 14) {
      const p = points[j]
      if ((p.z > 0) !== front) continue
      const sprout = smooth(p.p + .025, p.p + .15, points[points.length - 1].p)
      const size = u * (.055 + random(branch * 17 + j) * .055) * (1 - m.bind * .55) * sprout
      if (size < 1) continue
      const sway = reduced ? 0 : Math.sin(time * 2.1 + j * .3 + branch) * .13 * (1 - m.bind)
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sway)
      const direction = (j + branch) % 2 ? 1 : -1
      ctx.strokeStyle = front ? '#a99775' : '#807087'; ctx.lineWidth = Math.max(.7, p.width * .27)
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(size * .35 * direction, -size * .4, size * .65 * direction, -size * .3, size * .8 * direction, -size * .62); ctx.stroke()
      for (let l = 0; l < 4; l++) {
        stampLeaf(ctx, size * l * .18 * direction, -size * l * .12, size * (.27 - l * .035), direction > 0 ? -.4 - l * .15 : -2.8 + l * .13, scale)
      }
      // The four midribs, as 0.6px lines like the vector leaves, in a single stroke.
      ctx.beginPath()
      for (let l = 0; l < 4; l++) {
        const x = size * l * .18 * direction, y = -size * l * .12, length = size * (.27 - l * .035) * .92
        const angle = direction > 0 ? -.4 - l * .15 : -2.8 + l * .13, cos = Math.cos(angle), sin = Math.sin(angle)
        ctx.moveTo(x + cos, y + sin); ctx.lineTo(x + cos * length, y + sin * length)
      }
      ctx.strokeStyle = VEIN; ctx.lineWidth = .6; ctx.stroke()
      const clusterH = size * (front ? 1.36 : 1.12)
      ctx.drawImage(flowerCluster((branch + j) % 3), -clusterH * .36, -clusterH * .06, clusterH * .75, clusterH)
      ctx.restore()
    }
    if (!reduced && points.length > 2) {
      const tip = points[points.length - 1]
      if ((tip.z > 0) === front && time < 4.4) glow(ctx, tip.x, tip.y, u * .036, '233,215,171', .55)
    }
  })
  ctx.restore()
}

function captive(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean, art?: EndingArtwork) {
  const m = sealMotion(time, reduced), target = sealLayout(w, h), image = art?.utsuro
  if (!image?.naturalWidth || m.actor <= 0) return
  const height = target.actorHeight * m.scale, width = height * image.naturalWidth / image.naturalHeight
  ctx.save(); ctx.translate(target.x, target.y + m.sway * target.u * .009)
  ctx.rotate(reduced ? 0 : m.sway * .015 + m.bind * -.12)
  // Resolve the silhouette out of the mist before the scene label changes.
  // Composite the translucent artwork once, avoiding overlapping strip seams.
  ctx.globalAlpha = m.actor * .91
  if (m.reveal < .99) ctx.filter = `blur(${(1 - m.reveal) * target.u * .009}px)`
  ctx.transform(1, 0, m.sway * .018, 1, 0, 0)
  ctx.drawImage(image, -width / 2, -height / 2, width, height)
  ctx.restore()
}

function mist(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean, front: boolean) {
  const target = sealLayout(w, h), m = sealMotion(time, reduced), { x, y, u } = target
  const power = m.reveal * (1 - smooth(4.6, 6.7, time))
  if (power <= 0) return
  for (let i = 0; i < 10; i++) {
    const phase = i * 2.399 + m.life * .28
    const radius = u * (.09 + random(i) * .09) * (1 - m.bind * .8)
    const px = x + Math.cos(phase) * target.radiusX * (front ? .85 : 1.1) * m.scale
    const py = y + Math.sin(phase) * target.radiusY * .8 * m.scale
    glow(ctx, px, py, radius, front ? '174,148,196' : '85,58,112', power * (front ? .065 : .22))
  }
  // Residual wind bends toward the binding point, joining the preceding storm.
  if (!reduced) {
    ctx.save(); ctx.lineWidth = .8
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + time * .5, r = u * (.15 + random(i + 7) * .20) * m.scale
      ctx.strokeStyle = `rgba(204,185,221,${power * .085})`
      ctx.beginPath(); ctx.ellipse(x, y, r, r * .37, a * .2, a, a + .9); ctx.stroke()
    }
    ctx.restore()
  }
}

function sealBloom(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean) {
  const { x, y, u } = sealLayout(w, h), m = sealMotion(time, reduced)
  const light = smooth(4.35, 5.35, time) * (1 - smooth(5.35, 7.6, time))
  ctx.save(); ctx.globalCompositeOperation = 'screen'
  glow(ctx, x, y, u * (.15 + light * .65), '242,218,179', light * (reduced ? .24 : .57))
  glow(ctx, x, y, u * .14, '255,242,214', light * .8)
  if (!reduced && time > 4.7 && time < 7) {
    const p = (time - 4.7) / 2.3
    ctx.save(); ctx.translate(x, y)
    for (let i = 0; i < 7; i++) {
      ctx.save(); ctx.rotate(i * 2.4 + .1)
      const length = u * (.25 + p * 1.1), breadth = u * .018 * (1 - p)
      const g = ctx.createLinearGradient(0, 0, length, 0)
      g.addColorStop(0, `rgba(255,232,190,${Math.sin(p * Math.PI) * .24})`); g.addColorStop(1, 'rgba(255,232,190,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(length * .5, -breadth, length, -breadth * .2)
      ctx.lineTo(length, breadth * .2); ctx.quadraticCurveTo(length * .5, breadth, 0, 0); ctx.fill(); ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
  if (!reduced && time > 4.7 && time < 9.2) {
    const age = time - 4.7
    for (let i = 0, petals = perfCount(75); i < petals; i++) {
      const delay = random(i + 12) * .65, p = clamp01((age - delay) / 3.5)
      if (p <= 0 || p >= 1) continue
      const a = i * 2.39996, reach = u * (.13 + random(i) * .46) * (1 - (1 - p) ** 2)
      ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * .75
      ctx.translate(x + Math.cos(a) * reach, y + Math.sin(a) * reach * .68 + p * p * u * .2)
      ctx.rotate(a + p * 4); ctx.fillStyle = i % 3 ? '#d9bde9' : '#f8dfb0'
      const size = u * (.0025 + random(i + 4) * .004)
      ctx.beginPath(); ctx.ellipse(0, 0, size, size * 2, 0, 0, TAU); ctx.fill(); ctx.restore()
    }
  }
  if (m.seal > 0) {
    const radius = u * .055, bob = reduced ? 0 : Math.sin((time - 7.3) * 1.1) * u * .004 * smooth(7.3, 8.2, time)
    ctx.save(); ctx.translate(x, y + bob); ctx.globalAlpha = m.seal
    glow(ctx, 0, 0, radius * 3, '229,198,242', .31)
    const orb = ctx.createRadialGradient(-radius * .2, -radius * .3, 0, 0, 0, radius)
    orb.addColorStop(0, '#594556'); orb.addColorStop(.65, '#2d253c'); orb.addColorStop(1, '#e0c79a')
    ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#f1d9aeaa'; ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(0, 0, radius * 1.12, 0, TAU); ctx.stroke()
    ctx.fillStyle = '#fae4b5'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `${radius * .94}px "Yu Mincho", "Hiragino Mincho ProN", serif`; ctx.fillText('封', 0, radius * .05)
    ctx.restore()
  }
}

export default function drawSeal(ctx: CanvasRenderingContext2D, w: number, h: number, scene: EndingScene, elapsed: number, reduced: boolean, art?: EndingArtwork) {
  // Carry the previous dialogue's distant shadow into the opening storm too.
  if (scene === 'awakening' && elapsed < 2200 && art?.utsuro.naturalWidth) {
    const image = art.utsuro, fit = Math.min(w * .23 / image.naturalWidth, h * .35 / image.naturalHeight)
    ctx.save(); ctx.globalAlpha = .16 * (1 - smooth(0, 2.2, elapsed / 1000))
    ctx.drawImage(image, w * .735 - image.naturalWidth * fit / 2, h * .255 - image.naturalHeight * fit / 2, image.naturalWidth * fit, image.naturalHeight * fit)
    ctx.restore()
  }
  const time = sealTime(scene, elapsed)
  if (time === null || time <= -2.9) return
  const { u, x, y } = sealLayout(w, h), m = sealMotion(time, reduced)
  const paths = Array.from({ length: 6 }, (_, index) => sealVine(w, h, time, index, reduced))
  ctx.save()
  ctx.translate(Math.sin(time * 41) * m.impact * 2.8, Math.cos(time * 37) * m.impact * 1.7)
  glow(ctx, x, y, u * .42, '135,99,173', m.reveal * (1 - m.seal) * .18)
  mist(ctx, w, h, time, reduced, false)
  vines(ctx, paths, false, time, u, reduced)
  captive(ctx, w, h, time, reduced, art)
  mist(ctx, w, h, time, reduced, true)
  vines(ctx, paths, true, time, u, reduced)
  sealBloom(ctx, w, h, time, reduced)
  ctx.restore()
}
