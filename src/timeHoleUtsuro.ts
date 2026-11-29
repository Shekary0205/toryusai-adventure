import type { TimeHoleHostile } from './timeHoleRules.ts'
export type UtsuroEnemy = { x: number; y: number; hp: number; maxHp: number; age: number; fireClock: number; flash: number }
export const UTSURO_HP = 132
export const createUtsuroEnemy = (): UtsuroEnemy => ({ x: .78, y: .5, hp: UTSURO_HP, maxHp: UTSURO_HP, age: 0, fireClock: 1.5, flash: 0 })
export const utsuroRadius = (aspect: number) => Math.min(.095, aspect * .095)
export function stepUtsuroEnemy(source: UtsuroEnemy, dt: number, player: { x: number; y: number }, aspect: number) {
  const enemy = { ...source, age: source.age + dt, fireClock: source.fireClock - dt, flash: Math.max(0, source.flash - dt * 5) }
  enemy.x = (aspect < 1.1 ? .72 : .8) + Math.sin(enemy.age * .9) * .025
  enemy.y = .5 + Math.sin(enemy.age * .95) * .14
  const shots: TimeHoleHostile[] = []
  // A short lull between volleys gives the player room to reposition and attack.
  const attacking = enemy.age % 9 < 6.2
  const enraged = enemy.hp <= enemy.maxHp / 2
  if (!attacking) enemy.fireClock = Math.max(enemy.fireClock, .65)
  if (attacking && enemy.fireClock <= 0) {
    const angle = Math.atan2(player.y - enemy.y, (player.x - enemy.x) * aspect)
    const speed = (enraged ? .42 : .36) * Math.min(1, aspect / 1.6)
    const count = enraged ? 5 : 3
    for (let i = 0; i < count; i++) {
      const a = angle + (i - (count - 1) / 2) * .28
      shots.push({ x: enemy.x, y: enemy.y, vx: Math.cos(a) * speed / aspect, vy: Math.sin(a) * speed, age: 0, kind: 'boss' })
    }
    enemy.fireClock = (enraged ? .95 : 1.2) * (aspect < 1.1 ? 1.3 : 1)
  }
  return { enemy, shots }
}
