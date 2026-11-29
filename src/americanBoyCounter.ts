import { battleDamageTaken } from './ellieSpecialRules.ts'

export const AMERICAN_BOY_PUNCH = { launch: 520, impact: 760, finish: 1700 } as const

export interface AmericanBoyCounter {
  id: number
  target: number
  side: 'left' | 'right'
  damage: number
}

// Called only at contact. Correct answers also receive this counter; wrong
// answers must not take the generic booth damage in addition to this hit.
export function applyAmericanBoyPunch<T extends { hp: number }>(party: T[], target: number, damage: number) {
  const taken = battleDamageTaken(party[target], damage)
  const next = party.map((ally, index) => index === target ? { ...ally, hp: ally.hp - taken } : ally)
  return { party: next, taken, defeated: next.every(ally => ally.hp <= 0) }
}
