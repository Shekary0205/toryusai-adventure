import { createUtsuroAttackClock } from './utsuroAttacks.ts'
import { MEMORY_CRISIS_IMPACT_MS, MEMORY_RESCUE_ENTRY_MS, MEMORY_IMPACT_MS, MEMORY_DURATION_MS } from './committeeMemoryRules.ts'

export function createCommitteeMemoryClock(rescue: boolean) {
  const lead = rescue ? MEMORY_RESCUE_ENTRY_MS : 0
  const clock = createUtsuroAttackClock(lead + MEMORY_IMPACT_MS, lead + MEMORY_DURATION_MS)
  let struck = false
  return { step(now: number, active: boolean) {
    const frame = clock.step(now, active)
    const crisis = rescue && !struck && frame.elapsed >= MEMORY_CRISIS_IMPACT_MS
    if (crisis) struck = true
    return { ...frame, crisis }
  } }
}
