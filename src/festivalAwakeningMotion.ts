import type { EndingScene } from './festivalEndingSequence'

export const AWAKENING_DURATION = 15600
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
export const smooth = (from: number, to: number, time: number) => {
  const p = clamp01((time - from) / (to - from))
  return p * p * (3 - 2 * p)
}

export function endingDragonLayout(width: number, height: number) {
  const wide = width >= height * 1.2
  const floor = height * (wide ? .78 : .66)
  return {
    wide, x: width * (wide ? .29 : .46), floor,
    height: Math.min(height * (wide ? .72 : .54), floor - (wide && height <= 550 ? 64 : 80)),
    width: wide ? Math.min(width * .58, height * .9) : width * .82,
  }
}

export function awakeningAtmosphere(elapsed: number, reduced: boolean) {
  const t = elapsed / 1000
  return {
    wind: reduced ? 0 : smooth(1.2, 4.8, t) * (1 - smooth(9.2, 13, t)),
    light: reduced ? .55 : smooth(5.3, 7.1, t) * (1 - smooth(12, 15.6, t)),
    impact: reduced ? 0 : smooth(6.05, 6.3, t) * (1 - smooth(6.3, 7.3, t)),
  }
}

// The hero shot deliberately crops branches and roots. Its crown stays in view;
// the final pullback lands exactly on the following seal scene's composition.
export function endingDragonShot(width: number, height: number, elapsed: number, reduced: boolean) {
  const base = endingDragonLayout(width, height), t = elapsed / 1000
  const approach = reduced ? 1 : smooth(2, 6.6, t) * (1 - smooth(12, AWAKENING_DURATION / 1000, t))
  const heroHeight = base.wide ? Math.min(height * 1.85, Math.max(height * 1.12, width * .9 / (1149 / 1373))) : height * 1.12
  const heroWidth = heroHeight * 1149 / 1373
  const heroX = width * (base.wide ? .43 : .26), heroFloor = heroHeight + Math.max(60, height * .045)
  const mix = (a: number, b: number) => a + (b - a) * approach
  return { wide: base.wide, x: mix(base.x, heroX), floor: mix(base.floor, heroFloor), height: mix(base.height, heroHeight), width: mix(base.width, heroWidth) }
}

// All deformation, particles and sound use the ending's pausable playback clock.
export function awakeningMotion(elapsed: number, scene: EndingScene, reduced: boolean) {
  const t = elapsed / 1000, awakening = scene === 'awakening'
  const grow = awakening && !reduced ? smooth(2.65, 6.5, t) : 1
  const life = reduced ? 0 : t + (scene === 'seal' ? AWAKENING_DURATION / 1000 : scene === 'farewell' ? AWAKENING_DURATION / 1000 + 9.2 : 0)
  const wind = awakening ? awakeningAtmosphere(elapsed, reduced).wind : 0
  const unfurl = awakening && !reduced ? Math.sin(grow * Math.PI) : 0
  const settle = awakening && !reduced ? Math.sin((t - 6.5) * 3.2) * Math.exp(-Math.max(0, t - 6.5) * 1.2) * smooth(6.5, 6.9, t) : 0
  return {
    grow, life,
    opacity: awakening && !reduced ? smooth(2.6, 3.15, t) : 1,
    scaleX: .32 + grow * .68 + unfurl * .06,
    scaleY: .18 + grow * .82 + settle * .016,
    bend: reduced ? 0 : -.19 * unfurl + .025 * settle + Math.sin(life * 1.05) * .009 + Math.sin(life * 2.4) * .016 * wind,
    breath: reduced ? 0 : Math.sin(life * 1.55) * (.004 + wind * .009) * grow,
    gather: awakening && !reduced ? smooth(.15, 1.1, t) * (1 - smooth(2.3, 3.1, t)) : 0,
    bloom: awakening && !reduced ? smooth(5.5, 6.2, t) * (1 - smooth(6.2, 8.1, t)) : 0,
  }
}

// The roots stay fixed while the trunk, neck and hanging flowers follow the bend.
export function dragonSliceOffset(depth: number, height: number, motion: ReturnType<typeof awakeningMotion>) {
  const crown = 1 - depth
  return height * (motion.bend * crown ** 1.8 + Math.sin(motion.life * 1.8 + depth * 7) * motion.breath * crown ** 1.2)
}
