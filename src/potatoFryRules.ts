export type FryGrade = 'perfect' | 'good' | 'early' | 'late'
export const FRY_ROUNDS = 3
export const FRY_PERFECT_BONUS = 6
export const MORI_MAX_HP = 250
export const POTATO_CHECKPOINTS = [0.75, 0.4] as const
export type PotatoChallenge = 'frying' | 'seasoning'
export const FRY_DURATIONS = [3400, 3100, 2800] as const
export interface FryZone { start: number; end: number; perfectStart: number; perfectEnd: number }
export const GOLDEN_ZONE: FryZone = { start: 60, end: 84, perfectStart: 68, perfectEnd: 77 }

// Shuffle once per rush: equally wide targets, with a noticeable move every round.
export function createFryZones(random: () => number = Math.random): FryZone[] {
  const starts = [22, 38, 54, 68]
  for (let i = starts.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[starts[i], starts[j]] = [starts[j], starts[i]]
  }
  return starts.slice(0, FRY_ROUNDS).map(start => ({ start, end: start + 24, perfectStart: start + 8, perfectEnd: start + 17 }))
}

export const FRY_GRADES = {
  perfect: { label: 'サクッ！大成功', english: 'PERFECT!', damage: 14, message: 'わあ、きつね色！食べる人の笑顔が浮かぶね。' },
  good: { label: 'おいしく揚がった！', english: 'GOOD!', damage: 10, message: 'いい香り！おいしく揚がったね。' },
  early: { label: 'ちょっぴり早かった', english: 'NICE TRY!', damage: 4, message: '大丈夫、仕上げは僕に任せて。次は金色の帯を狙ってみよう！' },
  late: { label: 'ちょっぴり揚げすぎ', english: 'NICE TRY!', damage: 4, message: '気にしないで。一緒に練習しよう！次は少し早めにね。' },
} as const

export function judgeFry(progress: number, zone: FryZone = GOLDEN_ZONE): FryGrade {
  if (progress >= zone.perfectStart && progress <= zone.perfectEnd) return 'perfect'
  if (progress >= zone.start && progress <= zone.end) return 'good'
  return progress < zone.start ? 'early' : 'late'
}

export function fryTotal(grades: readonly FryGrade[]) {
  const base = grades.reduce((total, grade) => total + FRY_GRADES[grade].damage, 0)
  const bonus = grades.length === FRY_ROUNDS && grades.every(grade => grade === 'perfect') ? FRY_PERFECT_BONUS : 0
  return { base, bonus, damage: base + bonus }
}

// Each kitchen checkpoint stops a crossing hit at its threshold. This reserves
// ordinary battle between both challenges, even when a special crosses it.
export function resolveBattleHit(roomId: string, hp: number, maxHp: number, damage: number, challengesStarted: number) {
  const remaining = Math.max(0, hp - damage)
  const checkpoint = POTATO_CHECKPOINTS[challengesStarted]
  const threshold = Math.round(maxHp * checkpoint)
  const intermission: PotatoChallenge | null = roomId === 'A10' && hp > 0 && checkpoint !== undefined && remaining <= threshold
    ? challengesStarted === 0 ? 'frying' : 'seasoning' : null
  return { hp: intermission ? Math.min(hp, threshold) : remaining, intermission }
}
