export interface StarLiveResult { successes: number; perfects: number; total: number; damage: number; defeated: boolean }
export type RingJudgement = 'perfect' | 'good' | 'miss'
export const STAR_LIVE = { name: '外部部門', title: 'ハウリング・ウェーブ', move: '音波の輪', color: '#bfb0ff' } as const
export const STAR_BEAT_MS = 60_000 / 140
export const RING_PERFECT_MS = 85
export const RING_GOOD_MS = 180
export const RING_APPROACH_MS = 1050

// Every battle must play both ring attacks, even when a special attack crosses a checkpoint.
export function starLiveHit(hp: number, maxHp: number, damage: number, roundsStarted: number) {
  const threshold = roundsStarted < 2 ? Math.round(maxHp * (roundsStarted === 0 ? .7 : .35)) : 0
  const nextHp = Math.max(threshold, hp - Math.max(0, damage))
  return { hp: Math.min(hp, nextHp), round: damage > 0 && nextHp <= threshold && roundsStarted < 2 ? roundsStarted + 1 : null }
}
export function judgeRing(offsetMs: number): RingJudgement {
  const distance = Math.abs(offsetMs)
  return distance <= RING_PERFECT_MS ? 'perfect' : distance <= RING_GOOD_MS ? 'good' : 'miss'
}
export function ringPattern(round: number, beatMs = STAR_BEAT_MS, leadMs = 0): number[] {
  return Array.from({ length: round === 1 ? 4 : 6 }, (_, i) => leadMs + beatMs * (4 + i * (round === 1 ? 4 : 3)))
}
export function ringRadius(remainingMs: number): number {
  return 62 + Math.max(-RING_GOOD_MS, Math.min(RING_APPROACH_MS, remainingMs)) / RING_APPROACH_MS * 78
}
// Misses rotate through living allies. A downed ally can never absorb an attack.
export function starPartyHit<T extends { hp: number }>(party: readonly T[], cursor: number, damage: number) {
  const start = ((cursor % party.length) + party.length) % party.length
  const offset = Array.from({ length: party.length }, (_, i) => i).find(i => party[(start + i) % party.length].hp > 0)
  if (offset === undefined) return { party: [...party], damage: 0, target: -1, next: cursor, defeated: true }
  const target = (start + offset) % party.length
  const taken = Math.min(party[target].hp, Math.max(0, damage))
  const next = party.map((ally, i) => i === target ? { ...ally, hp: ally.hp - taken } : ally)
  return { party: next, damage: taken, target, next: (target + 1) % party.length, defeated: next.every(ally => ally.hp <= 0) }
}
