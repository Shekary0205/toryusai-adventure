import { flightBounds } from './timeHoleLayout.ts'
import type { TimeHoleHostile } from './timeHoleRules.ts'

export const TIME_HOLE_BOSS_DISTANCE = 6500
export const TIME_HOLE_BOSS_HP = 78
export const TIME_HOLE_BOSS_NAME = '時喰いの番人'
export type TimeHoleBossPhase = 'enter' | 'volley' | 'windup' | 'dash' | 'recover' | 'defeated'
export type TimeHoleBoss = {
  x: number; y: number; hp: number; maxHp: number; phase: TimeHoleBossPhase
  age: number; phaseTime: number; fireClock: number; flash: number; cycle: number
  lockedY: number; dashEndX: number; fromX: number; fromY: number
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const ease = (t: number) => { const p = clamp(t, 0, 1); return p * p * (3 - 2 * p) }
export const bossHomeX = (aspect: number) => aspect < 1.1 ? .68 : .80
export const bossHitRadius = (aspect: number) => Math.min(.075, aspect * .055)
export const bossVulnerable = (boss: TimeHoleBoss) => boss.phase !== 'enter' && boss.phase !== 'defeated'
export const bossEnraged = (boss: TimeHoleBoss) => boss.hp <= boss.maxHp * .5
export const bossWindupSeconds = (boss: TimeHoleBoss) => bossEnraged(boss) ? 1.15 : 1.45
export function createTimeHoleBoss(aspect: number): TimeHoleBoss {
  const bounds = flightBounds(aspect), y = (bounds.minY + bounds.maxY) / 2
  return { x: 1.35, y, hp: TIME_HOLE_BOSS_HP, maxHp: TIME_HOLE_BOSS_HP, phase: 'enter',
    age: 0, phaseTime: 0, fireClock: .65, flash: 0, cycle: 0, lockedY: y, dashEndX: .2, fromX: 1.35, fromY: y }
}

/** A locked attack lane gives time to dodge; recovery exposes the core for double damage. */
export function stepTimeHoleBoss(source: TimeHoleBoss, dt: number, player: { x: number; y: number }, aspect: number): { boss: TimeHoleBoss | null; shots: TimeHoleHostile[] } {
  const boss = { ...source, age: source.age + dt, phaseTime: source.phaseTime + dt, flash: Math.max(0, source.flash - dt * 6) }
  const shots: TimeHoleHostile[] = [], home = bossHomeX(aspect), bounds = flightBounds(aspect)
  const low = bounds.minY + .045, high = bounds.maxY - .035, middle = (low + high) / 2
  const enraged = bossEnraged(boss)
  const change = (phase: TimeHoleBossPhase) => { boss.phase = phase; boss.phaseTime = 0; boss.fromX = boss.x; boss.fromY = boss.y }
  if (boss.phase === 'defeated') return { boss: boss.phaseTime >= 2.4 ? null : boss, shots }
  if (boss.phase === 'enter') {
    boss.x = 1.35 + (home - 1.35) * ease(boss.phaseTime / 2.8)
    boss.y = middle + Math.sin(boss.phaseTime * 2) * .025
    if (boss.phaseTime >= 2.8) change('volley')
  } else if (boss.phase === 'volley') {
    boss.x = home + Math.sin(boss.age * 1.7) * .025
    const waveY = middle + Math.sin(boss.age * 1.15) * (high - low) * .44
    boss.y += (waveY - boss.y) * (1 - Math.exp(-dt * 3.4))
    boss.fireClock -= dt
    if (boss.fireClock <= 0) {
      const angle = Math.atan2(player.y - boss.y, (player.x - boss.x) * aspect)
      // Portrait screens have less horizontal separation: preserve time to react.
      const count = enraged ? 5 : 3, speed = (enraged ? .39 : .32) * Math.min(1, aspect / 1.6)
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * (enraged ? .25 : .29)
        shots.push({ x: boss.x - bossHitRadius(aspect) / aspect * .65, y: boss.y,
          vx: Math.cos(a) * speed / aspect, vy: Math.sin(a) * speed, age: 0, kind: 'boss' })
      }
      boss.fireClock = (enraged ? .95 : 1.3) * (aspect < 1.1 ? 1.4 : 1)
    }
    if (boss.phaseTime >= (enraged ? 3.25 : 4.2)) {
      boss.lockedY = clamp(player.y, low, high)
      boss.dashEndX = clamp(player.x - .12, .12, home - .25)
      change('windup')
    }
  } else if (boss.phase === 'windup') {
    const align = ease(boss.phaseTime / .3)
    boss.x = boss.fromX + (home + .035 - boss.fromX) * align
    boss.y = boss.fromY + (boss.lockedY - boss.fromY) * align
    if (boss.phaseTime >= bossWindupSeconds(boss)) change('dash')
  } else if (boss.phase === 'dash') {
    const p = ease(boss.phaseTime / .68)
    boss.x = boss.fromX + (boss.dashEndX - boss.fromX) * p
    boss.y = boss.lockedY
    if (boss.phaseTime >= .68) { boss.cycle++; change('recover') }
  } else {
    const p = ease(boss.phaseTime / 2.2)
    boss.x = boss.fromX + (home - boss.fromX) * p
    boss.y = clamp(boss.fromY + (middle - boss.fromY) * p - Math.sin(p * Math.PI) * .15, low, high)
    if (boss.phaseTime >= 2.2) { boss.fireClock = .5; change('volley') }
  }
  return { boss, shots }
}
