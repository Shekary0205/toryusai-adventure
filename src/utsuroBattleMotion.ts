export type UtsuroAction = { id: number; kind: 'hurt' | 'attack' }
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }
const pulse = (age: number, inTime: number, outTime: number) => smooth(age / inTime) * (1 - smooth((age - inTime) / (outTime - inTime)))

// Seconds are accumulated only while the battle is visible and active. Action IDs
// are independent of React renders, so reading an explanation never restarts a pose.
export function createUtsuroMotionClock() {
  let time = 0, last: number | null = null, previousActive = false
  let actionId = -1, actionStart = 0, kind: UtsuroAction['kind'] | undefined
  return { step(now: number, active: boolean, action?: UtsuroAction) {
    if (last !== null && previousActive && active) time += Math.min(.05, Math.max(0, now - last))
    last = now; previousActive = active
    if (action && action.id !== actionId) { actionId = action.id; actionStart = time; kind = action.kind }
    return { time, age: time - actionStart, kind }
  } }
}

export function utsuroPose(time: number, action: UtsuroAction['kind'] | undefined, age: number, pressure: number, reduced = false) {
  if (reduced) return { lean: 0, lift: 0, head: 0, hand: 0, surge: 0, recoil: 0, cloth: 0, glow: .25 }
  const p = Math.max(0, Math.min(2, pressure))
  const attack = action === 'attack' ? pulse(age, .28, 1.45) : 0
  const launch = action === 'attack' ? pulse(age - .2, .12, .85) : 0
  const hurt = action === 'hurt' ? pulse(age, .065, .85) : 0
  const recoil = hurt * Math.cos(age * 19)
  return {
    lean: Math.sin(time * .72) * .018 - launch * .07 + recoil * .09,
    lift: Math.sin(time * 1.12) * .016 + attack * .018 - launch * .032,
    head: Math.sin(time * .9 + .8) * .14 - attack * .19 + recoil * .18,
    hand: Math.sin(time * 1.24 + 1.1) * .12 - attack * .32 + hurt * .16,
    surge: launch * .115,
    recoil,
    cloth: (1 + p * .25) * (.5 + .5 * Math.sin(time * .83)) + attack * 1.8 + hurt * 1.2,
    glow: .25 + (Math.sin(time * 1.6) + 1) * .1 + attack * .6,
  }
}
