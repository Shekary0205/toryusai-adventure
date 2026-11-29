export const TAKO_NAME = '学友会のタコ'
export const TAKO_MAX_HP = 240
export const TAKO_SUMMON_HP = 200
export const TAKO_BIND_HP = TAKO_MAX_HP / 2
export const SUMMON_HITS = 3
export const SUMMON_MAX_HP = 90
export const SUMMON_HIT_DAMAGE = SUMMON_MAX_HP / SUMMON_HITS
export const ONI_INTERLUDE_HITS = 2
export const SUMMON_ORDER = ['dog', 'bird', 'tako'] as const
export type SummonKind = typeof SUMMON_ORDER[number]
export type TakoPreviewStart = boolean | SummonKind | 'bind' | 'defeat' | 'before-tako' | 'oni-defeat'
export const SUMMON_NAMES: Record<SummonKind, string> = { dog: '学友会の犬', bird: '学友会の鳥', tako: TAKO_NAME }

export interface PastTakoEncounter {
  phase: 'oni' | 'summon' | SummonKind | 'bind' | 'recall' | 'defeat' | 'return' | 'victory'
  round: 0 | 1 | 2 | 3
  oniHp: number
  oniHitsSinceReturn: number
  dogHits: number
  birdHits: number
  takoHp: number
  bindUsed: boolean
}

// 回答ごとに攻撃。正解でも油断できないが、拍に合わせれば被害を抑えられる。
// 半分のHPをまたぐ一撃にも反撃し、撃破・帰還後には攻撃しない。
export function pastTakoAttack(state: PastTakoEncounter, correct: boolean, quality: 'perfect' | 'good' | 'hit') {
  if (!['tako', 'bind'].includes(state.phase) || state.takoHp <= 0) return null
  const enraged = state.bindUsed
  const damage = !correct ? (enraged ? 22 : 18)
    : quality === 'perfect' ? (enraged ? 6 : 4)
      : quality === 'good' ? (enraged ? 10 : 7) : (enraged ? 14 : 10)
  return { damage, guarded: correct && quality !== 'hit', enraged }
}

export function createPastTakoEncounter(oniHp = 300, preview?: Exclude<TakoPreviewStart, boolean>): PastTakoEncounter {
  // 全召喚を撃破し、最後の鬼への攻撃を一度済ませた状態。
  if (preview === 'oni-defeat') return { phase: 'oni', round: 3, oniHp: 1, oniHitsSinceReturn: ONI_INTERLUDE_HITS - 1,
    dogHits: SUMMON_HITS, birdHits: SUMMON_HITS, takoHp: 0, bindUsed: true }
  // 犬・鳥を撃破済み。鬼へあと一撃で、タコの召喚演出へ進む。
  if (preview === 'before-tako') return { phase: 'oni', round: 2, oniHp: 50, oniHitsSinceReturn: 1,
    dogHits: SUMMON_HITS, birdHits: SUMMON_HITS, takoHp: TAKO_MAX_HP, bindUsed: false }
  const kind = preview === 'bind' || preview === 'defeat' ? 'tako' : preview
  return { phase: kind ?? 'oni', round: kind ? (SUMMON_ORDER.indexOf(kind) + 1) as 1 | 2 | 3 : 0,
    oniHp: kind ? Math.min(oniHp, kind === 'tako' ? 50 : TAKO_SUMMON_HP) : oniHp, oniHitsSinceReturn: 0,
    dogHits: 0, birdHits: 0, takoHp: preview === 'defeat' ? 1 : preview === 'bind' ? TAKO_BIND_HP + 1 : TAKO_MAX_HP, bindUsed: preview === 'defeat' }
}

// 犬・鳥はHP90、攻撃1回につき30ダメージ。誤答や回復ではヒット数を進めない。
export function hitPastTakoEncounter(state: PastTakoEncounter, damage: number) {
  const amount = Number.isFinite(damage) ? Math.max(0, Math.round(damage)) : 0
  if (state.phase === 'dog' || state.phase === 'bird') {
    const key = state.phase === 'dog' ? 'dogHits' : 'birdHits'
    const hits = Math.min(SUMMON_HITS, state[key] + (amount > 0 ? 1 : 0))
    const next: PastTakoEncounter = { ...state, [key]: hits, phase: hits === SUMMON_HITS ? 'recall' : state.phase }
    return { state: next, hp: SUMMON_MAX_HP - hits * SUMMON_HIT_DAMAGE, applied: (hits - state[key]) * SUMMON_HIT_DAMAGE, victory: false }
  }
  if (state.phase === 'oni') {
    const hits = (state.oniHitsSinceReturn ?? 0) + (amount > 0 ? 1 : 0)
    const floor = state.round === 0 ? TAKO_SUMMON_HP : state.round === 1 ? 100 : state.round === 2 ? 50 : 1
    const victory = state.round === 3 && amount > 0 && hits >= ONI_INTERLUDE_HITS
    const hp = victory ? 0 : Math.max(Math.min(floor, state.oniHp), state.oniHp - amount)
    const summon = state.round < 3 && amount > 0 && (state.round === 0 ? hp <= TAKO_SUMMON_HP : hits >= ONI_INTERLUDE_HITS)
    return { state: { ...state, oniHp: hp, oniHitsSinceReturn: hits, phase: victory ? 'victory' : summon ? 'summon' : 'oni',
      round: summon ? state.round + 1 : state.round } as PastTakoEncounter, hp, applied: state.oniHp - hp, victory }
  }
  if (state.phase === 'tako') {
    const hp = Math.max(state.bindUsed ? 0 : TAKO_BIND_HP, state.takoHp - amount)
    const bind = !state.bindUsed && hp === TAKO_BIND_HP
    return { state: { ...state, takoHp: hp, bindUsed: state.bindUsed || bind, phase: bind ? 'bind' : hp === 0 ? 'defeat' : 'tako' } as PastTakoEncounter,
      hp, applied: state.takoHp - hp, victory: false }
  }
  return { state, hp: state.phase === 'bind' ? state.takoHp : state.phase === 'summon' ? state.oniHp : 0, applied: 0, victory: state.phase === 'victory' }
}

export function continuePastTakoEncounter(state: PastTakoEncounter): PastTakoEncounter {
  if (state.phase === 'summon' && state.round > 0) return { ...state, phase: SUMMON_ORDER[state.round - 1] }
  if (state.phase === 'recall') return { ...state, phase: 'oni', oniHitsSinceReturn: 0 }
  if (state.phase === 'bind') return { ...state, phase: 'tako' }
  if (state.phase === 'defeat') return { ...state, phase: 'return' }
  if (state.phase === 'return') return { ...state, phase: 'oni', oniHitsSinceReturn: 0 }
  return state
}

// 敗北した区間の先頭へ戻す。倒した召喚相手との再戦は省略する。
export function retryPastTakoEncounter(state: PastTakoEncounter): PastTakoEncounter {
  if (state.round === 0) return createPastTakoEncounter()
  const defeatedSummon = ['oni', 'recall', 'defeat', 'return', 'victory'].includes(state.phase)
  const round = state.round + (defeatedSummon ? 1 : 0)
  if (round > 3) return { ...createPastTakoEncounter(), phase: 'oni', round: 3,
    oniHp: 50, dogHits: SUMMON_HITS, birdHits: SUMMON_HITS, takoHp: 0, bindUsed: true }
  const kind = SUMMON_ORDER[round - 1]
  return { ...createPastTakoEncounter(round === 1 ? 200 : round === 2 ? 100 : 50, kind),
    dogHits: round > 1 ? SUMMON_HITS : 0, birdHits: round > 2 ? SUMMON_HITS : 0 }
}
