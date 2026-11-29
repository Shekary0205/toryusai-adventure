import { judgeRing, STAR_BEAT_MS, RING_GOOD_MS } from './starLiveRules.ts'

export const RING_FORM_MS = 1100
export const RING_RESTORE_MS = 850
export const ORDER_READ_MS = 1800
export const ORDER_RESULT_MS = 1700
export const ORDER_SUMMARY_MS = 1100
export const RING_ROUNDS = [
  { duration: 2200, damage: 8 },
  { duration: 1900, damage: 10 },
  { duration: 2500, damage: 12 },
] as const

export type DodgeVerdict = 'perfect' | 'dodge' | 'wrong' | 'early' | 'late' | 'timeout'
export interface DodgeResult { verdict: DodgeVerdict; damage: number; charge: number }
export interface OrderQuestion { text: string; choices: string[]; answer: string; note?: string }

export function ringAnswerTime(duration: number, beat: number): number {
  const futureBeat = beat + duration / STAR_BEAT_MS
  return duration + (Math.ceil(futureBeat) - futureBeat) * STAR_BEAT_MS
}

export function judgeRingAnswer(correct: boolean, offsetMs: number | null, damage: number): DodgeResult {
  if (offsetMs === null || !Number.isFinite(offsetMs) || offsetMs > RING_GOOD_MS) return { verdict: 'timeout', damage, charge: 0 }
  if (!correct) return { verdict: 'wrong', damage, charge: 0 }
  const timing = judgeRing(offsetMs)
  if (timing === 'perfect') return { verdict: 'perfect', damage: 0, charge: 5 }
  if (timing === 'good') return { verdict: 'dodge', damage: 0, charge: 3 }
  return { verdict: offsetMs < 0 ? 'early' : 'late', damage, charge: 0 }
}

export const smoothMorph = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// Bend one continuous strip into a closed loop, keeping its vertical centre fixed.
export function timingLoopPoint(position: number, morph: number, width: number, height: number, radius: number) {
  const m = Math.max(0, Math.min(1, morph))
  const length = Math.max(0, width - 36) * (1 - m) + Math.PI * 2 * radius * m
  if (m < .00001) return { x: width / 2 + (position - .5) * length, y: height / 2 }
  const angle = Math.PI * 2 * m
  const arcRadius = length / angle
  const phi = (position - .5) * angle
  return {
    x: width / 2 + Math.sin(phi) * arcRadius,
    y: height / 2 + (Math.cos(phi) - (1 + Math.cos(angle / 2)) / 2) * arcRadius,
  }
}

export function timingLoopPath(morph: number, width: number, height: number, radius: number, start = 0, end = 1) {
  return Array.from({ length: 65 }, (_, i) => {
    const point = timingLoopPoint(start + (end - start) * i / 64, morph, width, height, radius)
    return `${i ? 'L' : 'M'}${point.x.toFixed(3)},${point.y.toFixed(3)}`
  }).join(' ')
}
