export const CAPSULE_LAUNCH_DURATION = 5
export const CAPSULE_LAUNCH_CUES = [
  { title: 'カプセルの世界へ！', caption: 'ボール溜まりの奥へ、ぐっと近づく', color: '#a99ad9', duration: 1 },
  { title: 'この一球に決定！', caption: '冒険のカプセル、見つけた！', color: '#e9bd71', duration: .65 },
  { title: 'コロン！', caption: '出口まで、一気に落下！', color: '#ff70cb', duration: 1.25 },
  { title: 'コースへ突入！', caption: 'カプセルを追いかけて、その先へ', color: '#b994ff', duration: 1.05 },
  { title: 'スタート！', caption: '星を集めて、ゴールを目指せ！', color: '#8fe3ae', duration: 1.05 },
] as const
export type CapsulePoint = { x: number; y: number; radius: number }
export type CapsuleLaunchGeometry = {
  source: CapsulePoint
  outlet: CapsulePoint
  target: CapsulePoint
  width: number
  height: number
  zoom: number
  rotation: number
}
const progress = (time: number, start: number, end: number) => Math.max(0, Math.min(1, (time - start) / (end - start)))
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
const smooth = (value: number) => value * value * (3 - 2 * value)

// One clock drives the close-up, falling capsule and camera. The course stays still until landing.
export function capsuleLaunchFrame(time: number, geometry: CapsuleLaunchGeometry, reduced = false) {
  const { source, outlet, target, width, height, zoom, rotation } = geometry
  const approach = smooth(progress(time, 0, 1))
  const drop = progress(time, 1.65, 2.55)
  const bounce = progress(time, 2.55, 2.9)
  const release = progress(time, 2.9, 3.8)
  const pan = smooth(progress(time, 3.95, 4.85))
  const cueIndex = time < 1 ? 0 : time < 1.65 ? 1 : time < 2.9 ? 2 : time < 3.95 ? 3 : 4
  const focusX = width * .5, focusY = height * .46
  const cameraY = reduced ? target.y : mix(height * .68, target.y, pan)
  const rawX = mix(source.x, outlet.x, smooth(drop))
  const rawY = mix(source.y, outlet.y, drop * drop)
  let sceneScale = mix(1, zoom, approach)
  // Follow the fall through the machine so the chosen ball stays in view.
  let sceneX = (focusX - source.x * zoom) * approach - (rawX - source.x) * sceneScale
  let sceneY = (focusY - source.y * zoom) * approach - (rawY - source.y) * sceneScale
  let x = rawX * sceneScale + sceneX
  let y = rawY * sceneScale + sceneY
  let radius = source.radius * sceneScale
  if (time >= 1 && time < 1.65) y -= Math.sin(progress(time, 1, 1.65) * Math.PI) * radius * .2
  if (time >= 2.55 && time < 2.9) y -= Math.sin(bounce * Math.PI) * radius * .4
  if (time >= 2.9) {
    sceneY -= height * .65 * smooth(release)
    x = mix(focusX, target.x, smooth(release))
    y = mix(focusY, cameraY, release * release)
    radius = mix(source.radius * zoom, target.radius, smooth(release))
  }
  if (reduced) {
    ({ x, y, radius } = time < 1.65 ? source : time < 2.9 ? outlet : target)
    sceneScale = 1; sceneX = 0; sceneY = 0
  }
  return {
    x, y, radius, cameraY, sceneScale, sceneX, sceneY,
    rotation: reduced ? rotation : rotation + smooth(progress(time, 1.65, 3.8)) * Math.PI * 2,
    courseOpacity: smooth(progress(time, 2.9, 3.8)),
    selection: time >= 1 && time < 1.65,
    cueIndex,
    label: CAPSULE_LAUNCH_CUES[cueIndex].title,
    finished: time >= CAPSULE_LAUNCH_DURATION,
  }
}
