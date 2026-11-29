import atlasUrl from './assets/subspace-party-fall-keyframes-v1.png'
import { FALL_CAST, FALL_CONTACT, FALL_CUT, clamp01, fallActor, fallCamera, type FallCharacter } from './subspaceFallMotion'
import { perfCount } from './perf'

export type SubspaceFallArt = Record<FallCharacter, HTMLCanvasElement[]>
let cached: SubspaceFallArt | null = null
let pending: Promise<SubspaceFallArt> | null = null
// Bumped on release, so a preparation finishing afterwards is discarded instead of cached.
let generation = 0
export const getSubspaceFallArt = () => cached
const nextTask = () => new Promise<void>(resolve => setTimeout(resolve, 0))
const discard = (art: SubspaceFallArt) => { for (const canvas of Object.values(art).flat()) canvas.width = canvas.height = 0 }

// The painted atlas has uneven gutters. These bounds enclose complete silhouettes.
const frames: Record<FallCharacter, number[][]> = {
  ryu: [[10, 59, 307, 371], [336, 94, 315, 321], [665, 104, 247, 360], [900, 245, 340, 205]],
  suketto: [[26, 474, 290, 361], [328, 498, 330, 311], [656, 516, 267, 297], [890, 645, 358, 196]],
  ellie: [[18, 868, 330, 336], [331, 877, 325, 274], [661, 918, 250, 295], [903, 1032, 341, 179]],
}

/** Extract a single connected drawing, dropping stray flecks/adjacent-cell pixels.
 * Retain its original RGBA and one pixel of antialiasing around the silhouette. */
function extractFrame(atlas: HTMLImageElement, rect: number[]) {
  const [x, y, w, h] = rect, canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(atlas, x, y, w, h, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h), data = pixels.data, length = w * h
  const seen = new Uint8Array(length), stack = new Int32Array(length)
  // Components fill reusable typed buffers (no per-pixel arrays); the larger one is kept by swapping buffers.
  let largest = new Int32Array(length), largestSize = 0, component = new Int32Array(length)
  const visit = (next: number, count: number) => {
    if (seen[next] || data[next * 4 + 3] < 128) return count
    seen[next] = 1; stack[count] = next; return count + 1
  }
  for (let seed = 0; seed < length; seed++) {
    if (seen[seed] || data[seed * 4 + 3] < 128) continue
    let count = 1, size = 0; stack[0] = seed; seen[seed] = 1
    while (count) {
      const p = stack[--count]; component[size++] = p
      const column = p % w
      if (p >= w) count = visit(p - w, count)
      if (p + w < length) count = visit(p + w, count)
      if (column) count = visit(p - 1, count)
      if (column < w - 1) count = visit(p + 1, count)
    }
    if (size > largestSize) { const kept = largest; largest = component; component = kept; largestSize = size }
  }
  const keep = new Uint8Array(length)
  for (let i = 0; i < largestSize; i++) {
    const p = largest[i], column = p % w
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const next = p + dy * w + dx
      if (column + dx >= 0 && column + dx < w && next >= 0 && next < length) keep[next] = 1
    }
  }
  for (let p = 0; p < length; p++) if (!keep[p]) data[p * 4 + 3] = 0
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

export function prepareSubspaceFallArt(): Promise<SubspaceFallArt> {
  if (cached) return Promise.resolve(cached)
  if (pending) return pending
  const request = generation
  const current: Promise<SubspaceFallArt> = (async () => {
    const art = {} as SubspaceFallArt
    const proceed = async () => {
      await nextTask()
      if (request !== generation) { discard(art); throw new Error('Subspace fall art was released') }
    }
    const atlas = new Image(); atlas.decoding = 'async'; atlas.src = atlasUrl; await proceed(); await atlas.decode()
    for (const character of FALL_CAST) {
      const poses: HTMLCanvasElement[] = art[character] = []
      for (const rect of frames[character]) {
        // Avoid blocking the launch screen while extracting the flipbook: one pose per task.
        await proceed()
        poses.push(extractFrame(atlas, rect))
      }
    }
    cached = art; return art
  })().catch(error => { if (pending === current) pending = null; throw error })
  pending = current
  return current
}

/** Frees the extracted flipbook. Call it only through releaseTimeHoleArt (alone it leaves the time hole's cache
 * out of step with this one); the next prepare rebuilds it. */
export function releaseSubspaceFallArt() {
  generation++
  if (cached) discard(cached)
  cached = null; pending = null
}

function drawActor(ctx: CanvasRenderingContext2D, art: SubspaceFallArt, actor: ReturnType<typeof fallActor>, alpha = 1, offsetY = 0) {
  const frame = art[actor.character][actor.pose], height = actor.width * frame.height / frame.width * actor.scaleY
  ctx.save(); ctx.globalAlpha *= actor.opacity * alpha
  ctx.translate(actor.x, actor.y + offsetY); ctx.rotate(actor.rotation)
  // The wide shot tracks the feet into contact, preventing a jump between poses.
  ctx.drawImage(frame, -actor.width / 2, actor.anchorBottom ? -height : -height * .5, actor.width, height)
  ctx.restore()
}

/** Vertical parallax, a wide-shot cut, and a single impact. No perpetual rotation. */
export default function drawSubspaceFall(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean, art: SubspaceFallArt | null) {
  if (time >= 29) return
  const unit = Math.min(w, h), camera = fallCamera(time, w, h, reduced), landing = time >= FALL_CUT
  const speed = reduced ? 0 : .22 + Math.min(time, FALL_CUT) * .23
  const rush = time < FALL_CUT ? 1 : 1 - clamp01((time - FALL_CUT) / 1.1)
  ctx.save(); ctx.translate(w * .5 + camera.x, h * .5 + camera.y); ctx.rotate(camera.tilt); ctx.translate(-w * .5, -h * .5)
  if (rush > 0) {
    // The broken aperture recedes overhead as the camera plunges down the shaft.
    const apertureY = h * (.03 - time * .035), apertureR = unit * (.45 / (1 + time * .7))
    const light = ctx.createRadialGradient(w * .5, apertureY, 0, w * .5, apertureY, unit * .95)
    light.addColorStop(0, '#b6a0ef55'); light.addColorStop(.3, '#6e559426'); light.addColorStop(1, '#19112600')
    ctx.fillStyle = light; ctx.globalAlpha = rush; ctx.fillRect(-30, -30, w + 60, h + 60)
    ctx.strokeStyle = '#d2c2ed'; ctx.lineWidth = 2
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = rush * (1 - i * .16) * .6; ctx.beginPath()
      ctx.ellipse(w * .5, apertureY, apertureR + i * 21, apertureR * .2 + i * 8, -.09, i, i + 4.8); ctx.stroke()
    }
    // Streaks of one depth and colour share alpha and width: each such group is a single stroke.
    const count = reduced ? 18 : perfCount(70)
    for (let band = 0; band < 18; band++) {
      const depth = .25 + (band >> 1) / 9, pale = band % 2 === 1
      ctx.globalAlpha = rush * depth * .26; ctx.strokeStyle = pale ? '#eadcfb' : '#9785c6'
      ctx.lineWidth = depth > .8 ? 2 : .8; ctx.beginPath()
      for (let i = band >> 1; i < count; i += 9) {
        if ((i % 4 === 0) !== pale) continue
        const x = (i * .618034 % 1) * w, p = (i * .127 + (reduced ? 0 : time * (.45 + depth) + time * time * .15)) % 1
        const y = h * (1.15 - p * 1.4), length = unit * (.04 + depth * speed * .22)
        ctx.moveTo(x, y); ctx.lineTo(x + (x - w / 2) * .022, y - length)
      }
      ctx.stroke()
    }
    for (let i = 0; i < count; i += 7) {
      const depth = .25 + i % 9 / 9, x = (i * .618034 % 1) * w
      const p = (i * .127 + (reduced ? 0 : time * (.45 + depth) + time * time * .15)) % 1, y = h * (1.15 - p * 1.4)
      ctx.globalAlpha = rush * depth * .26
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * .7 + (reduced ? 0 : time * .2)); ctx.fillStyle = '#c1aed7'
      ctx.beginPath(); ctx.moveTo(-5 * depth, 0); ctx.lineTo(8 * depth, -10 * depth); ctx.lineTo(3 * depth, 13 * depth); ctx.closePath(); ctx.fill(); ctx.restore()
    }
  }
  ctx.globalAlpha = 1
  if (landing) {
    const light = ctx.createRadialGradient(w * .5, h * .68, 0, w * .5, h * .68, unit * .66)
    light.addColorStop(0, '#62538220'); light.addColorStop(1, '#25203700')
    ctx.fillStyle = light; ctx.fillRect(0, h * .3, w, h * .65)
  }
  if (art) for (const character of FALL_CAST) {
    const actor = fallActor(character, time, w, h, reduced), age = actor.age
    if (landing) {
      const proximity = clamp01((time - FALL_CUT) / (FALL_CONTACT[character] - FALL_CUT))
      ctx.save(); ctx.translate(actor.x, actor.floor + 2); ctx.scale(1, .12)
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, actor.width * .7)
      shadow.addColorStop(0, `rgba(136,111,178,${proximity * .22 * actor.opacity})`); shadow.addColorStop(1, '#81729f00')
      ctx.fillStyle = shadow; ctx.fillRect(-actor.width, -actor.width, actor.width * 2, actor.width * 2); ctx.restore()
    }
    if (!reduced && age < -.08 && time > 1.1) {
      drawActor(ctx, art, actor, .055, -unit * .10)
      drawActor(ctx, art, actor, .11, -unit * .045)
    }
    ctx.save(); ctx.filter = `brightness(${time < 7 ? .88 : .64 + clamp01((time - 23) / 4) * .25}) saturate(.8)`
    drawActor(ctx, art, actor); ctx.restore()
    if (age >= 0 && age < 1.4) {
      const p = clamp01(age / 1.4), expand = 1 - Math.pow(1 - p, 3)
      ctx.save(); ctx.translate(actor.x, actor.floor); ctx.globalAlpha = (1 - p) * .55
      ctx.strokeStyle = '#c2abd7'; ctx.lineWidth = 1.2 * (1 - p) + .3
      ctx.beginPath(); ctx.ellipse(0, 0, actor.width * (.25 + expand * .9), actor.width * (.03 + expand * .12), 0, 0, Math.PI * 2); ctx.stroke()
      if (!reduced) for (let i = 0; i < 16; i++) {
        const direction = i % 2 ? 1 : -1, distance = expand * actor.width * (.3 + i % 5 * .12)
        const x = direction * distance, y = -Math.sin(p * Math.PI) * unit * (.014 + i % 4 * .01)
        ctx.globalAlpha = (1 - p) * (i % 3 ? .25 : .55); ctx.fillStyle = i % 3 ? '#837494' : '#ded2ed'
        ctx.beginPath(); ctx.ellipse(x, y, (2 + p * 9) * (i % 3 ? 1 : .35), 1 + p * 3, direction * .15, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
    }
  }
  ctx.restore()
  // A brief shutter at the camera cut, not a repeated white flash.
  if (!reduced && Math.abs(time - FALL_CUT) < .07) {
    ctx.fillStyle = '#030209'; ctx.fillRect(0, 0, w, h)
  }
}
