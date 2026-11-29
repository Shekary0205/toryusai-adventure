import type { EndingScene } from './festivalEndingSequence'
import { awakeningAtmosphere, awakeningMotion, clamp01, dragonSliceOffset, endingDragonShot, smooth } from './festivalAwakeningMotion'
import drawAwakeningAtmosphere, { drawFalloff, type Falloff } from './festivalAwakeningAtmosphere'
import { sealTime, sealTreeLayout } from './festivalSealMotion'
import { isLite, perfCount } from './perf'

export type EndingArtwork = { dragon: HTMLImageElement; ryu: HTMLImageElement; book: HTMLImageElement; utsuro: HTMLImageElement }
const TAU = Math.PI * 2
const GOLD = '255,225,167', LILAC = '214,166,255'
const STRAND = [`rgb(${LILAC})`, `rgb(${GOLD})`, `rgb(${LILAC})`]
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>[]>()
function reuseGradient(ctx: CanvasRenderingContext2D, key: string, make: () => CanvasGradient) {
  let frames = gradientFrames.get(ctx)
  if (!frames) gradientFrames.set(ctx, frames = [new Map(), new Map()])
  const gradient = frames[0].get(key) ?? frames[1].get(key) ?? make()
  frames[0].set(key, gradient)
  return gradient
}

// Paint the circular footprint itself (a pre-drawn falloff): no rectangular fill or bounded CSS filter.
const GLOW: Falloff = [[0, 1], [.28, .52], [.65, .12], [1, 0]]
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number) {
  drawFalloff(ctx, x, y, radius, radius, color, GLOW, alpha)
}

function sprite(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number, alpha: number, rotation = 0) {
  if (!image.naturalWidth || alpha <= 0) return
  const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight)
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.globalAlpha = alpha
  ctx.drawImage(image, -image.naturalWidth * fit / 2, -image.naturalHeight * fit / 2, image.naturalWidth * fit, image.naturalHeight * fit)
  ctx.restore()
}

export default function drawAwakening(ctx: CanvasRenderingContext2D, w: number, h: number, scene: EndingScene, elapsed: number, reduced: boolean, art?: EndingArtwork) {
  const t = elapsed / 1000, u = Math.min(w, h), awakening = scene === 'awakening'
  const layout = awakening ? endingDragonShot(w, h, elapsed, reduced) : sealTreeLayout(w, h, sealTime(scene, elapsed) ?? 0), { x, floor, wide } = layout
  const motion = awakeningMotion(elapsed, scene, reduced), { grow, life, bloom } = motion
  const fit = art?.dragon.naturalWidth ? Math.min(layout.width / art.dragon.naturalWidth, layout.height / art.dragon.naturalHeight) : 0
  const treeH = art ? art.dragon.naturalHeight * fit : layout.height
  const treeW = art ? art.dragon.naturalWidth * fit : layout.width
  const heartY = floor - treeH * .55
  gradientFrames.set(ctx, [new Map(), gradientFrames.get(ctx)?.[0] ?? new Map()])

  ctx.save()
  if (awakening) {
    const weather = awakeningAtmosphere(elapsed, reduced)
    const shake = weather.wind * .7 + weather.impact * 4.5
    const zoom = 1 + weather.impact * .035
    ctx.translate(w / 2 + Math.sin(t * 37) * shake, h * .4 + Math.cos(t * 43) * shake * .65)
    ctx.rotate(Math.sin(t * 2.3) * weather.wind * .002)
    ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h * .4)
    drawAwakeningAtmosphere(ctx, w, h, elapsed, reduced, false)
  }

  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  glow(ctx, x, heartY, u * .62, LILAC, .16 * grow)
  glow(ctx, x, floor - treeH * .25, u * (.22 + bloom * .5), GOLD, .13 * grow + bloom * .23)
  // Soft, tapered rays sit behind the silhouette and dissolve before their tips.
  if (grow > 0) {
    ctx.save(); ctx.translate(x, heartY)
    for (let i = 0; i < 14; i++) {
      const reach = u * (.48 + i % 3 * .11), width = .015 + i % 4 * .009
      ctx.save(); ctx.rotate(i / 14 * TAU + life * .045)
      const gradient = reuseGradient(ctx, `ray,${reach},${grow},${bloom}`, () => {
        const g = ctx.createLinearGradient(0, 0, reach, 0)
        g.addColorStop(0, `rgba(${GOLD},0)`)
        g.addColorStop(.12, `rgba(${GOLD},${grow * (.025 + bloom * .16)})`)
        g.addColorStop(.45, `rgba(${LILAC},${grow * (.045 + bloom * .1)})`)
        g.addColorStop(1, `rgba(${LILAC},0)`)
        return g
      })
      ctx.fillStyle = gradient; ctx.beginPath(); ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(reach * .45, -reach * width, reach, -reach * width * .45)
      ctx.lineTo(reach, reach * width * .45); ctx.quadraticCurveTo(reach * .45, reach * width, 0, 0); ctx.fill(); ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()

  // The expanding root system and one landing wave give the emergence weight.
  ctx.save(); ctx.lineCap = 'round'
  const rootGrowth = reduced || !awakening ? 1 : smooth(2.45, 5.5, t)
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * TAU, reach = u * (.28 + (i % 3) * .075) * rootGrowth
    const endX = x + Math.cos(angle) * reach, endY = floor + Math.sin(angle) * reach * .2
    ctx.beginPath(); ctx.moveTo(x, floor)
    ctx.bezierCurveTo(x + Math.cos(angle) * reach * .3, floor - u * .025, endX - Math.cos(angle) * reach * .15, endY + Math.sin(i) * u * .025, endX, endY)
    const gradient = reuseGradient(ctx, `root,${x},${floor},${endX},${endY},${rootGrowth}`, () => {
      const g = ctx.createLinearGradient(x, floor, endX + .01, endY)
      g.addColorStop(0, `rgba(${GOLD},${rootGrowth * .7})`); g.addColorStop(.6, `rgba(${LILAC},${rootGrowth * .4})`); g.addColorStop(1, `rgba(${LILAC},0)`)
      return g
    })
    ctx.strokeStyle = gradient; ctx.lineWidth = 1.6; ctx.stroke()
  }
  glow(ctx, x, floor, u * .27, GOLD, rootGrowth * .2)
  if (awakening && !reduced) {
    for (let i = 0; i < 2; i++) {
      const p = clamp01((t - 3.05 - i * .35) / 2.7)
      if (p <= 0 || p >= 1) continue
      ctx.strokeStyle = `rgba(${i ? LILAC : GOLD},${Math.sin(p * Math.PI) * (1 - p) * .65})`
      ctx.lineWidth = 2 * (1 - p) + .5; ctx.beginPath(); ctx.ellipse(x, floor, u * (.06 + p * .63), u * (.02 + p * .12), 0, 0, TAU); ctx.stroke()
    }
  }
  ctx.restore()

  // Helices wrap behind and in front, so the dragon occupies the light's volume.
  const spiralPower = awakening && !reduced ? smooth(1.9, 3, t) * (1 - smooth(6.8, 8.8, t)) : 0
  const helix = (front: boolean) => {
    if (!spiralPower) return
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = front ? 2 : 1.4
    // Constant colours with globalAlpha: no colour string is built per segment.
    const reach = treeW * (.4 + grow * .6), rise = treeH * (grow * .8 + .2), strength = ctx.globalAlpha * spiralPower * (front ? .68 : .3)
    for (let strand = 0; strand < 3; strand++) {
      ctx.strokeStyle = STRAND[strand]
      for (let j = 0; j < 80; j++) {
        const p = j / 80, q = (j + 1) / 80
        const a = p * Math.PI * 4.1 - life * 3.5 + strand * TAU / 3
        if ((Math.sin(a) > 0) !== front) continue
        const b = q * Math.PI * 4.1 - life * 3.5 + strand * TAU / 3
        const ra = reach * (.1 + Math.sin(p * Math.PI) * .44), rb = reach * (.1 + Math.sin(q * Math.PI) * .44)
        ctx.globalAlpha = Math.sin(p * Math.PI) * strength
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * ra, floor - p * rise); ctx.lineTo(x + Math.cos(b) * rb, floor - q * rise); ctx.stroke()
      }
    }
    ctx.restore()
  }
  helix(false)

  if (art?.dragon.naturalWidth && motion.opacity > 0) {
    ctx.save(); ctx.translate(x, floor); ctx.scale(motion.scaleX, motion.scaleY)
    // Continuous sheared strips animate the neck and canopy independently of the
    // anchored roots. A soft alpha reveal avoids the old horizontal cut edge.
    // The bend is smooth enough for 40 strips (24 in lite); the reveal's alpha steps keep 80.
    const revealing = awakening && !reduced && grow * 1.15 < 1.14
    const slices = reduced ? 1 : revealing ? 80 : isLite() ? 24 : 40
    const sourceH = art.dragon.naturalHeight / slices, bandH = treeH / slices
    for (let i = 0; i < slices; i++) {
      const depth = i / slices, next = (i + 1) / slices
      const start = dragonSliceOffset(depth, treeH, motion), end = dragonSliceOffset(next, treeH, motion)
      const reveal = reduced || !awakening ? 1 : smooth(1 - depth - .2, 1 - depth + .14, grow * 1.15)
      ctx.save(); ctx.globalAlpha = motion.opacity * reveal
      ctx.translate(start, -treeH + i * bandH); ctx.transform(1, 0, (end - start) / bandH, 1, 0, 0)
      // Extend the source AND destination by the same amount. Stretching only
      // the destination repeats a row at every seam, visible in the close-up.
      const sourceTop = Math.max(0, i * sourceH - 1)
      const sourceBottom = Math.min(art.dragon.naturalHeight, (i + 1) * sourceH + 1)
      ctx.drawImage(art.dragon, 0, sourceTop, art.dragon.naturalWidth, sourceBottom - sourceTop,
        -treeW / 2, (sourceTop - i * sourceH) * fit, treeW, (sourceBottom - sourceTop) * fit)
      ctx.restore()
    }
    ctx.restore()
  }

  if (awakening && !reduced && art) {
    // Ryu drifts to the SAME root position before the tree unfurls around him.
    const travel = smooth(.5, 2.65, t), vanish = 1 - smooth(2.5, 3.15, t)
    const startX = w * (wide ? .57 : .735), startY = h * (wide ? .415 : .445)
    const ryuX = startX + (x - startX) * travel, ryuY = startY + (floor - treeH * .19 - startY) * travel - Math.sin(travel * Math.PI) * h * .11
    if (t < 3.2) {
      const bookWidth = wide ? Math.min(420, Math.max(180, w * .3)) : w * .57
      const bookX = w * (wide ? .12 : .08) + bookWidth / 2, bookY = h * .17 + bookWidth * .375
      sprite(ctx, art.book, bookX, bookY - travel * h * .07, bookWidth * (1 - travel * .12), bookWidth * .75, 1 - smooth(1.25, 2.4, t), -.105 + travel * .17)
      for (let i = 0; i < 36; i++) {
        const p = clamp01((t - .25 - i * .032) / 1.4), a = i * 2.4
        if (p <= 0 || p >= 1) continue
        const px = bookX + (ryuX - bookX) * p + Math.sin(p * Math.PI) * Math.cos(a) * u * .13
        const py = bookY + (ryuY - bookY) * p - Math.sin(p * Math.PI) * u * (.1 + i % 4 * .025)
        glow(ctx, px, py, 6 + i % 3 * 2, i % 3 ? GOLD : LILAC, Math.sin(p * Math.PI) * .65)
      }
      glow(ctx, ryuX, ryuY, u * (.13 + travel * .11), GOLD, motion.gather * .45)
      sprite(ctx, art.ryu, ryuX, ryuY, w * (wide ? .22 : .29) * (1 - travel * .35), h * (wide ? .35 : .25) * (1 - travel * .35), vanish, Math.sin(travel * Math.PI) * -.15)
      glow(ctx, ryuX, ryuY, u * .16, GOLD, smooth(2.1, 2.7, t) * vanish * .8)
    }
    // A cocoon expands from Ryu's body, then dissolves into the blooming canopy.
    const cocoon = smooth(2, 2.85, t) * (1 - smooth(3, 4.4, t))
    ctx.save(); ctx.translate(x, floor - treeH * (.15 + grow * .4)); ctx.scale(.7, 1.35)
    glow(ctx, 0, 0, u * (.12 + grow * .19), GOLD, cocoon * .85); ctx.restore()
  }

  helix(true)
  if (awakening && !reduced) {
    // Petals burst out of the canopy, then slow into falling wisteria flowers.
    const burst = smooth(5.7, 8.8, t)
    for (let i = 0, petals = perfCount(64); i < petals; i++) {
      const age = t - 5.7 - (i % 8) * .07
      if (age <= 0) continue
      const a = i * 2.39996, speed = u * (.035 + (i % 7) * .008)
      const radius = speed * (1 - Math.exp(-age * 1.4)) * 2.5
      const px = x + Math.cos(a) * (treeW * .2 + radius), py = floor - treeH * (.35 + (i % 9) * .065) + Math.sin(a) * radius * .55 + age * age * 7
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + age * 1.6)
      ctx.globalAlpha = smooth(0, .3, age) * (1 - smooth(2.8, 5, age)) * .8
      ctx.fillStyle = i % 4 ? '#d8adf2' : '#ffe7b3'; ctx.beginPath(); ctx.ellipse(0, 0, 1.5 + i % 3, 4 + i % 3, 0, 0, TAU); ctx.fill(); ctx.restore()
    }
    glow(ctx, x + treeW * .24, floor - treeH * .79, u * .065, GOLD, bloom * .65)
    if (burst > 0 && burst < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'screen'
      glow(ctx, x, heartY, u * (.3 + burst * .8), LILAC, Math.sin(burst * Math.PI) * .14); ctx.restore()
    }
  }
  if (awakening) drawAwakeningAtmosphere(ctx, w, h, elapsed, reduced, true)
  ctx.restore()
}
