export const COURSE_END = 22000
export const CRANK_TURNS = 1
export const TOTAL_STARS = 84
export const REQUIRED_STARS = 25
export const ROLL_BPM = 164
export const ROLL_BASE_SPEED = 540
export const ROLL_BOOST_SPEED = 960
export const ROLL_MAX_SPEED = 1200
export const ROLL_MAX_BOOST_SPEED = 1560
export const rollZone = (y: number) => Math.min(2, Math.floor(y / (COURSE_END / 3)))
export type RollObstacleKind = 'flower' | 'bumper' | 'barrier' | 'sweeper'
export type RollItem = { id: number; kind: 'star' | RollObstacleKind | 'boost'; x: number; y: number }
export type RollEvent = { kind: 'star' | 'flower' | 'obstacle' | 'boost' | 'wall' | 'goal'; x: number; y: number; obstacle?: RollObstacleKind }
export const OBSTACLE_LABELS: Record<RollObstacleKind, string> = { flower: '回転フラワー', bumper: 'バンパー', barrier: 'ハードル', sweeper: '動くボール' }
export interface RollState {
  x: number; y: number; vx: number; speed: number; rotation: number; time: number
  stars: number; combo: number; bestCombo: number; bumps: number; boost: number; cooldown: number
  collected: Set<number>; finished: boolean
  jump: number; rhythmHits: number; lastRhythmBeat: number
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const trackCenter = (_y: number) => 300
export const trackHalfWidth = (y: number) => 150 - Math.sin(y / 830) * 10
export function rollTargetSpeed(y: number, boosted = false) {
  const progress = clamp(y / COURSE_END, 0, 1)
  return boosted ? ROLL_BOOST_SPEED + (ROLL_MAX_BOOST_SPEED - ROLL_BOOST_SPEED) * progress
    : ROLL_BASE_SPEED + (ROLL_MAX_SPEED - ROLL_BASE_SPEED) * progress
}
// Both the drawing and collision use the same moving obstacle position.
export function rollItemX(item: RollItem, time: number) {
  return item.kind === 'sweeper' ? item.x + Math.sin(time * 1.8 + item.id * 2.4) * 86 : item.x
}
export function crankDelta(previous: number, next: number) {
  return Math.atan2(Math.sin(next - previous), Math.cos(next - previous))
}
export function createCourse(): RollItem[] {
  const items: RollItem[] = []
  for (let i = 0; i < TOTAL_STARS; i++) {
    const y = 800 + i * 250
    items.push({ id: items.length, kind: 'star', x: trackCenter(y) + Math.sin(i * .5) * 87, y })
  }
  const obstacles: RollObstacleKind[] = ['flower', 'bumper', 'barrier', 'sweeper']
  for (let i = 0; i < 16; i++) {
    const y = 1750 + i * 1300, kind = obstacles[i % obstacles.length]
    items.push({ id: items.length, kind, x: trackCenter(y) + (kind === 'sweeper' ? 0 : (i % 3 ? 70 : -70)), y })
  }
  for (const y of [3900, 9400, 15700, 19300]) items.push({ id: items.length, kind: 'boost', x: trackCenter(y), y })
  return items
}
export function createRollState(): RollState {
  return { x: trackCenter(80), y: 80, vx: 0, speed: ROLL_BASE_SPEED, rotation: 0, time: 0, stars: 0, combo: 0,
    bestCombo: 0, bumps: 0, boost: 0, cooldown: 0, collected: new Set(), finished: false,
    jump: 0, rhythmHits: 0, lastRhythmBeat: -1 }
}
export const RHYTHM_JUMP_SECONDS = .65
export function rhythmTiming(time: number) {
  const beat = time * ROLL_BPM / 60
  return { beat: Math.round(beat), phase: beat - Math.floor(beat), error: Math.abs(beat - Math.round(beat)) * 60 / ROLL_BPM }
}
export function tapRhythm(state: RollState, musicTime: number): 'jump' | 'miss' | 'repeat' {
  if (state.finished || !Number.isFinite(musicTime) || musicTime < 0) return 'repeat'
  const timing = rhythmTiming(musicTime)
  if (state.lastRhythmBeat === timing.beat) return 'repeat'
  state.lastRhythmBeat = timing.beat
  if (timing.error > .115) return 'miss'
  state.jump = RHYTHM_JUMP_SECONDS
  state.boost = Math.max(state.boost, .85)
  state.rhythmHits++
  return 'jump'
}
// Fixed 1/120-second steps in the view keep collisions consistent on 30–120 Hz displays.
export function stepRoll(state: RollState, input: number, dt: number, items: readonly RollItem[]): RollEvent[] {
  if (state.finished || !Number.isFinite(dt) || dt <= 0) return []
  dt = Math.min(dt, 1 / 30)
  const events: RollEvent[] = []
  state.time += dt
  state.boost = Math.max(0, state.boost - dt)
  state.cooldown = Math.max(0, state.cooldown - dt)
  state.jump = Math.max(0, state.jump - dt)
  state.speed += (rollTargetSpeed(state.y, state.boost > 0) - state.speed) * Math.min(1, dt * 4)
  state.vx += (clamp(input, -1, 1) * 3200 * Math.sqrt(state.speed / ROLL_BASE_SPEED) - state.vx * 7) * dt
  state.x += state.vx * dt
  state.y = Math.min(COURSE_END, state.y + state.speed * dt)
  state.rotation += (state.speed * .013 + state.vx * .012) * dt
  const center = trackCenter(state.y), width = trackHalfWidth(state.y) - 20
  if (state.x < center - width || state.x > center + width) {
    state.x = clamp(state.x, center - width, center + width)
    state.vx = (state.x < center ? 1 : -1) * Math.max(45, Math.abs(state.vx) * .55)
    if (!state.cooldown) { events.push({ kind: 'wall', x: state.x, y: state.y }); state.cooldown = .3 }
  }
  for (const item of items) {
    if (state.collected.has(item.id) || Math.abs(item.y - state.y) > 60) continue
    if (state.jump > 0 && item.kind !== 'star' && item.kind !== 'boost') continue
    const x = rollItemX(item, state.time)
    const radius = item.kind === 'flower' || item.kind === 'sweeper' ? 45 : item.kind === 'bumper' ? 49 : item.kind === 'boost' ? 49 : 37
    const hit = item.kind === 'barrier' ? Math.abs(x - state.x) < 71 && Math.abs(item.y - state.y) < 33
      : Math.hypot(x - state.x, item.y - state.y) <= radius
    if (!hit) continue
    state.collected.add(item.id)
    if (item.kind === 'star') {
      state.stars++; state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo)
    } else if (item.kind === 'boost') {
      state.boost = 1.6
    } else {
      state.bumps++; state.combo = 0; state.boost = 0
      state.speed = Math.max(390, state.speed * .7)
      state.vx = (state.x >= x ? 1 : -1) * (item.kind === 'bumper' ? 480 : 350)
    }
    const obstacle = item.kind !== 'star' && item.kind !== 'boost' ? item.kind : undefined
    events.push({ kind: item.kind === 'bumper' || item.kind === 'barrier' || item.kind === 'sweeper' ? 'obstacle' : item.kind, x, y: item.y, obstacle })
  }
  if (state.y >= COURSE_END) { state.finished = true; events.push({ kind: 'goal', x: state.x, y: state.y }) }
  return events
}
export function rollMedal(stars: number) {
  return stars >= 58 ? { name: '星を駆ける達人', rank: 'S' } : stars >= 34 ? { name: '疾走コレクター', rank: 'A' } : { name: 'カプセルランナー', rank: 'B' }
}
export function rollOutcome(state: Pick<RollState, 'finished' | 'stars'>): 'rolling' | 'clear' | 'failed' {
  if (!state.finished) return 'rolling'
  return state.stars >= REQUIRED_STARS ? 'clear' : 'failed'
}
