import { AWAKENING_DURATION, clamp01, endingDragonLayout, smooth } from './festivalAwakeningMotion.ts'
import type { EndingScene } from './festivalEndingSequence'

// Negative time belongs to the awakening's pullback. Both shots share the same
// actor, branches and clock, so changing the scene never introduces a new pose.
export function sealTime(scene: EndingScene, elapsed: number) {
  if (scene === 'awakening') return (elapsed - AWAKENING_DURATION) / 1000
  if (scene === 'seal') return elapsed / 1000
  if (scene === 'farewell') return 9.2 + elapsed / 1000
  return null
}

export function sealMotion(time: number, reduced: boolean) {
  const bind = smooth(3.7, 6.6, time)
  return {
    reveal: smooth(-2.9, .65, time),
    actor: smooth(-2.9, .65, time) * (1 - smooth(4.65, 6.45, time)),
    scale: 1 - bind * .79,
    bind,
    branches: smooth(-.5, .35, time) * (1 - smooth(6.1, 7.5, time)),
    seal: smooth(5.9, 7.3, time),
    impact: reduced ? 0 : smooth(4.7, 4.9, time) * (1 - smooth(4.9, 5.85, time)),
    sway: reduced ? 0 : Math.sin(time * 1.7) * (1 - bind),
    life: reduced ? 0 : time,
  }
}

export function sealLayout(w: number, h: number) {
  const u = Math.min(w, h), wide = w >= h * 1.2
  return {
    x: w * (wide ? .7 : .74), y: h * (wide ? .415 : .35),
    radiusX: u * (wide ? .225 : .215), radiusY: u * (wide ? .24 : .30),
    actorHeight: Math.min(h * (wide ? .48 : .34), u * .73),
    u, wide,
  }
}

export type VinePoint = { x: number; y: number; z: number; width: number; p: number }

export function sealTreeLayout(w: number, h: number, time: number) {
  const tree = endingDragonLayout(w, h)
  return { ...tree, x: tree.x - w * (tree.wide ? .015 : .13) * smooth(0, 2.5, time) }
}

// Each branch travels from an anchored limb to a different orbit around the
// captive. The orbit's depth changes sign: draw it behind/in front of the actor.
export function sealVine(w: number, h: number, time: number, index: number, reduced: boolean): VinePoint[] {
  const tree = sealTreeLayout(w, h, time), target = sealLayout(w, h), m = sealMotion(time, reduced)
  const { x, y, u } = target
  const growth = smooth(-.35 + index * .13, 3.45 + index * .15, time)
  if (!growth) return []
  const shrink = 1 - m.bind * .83, phase = index * 2.39996
  const rx = target.radiusX * shrink * (1 + (index % 3) * .07)
  const ry = target.radiusY * shrink * (.67 + index % 3 * .14)
  const startX = tree.x + u * (index % 2 ? -.045 : .065)
  const startY = tree.floor - tree.height * (.22 + index % 3 * .15)
  const orbit = (k: number) => {
    const a = phase + k * Math.PI * (1.5 + index % 3 * .16)
    const irregular = 1 + Math.sin(a * 3 + index) * .105 + Math.cos(a * 5 - index) * .04
    const breathing = 1 + Math.sin(m.life * 1.8 + index + k * 4) * .025 * (1 - m.bind)
    const ox = Math.cos(a) * rx * irregular * breathing * (1 - k * .23)
    const oy = Math.sin(a) * ry * irregular * breathing * (1 - k * .23)
    const tilt = (index - 2.5) * .23
    return { x: x + ox * Math.cos(tilt) - oy * Math.sin(tilt), y: y + ox * Math.sin(tilt) + oy * Math.cos(tilt) }
  }
  const { x: entryX, y: entryY } = orbit(0)
  const arc = (index % 2 ? -1 : 1) * u * .23 * (1 - m.bind * .5)
  const steps = 112, end = Math.ceil(growth * steps), points: VinePoint[] = []
  for (let j = 0; j <= end; j++) {
    const p = Math.min(growth, j / steps)
    let px: number, py: number, depth: number
    if (p < .48) {
      const k = p / .48, q = 1 - k
      px = q ** 3 * startX + 3 * q * q * k * (startX + u * .19) + 3 * q * k * k * (entryX - u * .2) + k ** 3 * entryX
      py = q ** 3 * startY + 3 * q * q * k * (startY + arc) + 3 * q * k * k * (entryY + arc) + k ** 3 * entryY
      depth = -.6
    } else {
      const k = (p - .48) / .52, position = orbit(k)
      px = position.x; py = position.y
      // Meet the connector at the back, then wind across the face of the cocoon.
      depth = Math.sin(k * Math.PI * 2.1) * .9 - .08
    }
    const tip = clamp01((growth - p) / .105)
    const knots = 1 + Math.sin(p * 47 + index * 2) * .14 + Math.sin(p * 93 + index) * .05
    const width = u * (.0105 + index % 3 * .0025) * knots * (1 - p * .71) * (.15 + .85 * Math.sqrt(tip)) * (1 - m.bind * .48)
    points.push({ x: px, y: py, z: depth, width, p })
  }
  return points
}
