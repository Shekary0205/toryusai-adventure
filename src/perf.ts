// Rendering budget for phones that run slowly, such as iPhones in Low Power Mode (rAF capped at 30fps).
// 'lite' only trims what the eye barely notices: canvas resolution and the number of ambient particles.
// The page reflects the mode as <html data-perf="full|lite">; '?lite=1' / '?lite=0' force it for testing.
export type PerfMode = 'full' | 'lite'

const LITE_DPR = 1.25
let mode: PerfMode = 'full'
let forced = false
const listeners = new Set<() => void>()

function apply(next: PerfMode) {
  if (next === mode && document.documentElement.dataset.perf === next) return
  mode = next
  document.documentElement.dataset.perf = next
  listeners.forEach(listener => listener())
}

export const perfMode = () => mode
export const isLite = () => mode === 'lite'
export function subscribePerf(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } }

/** Device pixel ratio for a canvas, never above `cap`, and at most 1.25 in lite mode. */
export function perfDpr(cap: number) {
  const dpr = window.devicePixelRatio || 1
  return Math.min(dpr, cap, mode === 'lite' ? LITE_DPR : cap)
}

/** Count of ambient pieces (particles, sparks, motes): `count` normally, `count * liteFactor` in lite mode. */
export function perfCount(count: number, liteFactor = .6) {
  return mode === 'lite' ? Math.max(1, Math.round(count * liteFactor)) : count
}

// Median frame interval over ~2s of idle frames; 30fps-capped phones sit near 33ms, 60/120Hz near 17/8ms.
function measure() {
  if (forced || document.hidden) return
  const gaps: number[] = []
  let last = 0, skip = 30
  const tick = (now: number) => {
    if (document.hidden) return
    if (skip > 0) { skip--; last = now; requestAnimationFrame(tick); return }
    const gap = now - last; last = now
    if (gap < 250) gaps.push(gap)
    if (gaps.length < 90) { requestAnimationFrame(tick); return }
    gaps.sort((a, b) => a - b)
    // Only ever step down automatically: a phone that leaves Low Power Mode keeps the lighter budget until reload.
    if (gaps[gaps.length >> 1] >= 24) apply('lite')
  }
  requestAnimationFrame(tick)
}

export function initPerf() {
  let query: string | null = null
  try { query = new URLSearchParams(window.location.search).get('lite') } catch { /* Keep the default. */ }
  if (query === '1' || query === '0') { forced = true; apply(query === '1' ? 'lite' : 'full'); return }
  apply('full')
  if (document.readyState === 'complete') setTimeout(measure, 1500)
  else window.addEventListener('load', () => setTimeout(measure, 1500), { once: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'full') setTimeout(measure, 800) })
}
