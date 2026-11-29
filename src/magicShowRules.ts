export const STAR_CATCH_TARGET = 10
export function starCatchOutcome(state: { caught: number; elapsed: number }) {
  if (state.elapsed < STAR_SHOW_DURATION) return 'playing'
  return state.caught >= STAR_CATCH_TARGET ? 'cleared' : 'retry'
}
export const STAR_SHOW_DURATION = 22000
export const RESCUE_DURATION = 18000
export const RUNE_ORDER = [0, 2, 4, 1, 3]
export const RUNE_ROUTE = [...RUNE_ORDER, RUNE_ORDER[0]]
export function advanceRunePath(path: number[], id: number) {
  if (path.length >= RUNE_ROUTE.length || id !== RUNE_ROUTE[path.length]) return { path, accepted: false, complete: false }
  const next = [...path, id]
  return { path: next, accepted: true, complete: next.length === RUNE_ROUTE.length }
}
export const RUNE_POINTS = [
  { x: 50, y: 14 }, { x: 82, y: 40 }, { x: 70, y: 80 },
  { x: 30, y: 80 }, { x: 18, y: 40 },
]

export function createCardTrick(round: number, random = Math.random) {
  const target = Math.floor(random() * 3)
  const swaps: [number, number][] = []
  let last = -1
  for (let i = 0; i < 4 + round; i++) {
    let pair = Math.floor(random() * 3)
    if (pair === last) pair = (pair + 1) % 3
    swaps.push(([[0, 1], [1, 2], [0, 2]] as [number, number][])[pair])
    last = pair
  }
  return { target, swaps }
}

// Card identities stay stable while their slots change; a correct guess never depends on rendering.
export function cardSlots(swaps: [number, number][], count: number) {
  const slots = [0, 1, 2]
  for (const [a, b] of swaps.slice(0, count)) {
    const ai = slots.indexOf(a), bi = slots.indexOf(b)
    ;[slots[ai], slots[bi]] = [slots[bi], slots[ai]]
  }
  return slots
}

// Only three consecutive correct guesses unlock the next act.
export function nextCardAttempt(round: number, correct: boolean) {
  return { round: correct ? Math.min(2, round + 1) : 0, cleared: correct && round === 2 }
}

export interface MagicDrop {
  id: number; at: number; kind: 'star' | 'smoke'
  x: number; drift: number; sway: number; turns: number; phase: number; flight: number
  size: number; style: 'waltz' | 'comet' | 'spiral'
}
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const HAT_RIM_Y = .72
export function createMagicDrops(random = Math.random): MagicDrop[] {
  return Array.from({ length: 40 }, (_, id) => {
    const wave = Math.floor(id / 14)
    const style = wave === 0 ? 'waltz' : wave === 1 ? 'comet' : 'spiral'
    return {
      id, at: 600 + id * 445, kind: id % 8 === 7 ? 'smoke' : 'star',
      x: .12 + random() * .76, drift: (id % 2 ? 1 : -1) * (style === 'comet' ? .4 : .12),
      sway: style === 'comet' ? .025 : .08 + random() * .07,
      turns: style === 'spiral' ? 1.8 : .8, phase: random() * Math.PI * 2,
      flight: (style === 'comet' ? 2250 : 2950) + random() * 400,
      size: .8 + random() * .55, style,
    }
  })
}

// Shared by the drawing and collision code: gravity, lateral drift and curving paths.
export function magicDropPose(drop: MagicDrop, elapsed: number) {
  const p = Math.max(0, (elapsed - drop.at) / drop.flight)
  const rawX = drop.x + drop.drift * p + Math.sin(p * Math.PI * 2 * drop.turns + drop.phase) * drop.sway * Math.sin(Math.PI * Math.min(1, p))
  const reflected = ((rawX - .045) % 1.82 + 1.82) % 1.82
  return { x: .045 + (reflected <= .91 ? reflected : 1.82 - reflected), y: -.08 + 1.16 * (.25 * p + .75 * p * p), rotation: p * (drop.style === 'spiral' ? 640 : 260) }
}

export interface HatMotion { x: number; velocity: number; angle: number; spin: number; compression: number; squishVelocity: number }
export const createHatMotion = (x = .5): HatMotion => ({ x, velocity: 0, angle: 0, spin: 0, compression: 0, squishVelocity: 0 })
export function stepHatMotion(hat: HatMotion, target: number, delta: number, edge = .19): HatMotion {
  const next = { ...hat }
  let remaining = clamp(delta, 0, 80) / 1000
  const aim = clamp(target, edge, 1 - edge)
  // Short substeps keep spring and angular momentum stable on slow frames.
  while (remaining > 0) {
    const dt = Math.min(remaining, 1 / 120)
    next.velocity += ((aim - next.x) * 180 - next.velocity * 20) * dt
    next.x += next.velocity * dt
    if (next.x < edge || next.x > 1 - edge) { next.x = clamp(next.x, edge, 1 - edge); next.velocity *= -.2 }
    const lean = clamp(-next.velocity * 22, -20, 20)
    next.spin += ((lean - next.angle) * 85 - next.spin * 12) * dt
    next.angle = clamp(next.angle + next.spin * dt, -23, 23)
    next.squishVelocity += (-next.compression * 160 - next.squishVelocity * 14) * dt
    next.compression = clamp(next.compression + next.squishVelocity * dt, -.14, .14)
    remaining -= dt
  }
  return next
}

export interface CatchImpact { id: number; at: number; x: number; y: number; kind: 'star' | 'smoke'; combo: number }
export interface CatchState { elapsed: number; score: number; combo: number; caught: number; settled: number[]; flash: 'star' | 'smoke' | null; impacts: CatchImpact[] }
export const createStarCatchState = (): CatchState => ({ elapsed: 0, score: 0, combo: 0, caught: 0, settled: [], flash: null, impacts: [] })
export interface CatchGeometry { aspect: number; halfWidth: number }
export function stepStarCatch(state: CatchState, delta: number, hat: { from: HatMotion; to: HatMotion }, drops: MagicDrop[], geometry: CatchGeometry): CatchState {
  const elapsed = Math.min(STAR_SHOW_DURATION, state.elapsed + clamp(delta, 0, 80))
  if (elapsed === state.elapsed) return state
  let { score, combo, caught, flash } = state
  const settled = [...state.settled]
  const impacts = state.impacts.filter(impact => elapsed - impact.at < 850)
  for (const drop of drops) {
    if (elapsed < drop.at || settled.includes(drop.id)) continue
    const before = magicDropPose(drop, state.elapsed), after = magicDropPose(drop, elapsed)
    const angle0 = hat.from.angle * Math.PI / 180, angle1 = hat.to.angle * Math.PI / 180
    const d0 = before.y - HAT_RIM_Y - (before.x - hat.from.x) * geometry.aspect * Math.tan(angle0)
    const d1 = after.y - HAT_RIM_Y - (after.x - hat.to.x) * geometry.aspect * Math.tan(angle1)
    if (d0 <= 0 && d1 >= 0 && d1 > d0) {
      // Sweep the star and moving, tilted opening together to avoid tunnelling.
      const t = -d0 / (d1 - d0)
      const x = before.x + (after.x - before.x) * t
      const center = hat.from.x + (hat.to.x - hat.from.x) * t
      const angle = angle0 + (angle1 - angle0) * t
      if (Math.abs(x - center) <= geometry.halfWidth * Math.cos(angle) + .009 * drop.size) {
        settled.push(drop.id)
        if (drop.kind === 'star') { score += 2; caught++; combo++; flash = 'star' }
        else { score = Math.max(0, score - 3); combo = 0; flash = 'smoke' }
        impacts.push({ id: drop.id, at: elapsed, x, y: before.y + (after.y - before.y) * t, kind: drop.kind, combo })
        continue
      }
    }
    if (after.y > 1.12 || elapsed === STAR_SHOW_DURATION) {
      settled.push(drop.id)
      if (drop.kind === 'star') combo = 0
    }
  }
  return { elapsed, score, combo, caught, settled, flash, impacts }
}

export function magicShowScore(cards: number, stars: number, rescued: number, mistakes: number) {
  return Math.min(100, Math.max(0, cards) * 10 + Math.min(40, Math.max(0, stars)) + Math.max(0, Math.min(5, rescued) * 6 - mistakes * 2))
}

// ショーの助手は物語に登場する２人。戦闘の編成・加入人数で客席を減らさない。
export function magicAssistantIds(recruited: readonly string[]) {
  return (['A10', 'C4'] as const).filter(id => recruited.includes(id))
}

export function audienceIds(cleared: readonly string[], recruited: readonly string[]) {
  const excluded = new Set(['MAGIC', 'KPAL-INDOOR', 'RYU-STORE', ...magicAssistantIds(recruited)])
  return [...new Set(cleared)].filter(id => !id.startsWith('__') && !excluded.has(id))
}
