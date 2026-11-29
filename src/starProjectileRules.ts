import { battleDamageTaken } from './ellieSpecialRules.ts'

export const STAR_THROW = { first: 1100, interval: 7200, charge: 650, stagger: 170, flight: 1250, impact: 550, damage: 2, count: 3 } as const
export type StarThrowSound = 'star-throw' | 'star-impact'
export function nextStarTarget(party: readonly { hp: number }[], preferred: number): number {
  if (!party.length) return -1
  const start = ((preferred % party.length) + party.length) % party.length
  for (let offset = 0; offset < party.length; offset++) {
    const index = (start + offset) % party.length
    if (party[index].hp > 0) return index
  }
  return -1
}
// The visual target is supplied by the projectile. Never damage a different card invisibly.
export function applyThrownStar<T extends { hp: number }>(party: readonly T[], target: number) {
  const damage = battleDamageTaken(party[target], STAR_THROW.damage)
  const next = party.map((ally, i) => i === target ? { ...ally, hp: ally.hp - damage } : ally)
  return { party: next, damage, defeated: next.every(ally => ally.hp <= 0) }
}
export function starFlightPoint(from: { x: number; y: number }, to: { x: number; y: number }, bendX: number, progress: number) {
  const t = Math.min(1, Math.max(0, progress)), v = 1 - t
  return { x: v * v * from.x + 2 * v * t * bendX + t * t * to.x, y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 35 }
}
