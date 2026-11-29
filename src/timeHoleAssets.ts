import dragonUrl from './assets/gyoretsu-dragon-flight.png'
import riderUrl from './assets/ryuryu-hd.png'
import sukettoUrl from './assets/suketto-dragon-riding.png'
import ellieUrl from './assets/ellie-dragon-hanging.png'
import realmUrl from './assets/time-hole-campus-realm-subtle.png'
import bossUrl from './assets/time-hole-sentinel.png'
import utsuroUrl from './assets/utsuro-standing.png'
import { dragonGlowLayout, generateDragonFlightFrames, generateDragonGlowFrames, type TimeHoleArt } from './timeHoleRenderer'
import { generateSentinelFrames, sentinelFrameWidth } from './timeHoleBossRenderer'
import { getSubspaceFallArt, prepareSubspaceFallArt, releaseSubspaceFallArt } from './subspaceFallRenderer'

let cached: TimeHoleArt | null = null
let pending: Promise<TimeHoleArt> | null = null
// Bumped on release, so a preparation finishing afterwards is discarded instead of cached.
let generation = 0
export const getTimeHoleArt = () => cached

const released = () => new Error('Time hole art was released')
const discard = (canvases: HTMLCanvasElement[]) => { for (const canvas of canvases) canvas.width = canvas.height = 0 }

// Yield between poses so first-time preparation never builds the entire flipbook
// in one task. Re-entering the shooter reuses decoded images and generated poses.
const yieldToBrowser = () => new Promise<void>(resolve => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 100 })
  else setTimeout(resolve, 0)
})
async function collectFrames(generator: Generator<HTMLCanvasElement>, request: number) {
  const frames: HTMLCanvasElement[] = []
  for (;;) {
    await yieldToBrowser()
    if (request !== generation) { discard(frames); throw released() }
    const next = generator.next()
    if (next.done) return frames
    frames.push(next.value)
  }
}
export function prepareTimeHoleArt(): Promise<TimeHoleArt> {
  // The subspace flipbook is normally cached alongside; rebuild it if it alone was released.
  if (cached) { const art = cached; return getSubspaceFallArt() ? Promise.resolve(art) : prepareSubspaceFallArt().then(() => art) }
  if (pending) return pending
  const request = generation
  const load = async (src: string) => {
    const image = new Image()
    image.decoding = 'async'; image.src = src
    await image.decode()
    return image
  }
  const current: Promise<TimeHoleArt> = (async () => {
    const [[dragon, rider, suketto, ellie, realm, boss, utsuro]] = await Promise.all([
      Promise.all([dragonUrl, riderUrl, sukettoUrl, ellieUrl, realmUrl, bossUrl, utsuroUrl].map(load)),
      prepareSubspaceFallArt(),
    ])
    const frames = await collectFrames(generateDragonFlightFrames(dragon), request)
    // The glow spread and the sentinel's resolution follow the viewport at preparation time.
    const glow = dragonGlowLayout(window.innerWidth, window.innerHeight)
    const glows = await collectFrames(generateDragonGlowFrames(frames, glow), request).catch(error => { discard(frames); throw error })
    const bossFrames = await collectFrames(generateSentinelFrames(boss, sentinelFrameWidth()), request).catch(error => { discard([...frames, ...glows]); throw error })
    if (request !== generation) { discard([...frames, ...glows, ...bossFrames]); throw released() }
    cached = { frames, glows, glow, bossFrames, rider, suketto, ellie, realm, utsuro }
    return cached
  })().catch(error => { if (pending === current) pending = null; throw error })
  pending = current
  return current
}

/** Frees every generated pose and image (including the subspace flipbook). Only call while no TimeHoleGame is
 * mounted; a later prepareTimeHoleArt builds everything again. */
export function releaseTimeHoleArt() {
  generation++
  if (cached) discard([...cached.frames, ...cached.glows, ...cached.bossFrames])
  cached = null; pending = null
  releaseSubspaceFallArt()
}
