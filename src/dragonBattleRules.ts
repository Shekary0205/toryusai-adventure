import { battleDamageTaken } from './ellieSpecialRules.ts'

// One turn is one answered question; specials do not advance this counter.
export const DRAGON_BREATH_TURN = 2
export const DRAGON_FIRE_TURN = 4
export const DRAGON_TAIL_TURN = 6
export const DRAGON_WIND_MS = { impact: 1400, finish: 3600 } as const
export const DRAGON_WIND_DAMAGE = 8
export const DRAGON_LIGHT_MS = { impact: 1800, finish: 3300 } as const
export const DRAGON_LIGHT_DAMAGE = 7
export const DRAGON_RUBBLE_MS = { impact: 1800, finish: 4000 } as const
export const DRAGON_RUBBLE_DAMAGE = 6
export const DRAGON_TAIL_MS = { impact: 1100, finish: 3300 } as const
export const DRAGON_FIRE_MS = { charge: 900, impact: 1750, release: 3100, finish: 4400 } as const
export const DRAGON_FIRE_DAMAGE = 10
export const DRAGON_BREATH_MS = { windup: 850, flight: 2200, impact: 1950, finish: 3900 } as const
export const DRAGON_TIMING = {
  normal: { perfect: 15, good: 28 },
  bound: { perfect: 8, good: 16 },
} as const

export interface DragonBattleState { turns: number; breathUsed: boolean; fireUsed: boolean; tailUsed: boolean; windUsed: boolean; rubbleUsed: boolean }
export function createDragonBattle(): DragonBattleState { return { turns: 0, breathUsed: false, fireUsed: false, tailUsed: false, windUsed: false, rubbleUsed: false } }

export function completeDragonTurn(state: DragonBattleState, enemyHp: number, partyAlive: boolean, random: () => number = Math.random) {
  if (enemyHp <= 0 || !partyAlive) return { state, breathe: false, burn: false, smash: false, gust: false, rubble: false, volley: false }
  const turns = state.turns + 1
  const breathe = !state.breathUsed && turns >= DRAGON_BREATH_TURN
  const burn = !state.fireUsed && turns >= DRAGON_FIRE_TURN
  const smash = !state.tailUsed && turns >= DRAGON_TAIL_TURN
  const repeat = turns >= 10 ? Math.min(2, Math.max(0, Math.floor(random() * 3))) : -1
  const gust = repeat === 0 || (turns < 10 && state.tailUsed && !state.windUsed)
  const rubble = repeat === 1 || (turns < 10 && state.windUsed && !state.rubbleUsed)
  const volley = turns === 9 || repeat === 2
  return { state: { turns, breathUsed: state.breathUsed || breathe, fireUsed: state.fireUsed || burn, tailUsed: state.tailUsed || smash, windUsed: state.windUsed || gust, rubbleUsed: state.rubbleUsed || rubble }, breathe, burn, smash, gust, rubble, volley }
}

export function applyDragonFire<T extends { hp: number }>(party: readonly T[]) {
  return applyDragonPartyDamage(party, DRAGON_FIRE_DAMAGE)
}

export function applyDragonWind<T extends { hp: number }>(party: readonly T[]) {
  return applyDragonPartyDamage(party, DRAGON_WIND_DAMAGE)
}

export function applyDragonRubble<T extends { hp: number }>(party: readonly T[]) {
  return applyDragonPartyDamage(party, DRAGON_RUBBLE_DAMAGE)
}

export function applyDragonLight<T extends { hp: number }>(party: readonly T[]) {
  return applyDragonPartyDamage(party, DRAGON_LIGHT_DAMAGE)
}

function applyDragonPartyDamage<T extends { hp: number }>(party: readonly T[], amount: number) {
  const damage = party.map(ally => battleDamageTaken(ally, amount))
  const allies = party.map((ally, i) => ({ ...ally, hp: Math.max(0, ally.hp - damage[i]) }))
  return { allies, damage, defeated: allies.every(ally => ally.hp <= 0) }
}

export function dragonTimingWindows(bound: boolean) {
  return bound ? DRAGON_TIMING.bound : DRAGON_TIMING.normal
}

export function dragonTimingQuality(position: number, bound: boolean) {
  const distance = Math.abs(position - 50)
  const windows = dragonTimingWindows(bound)
  if (distance <= windows.perfect) return { quality: 'perfect' as const, mult: 2.2 }
  if (distance <= windows.good) return { quality: 'good' as const, mult: 1.4 }
  return { quality: 'hit' as const, mult: 1 }
}
