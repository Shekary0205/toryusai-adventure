export type StairDirection = 'left' | 'right'
export type ChasePhase = 'ready' | 'playing' | 'caught' | 'won'
export const STAIR_RUNS = [2, 1, 1, 2, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 2] as const
export const STAIR_DIRECTIONS: readonly StairDirection[] = STAIR_RUNS.flatMap((count, i) =>
  Array.from({ length: count }, () => i % 2 === 0 ? 'right' as const : 'left' as const))
export const STAIR_GOAL = STAIR_DIRECTIONS.length
export const STEP_DURATION = .25
export const STUMBLE_DURATION = 1.6
const POINTS = [{ x: 0, y: 0 }]
for (const direction of STAIR_DIRECTIONS) {
  const previous = POINTS[POINTS.length - 1]
  POINTS.push({ x: previous.x + (direction === 'right' ? 52 : -52), y: previous.y - 34 })
}
export const STAIR_POINTS: ReadonlyArray<Readonly<{ x: number; y: number }>> = POINTS

export interface StairChase {
  phase: ChasePhase
  step: number
  smoke: number
  elapsed: number
  cooldown: number
  stun: number
  mistakes: number
  paused: boolean
}
export function createStairChase(): StairChase {
  return { phase: 'ready', step: 0, smoke: -8, elapsed: 0, cooldown: 0, stun: 0, mistakes: 0, paused: false }
}
export function startStairChase(state: StairChase): StairChase {
  return state.phase === 'ready' ? { ...state, phase: 'playing' } : state
}
export function advanceStairChase(state: StairChase, seconds: number): StairChase {
  if (state.phase !== 'playing' || state.paused || !Number.isFinite(seconds) || seconds <= 0) return state
  // Smoke follows elapsed play time, including the time spent stumbling.
  let smoke = state.smoke, elapsed = state.elapsed, cooldown = state.cooldown, stun = state.stun
  let remaining = Math.min(seconds, 60)
  while (remaining > 0) {
    const dt = Math.min(remaining, 1 / 60)
    const speed = 1.4 + Math.min(1.1, elapsed * .065)
    smoke += speed * dt
    elapsed += dt
    cooldown = Math.max(0, cooldown - dt)
    stun = Math.max(0, stun - dt)
    if (smoke >= state.step - .3) return { ...state, smoke, elapsed, cooldown, stun, phase: 'caught' }
    remaining -= dt
  }
  return { ...state, smoke, elapsed, cooldown, stun }
}
export function takeStairStep(state: StairChase, direction: StairDirection): { state: StairChase; outcome: 'ignored' | 'step' | 'wrong' | 'won' } {
  if (state.phase !== 'playing' || state.paused || state.cooldown > .0001) return { state, outcome: 'ignored' }
  if (STAIR_DIRECTIONS[state.step] !== direction) {
    return { state: { ...state, mistakes: state.mistakes + 1, cooldown: STUMBLE_DURATION,
      stun: STUMBLE_DURATION }, outcome: 'wrong' }
  }
  const step = state.step + 1
  const won = step === STAIR_GOAL
  return { state: { ...state, step, cooldown: STEP_DURATION, phase: won ? 'won' : 'playing' }, outcome: won ? 'won' : 'step' }
}
export function pauseStairChase(state: StairChase, paused: boolean): StairChase {
  return state.phase === 'playing' ? { ...state, paused } : state
}
