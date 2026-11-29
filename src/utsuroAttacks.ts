import { battleDamageTaken } from './ellieSpecialRules.ts'

export const UTSURO_ATTACKS = [
  { kind: 'wave', name: '忘却の波', subtitle: '記憶をさらう、紫紺の奔流。', glyph: '◉', color: '#b69aff', light: '#eee4ff', damage: 5, all: true, impactMs: 1450, durationMs: 2600 },
  { kind: 'rift', name: '虚空の斬撃', subtitle: '裂けた空間から、影の刃が走る。', glyph: '╱', color: '#ee88c2', light: '#ffe3f3', damage: 12, all: false, impactMs: 1450, durationMs: 2550 },
  { kind: 'meteor', name: '黒い流星', subtitle: '空を埋める、砕けた星の雨。', glyph: '✦', color: '#a39aff', light: '#e5eeff', damage: 6, all: true, impactMs: 1650, durationMs: 2800 },
  { kind: 'chains', name: '影の鎖', subtitle: '深淵から伸びる鎖が、絡みつく。', glyph: '◇', color: '#69d9ce', light: '#dafff4', damage: 10, all: false, impactMs: 1550, durationMs: 2700 },
  { kind: 'eclipse', name: '終焉の日蝕', subtitle: 'すべての光が、ひとつの闇に沈む。', glyph: '◑', color: '#f1bb73', light: '#fff0ce', damage: 7, all: true, impactMs: 1900, durationMs: 3100 },
] as const

export type UtsuroAttack = typeof UTSURO_ATTACKS[number]
export type UtsuroAttackKind = UtsuroAttack['kind']
export type UtsuroAttackEvent = { id: number; move: UtsuroAttack; target: number; guarded: boolean; turn: number }

// A shuffled bag guarantees that all five moves appear in five turns. Also avoid
// repeating the same move at the boundary between two bags.
export function createUtsuroAttackDeck(random: () => number = Math.random) {
  let bag: UtsuroAttack[] = [], previous: UtsuroAttackKind | undefined
  return { next(): UtsuroAttack {
    if (!bag.length) {
      bag = [...UTSURO_ATTACKS]
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
      if (bag[0].kind === previous) [bag[0], bag[1]] = [bag[1], bag[0]]
    }
    const move = bag.shift()!
    previous = move.kind
    return move
  } }
}

export function resolveUtsuroAttack<T extends { hp: number }>(party: readonly T[], event: UtsuroAttackEvent) {
  const living = party.flatMap((ally, i) => ally.hp > 0 ? [i] : [])
  const target = living.includes(event.target) ? event.target : living[0]
  const damage = Math.max(1, Math.round(event.move.damage * (event.guarded ? .45 : 1)))
  const amounts = party.map((ally, i) => ally.hp > 0 && (event.move.all || i === target) ? battleDamageTaken(ally, damage) : 0)
  return { party: party.map((ally, i) => ({ ...ally, hp: ally.hp - amounts[i] })), amounts, defeated: party.every((ally, i) => ally.hp - amounts[i] <= 0) }
}

// One visible-time clock drives both the drawing and the damage callbacks.
// Background tabs and pause screens cannot silently consume an enemy turn.
export function createUtsuroAttackClock(impactMs: number, durationMs: number) {
  let elapsed = 0, last: number | null = null, wasActive = false, hit = false, done = false
  return { step(now: number, active: boolean) {
    if (last !== null && active && wasActive) elapsed += Math.min(80, Math.max(0, now - last))
    last = now; wasActive = active
    const impact = !hit && elapsed >= impactMs
    const complete = !done && elapsed >= durationMs
    if (impact) hit = true
    if (complete) done = true
    return { elapsed, impact, complete }
  } }
}
