export const TAKO_DEFEAT_MS = 5600
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
export const easeOut = (n: number) => 1 - (1 - clamp01(n)) ** 3
export function takoDefeatPose(ms: number) {
  const time = Math.max(0, Number.isFinite(ms) ? ms : 0)
  const blink = (delay: number) => {
    const t = time - 2680 - delay
    if (t < 0 || t > 300) return 1
    return t < 110 ? 1 - .96 * easeOut(t / 110) : .04 + .96 * easeOut((t - 150) / 150)
  }
  return {
    body: 1 - easeOut((time - 360) / 800),
    burst: clamp01((time - 360) / 1400),
    rightEye: blink(0),
    faceDissolve: [0, 220].map(delay => clamp01((time - 3760 - delay) / 650)),
    cue: time < 2050 ? 'burst' : time < 3100 ? 'face' : time < 3760 ? 'blink' : 'mist',
    done: time >= TAKO_DEFEAT_MS,
  }
}
