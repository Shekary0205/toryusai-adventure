export type FallCharacter = 'ryu' | 'suketto' | 'ellie'
export type FallPose = 0 | 1 | 2 | 3
export const FALL_CAST: readonly FallCharacter[] = ['suketto', 'ellie', 'ryu']
export const FALL_CUT = 3.8
export const FALL_CONTACT: Record<FallCharacter, number> = { ryu: 5.12, suketto: 5.32, ellie: 5.49 }
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const lerp = (from: number, to: number, p: number) => from + (to - from) * p
const ease = (p: number) => p * p * (3 - 2 * p)

/** Authored drawings are held on twos; camera/translation stay on the film clock.
 * A cut to a wide shot precedes contact. Once settled there is no idle bobbing. */
export function fallActor(character: FallCharacter, time: number, w: number, h: number, reduced = false) {
  const side = character === 'ryu' ? 0 : character === 'suketto' ? -1 : 1
  const portrait = h > w * 1.1, unit = Math.min(w, h)
  const contact = FALL_CONTACT[character], age = time - contact
  const floor = h * (portrait && side ? .55 : .67)
  const restingX = w * (.5 + side * (portrait ? .29 : .23))
  const size = Math.min(unit * (side ? .29 : .35), w * (portrait ? .39 : .27))
  const drawingTime = Math.floor(time * 12) / 12
  let pose: FallPose = 0, x = restingX, y = floor, rotation = 0, scaleX = 1, scaleY = 1
  if (reduced) {
    pose = time < 1.2 ? 0 : time < 3.1 ? 1 : age < 0 ? 2 : 3
    y = age < 0 ? h * (side ? .43 : .5) : floor
  } else if (time < FALL_CUT) {
    pose = drawingTime < 1.1 + side * .08 ? 0 : drawingTime < 2.6 + side * .1 ? 1 : 2
    const p = clamp01(time / FALL_CUT)
    x = w * (.5 + side * (.19 + p * .055)) + (side || -.35) * unit * .035 * p * p
    // Camera falls with the party, then loses them below the frame.
    y = h * (.47 + side * .055 + p * .08 + Math.pow(clamp01((time - 2.6) / 1.2), 2) * .66)
    const tumble = ease(clamp01((drawingTime - 1.1) / 1.35))
    rotation = side * .12 + tumble * (side === 1 ? -.2 : .23)
    scaleX = scaleY = 1.22 + p * .12
  } else if (age < 0) {
    pose = 2
    const p = clamp01((time - FALL_CUT) / (contact - FALL_CUT))
    x += (side || -.25) * unit * .09 * (1 - p)
    y = lerp(-size * .35, floor, p * p)
    rotation = (side || -1) * .18 * (1 - p)
    // One anticipation drawing is stretched into the contact, never a loop.
    scaleX = 1 - .08 * p * p; scaleY = 1 + .1 * p * p
  } else {
    pose = 3
    // A two-frame impact hold, a tiny recoil, then friction brings the body to rest.
    const hold = .085, settle = clamp01((age - hold) / .46)
    x += side * unit * .025 * (1 - Math.pow(1 - settle, 3))
    const recoil = Math.sin(settle * Math.PI) * (1 - settle)
    y -= recoil * unit * .045
    const squash = Math.max(0, 1 - age / .18)
    scaleX = 1 + squash * .17; scaleY = 1 - squash * .23
  }
  const darkness = ease(clamp01((time - 12) / 10))
  const returning = ease(clamp01((time - 23) / 4))
  const opacity = (1 - darkness * .6 + returning * .3) * (1 - clamp01((time - 27) / 2))
  return { character, pose, x, y, width: size * scaleX, scaleY: scaleY / scaleX, rotation, opacity, age, floor, grounded: age >= 0, anchorBottom: time >= FALL_CUT }
}

export function fallCamera(time: number, w: number, h: number, reduced = false) {
  if (reduced) return { x: 0, y: 0, tilt: 0 }
  const age = time - FALL_CONTACT.ryu
  const impact = age >= 0 && age < .8 ? Math.exp(-age * 7) * Math.min(w, h) * .022 : 0
  const fall = time < FALL_CUT ? clamp01(time / FALL_CUT) : 0
  return {
    x: Math.sin(age * 87) * impact,
    y: Math.cos(age * 67) * impact + Math.sin(time * 28) * fall * 1.3,
    tilt: time < FALL_CUT ? -.025 + fall * .035 : Math.sin(age * 52) * impact * .00035,
  }
}
