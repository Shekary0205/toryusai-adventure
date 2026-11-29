export type SpotlightSound = 'spotlight-focus' | 'spotlight-flash' | 'spotlight-reveal'
export const SPOTLIGHT_TIMING = { whiteIn: 1020, whitePeak: 1400, invert: 1480, whiteOut: 1650, reveal: 2260, end: 3600 } as const

// One lighting change, at 70% HP. There is no second ring-game checkpoint.
export function spotlightBattleHit(hp: number, maxHp: number, damage: number, used: boolean) {
  const threshold = Math.round(maxHp * .7)
  const next = Math.max(0, hp - Math.max(0, damage))
  const trigger = !used && hp > 0 && damage > 0 && next <= threshold
  return { hp: trigger ? Math.min(hp, threshold) : next, trigger }
}
const smooth = (time: number, start: number, end: number) => {
  const t = Math.min(1, Math.max(0, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}
// The white layer and the gameplay switch use one clock, including when paused.
export function spotlightFrame(time: number, reduced = false) {
  const t = SPOTLIGHT_TIMING
  const fade = 1 - smooth(time, 3000, t.end)
  const white = smooth(time, t.whiteIn, t.whitePeak) * (1 - smooth(time, t.whiteOut, t.reveal))
  return {
    phase: time < t.whiteIn ? 'focus' : time < t.reveal ? 'whiteout' : 'reveal',
    white: white * (reduced ? .65 : 1),
    dim: smooth(time, 0, 400) * (1 - smooth(time, 1800, 2500)) * .72,
    beam: smooth(time, 100, 500) * fade * (reduced ? .35 : 1),
    converge: reduced ? 1 : smooth(time, 150, 1120),
    split: reduced ? Number(time >= t.invert) : smooth(time, t.invert, 2400),
    bloom: smooth(time, 450, t.whitePeak) * (1 - smooth(time, 1700, 2400)),
    windup: smooth(time, 180, 430) * (1 - smooth(time, 900, 1150)),
    title: smooth(time, 2130, 2480) * fade,
    reveal: smooth(time, 1990, 2450) * fade,
  }
}
