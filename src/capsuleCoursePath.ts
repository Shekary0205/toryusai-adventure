// Distance along the road stays monotonic, even when its position loops back.
// Rendering and pointer steering share this coordinate system.
const TAU = Math.PI * 2
const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => { const t = clamp01(n); return t * t * (3 - 2 * t) }
export type CoursePoint = { x: number; y: number; heading: number }
type Section = CoursePoint & { start: number; end: number; bend: number; label: string; loop: boolean }
const sections: Section[] = []
let end = 0, origin: CoursePoint = { x: 300, y: 0, heading: 0 }
function pointIn(section: Section, distance: number): CoursePoint {
  const d = distance - section.start, a = section.heading, b = a + d * section.bend
  return Math.abs(section.bend) < 1e-8
    ? { x: section.x + Math.sin(a) * d, y: section.y + Math.cos(a) * d, heading: a }
    : { x: section.x + (Math.cos(a) - Math.cos(b)) / section.bend,
      y: section.y + (Math.sin(b) - Math.sin(a)) / section.bend, heading: b }
}
function add(length: number, bend: number, label: string, loop = false) {
  const section = { ...origin, start: end, end: end + length, bend, label, loop }
  sections.push(section); end += length; origin = pointIn(section, end)
}
add(1800, 0, 'ネオン・ストレート')
add(950 * Math.PI / 2, 1 / 950, '大きな右カーブ')
add(500, 0, '星のブリッジ')
add(950 * Math.PI / 2, -1 / 950, '大きな左カーブ')
add(1300, 0, 'ループへの助走')
add(430 * TAU, 1 / 430, '360° ループ！', true)
add(1800, 0, 'ネオン・ストレート')
add(900 * 1.1, -1 / 900, 'S字カーブ')
add(900 * 1.1, 1 / 900, 'S字カーブ')
add(1800, 0, 'もうひとつのループへ')
add(430 * TAU, -1 / 430, '逆回転ループ！', true)
add(800, 0, 'ラストスパート')
add(1000 * .8, 1 / 1000, 'ラストカーブ')
add(1000 * .8, -1 / 1000, 'ラストカーブ')
add(30000, 0, 'ゴールへ！')

export const COURSE_LOOPS = sections.filter(section => section.loop)
export const courseSection = (distance: number) => sections.find(section => distance < section.end) ?? sections[sections.length - 1]
export function coursePoint(distance: number, lateral = 0): CoursePoint {
  const point = pointIn(courseSection(distance), distance)
  return { x: point.x + Math.cos(point.heading) * lateral, y: point.y - Math.sin(point.heading) * lateral, heading: point.heading }
}
export type CourseSamples = { count: number; x: Float64Array; y: Float64Array; cos: Float64Array; sin: Float64Array }
export const createCourseSamples = (): CourseSamples => ({ count: 0, x: new Float64Array(0), y: new Float64Array(0), cos: new Float64Array(0), sin: new Float64Array(0) })
/** Centre line at from, from + step, ... <= to. x + cos * lateral and y - sin * lateral equal coursePoint(distance, lateral) bit for bit. */
export function sampleCourse(samples: CourseSamples, from: number, to: number, step: number) {
  let count = 0
  for (let distance = from; distance <= to; distance += step) count++
  if (samples.x.length < count) {
    const size = Math.max(count, samples.x.length * 2)
    samples.x = new Float64Array(size); samples.y = new Float64Array(size); samples.cos = new Float64Array(size); samples.sin = new Float64Array(size)
  }
  // Distances only increase, so the section cursor finds the same section as courseSection().
  let index = 0, i = 0
  for (let distance = from; distance <= to; distance += step, i++) {
    while (index < sections.length - 1 && !(distance < sections[index].end)) index++
    const point = pointIn(sections[index], distance)
    samples.x[i] = point.x; samples.y[i] = point.y; samples.cos[i] = Math.cos(point.heading); samples.sin[i] = Math.sin(point.heading)
  }
  samples.count = count
  return samples
}
export function courseCamera(distance: number, width: number, height: number, playerY = height * .38) {
  const follow = coursePoint(distance)
  const loop = COURSE_LOOPS.find(section => distance > section.start - 900 && distance < section.end + 900)
  if (!loop) return { ...follow, zoom: 1, screenX: 300, screenY: playerY }
  const blend = smooth((distance - loop.start + 900) / 900) * smooth((loop.end + 900 - distance) / 900)
  const radius = 1 / loop.bend
  const center = { x: loop.x + Math.cos(loop.heading) * radius, y: loop.y - Math.sin(loop.heading) * radius }
  const turn = Math.atan2(Math.sin(follow.heading - loop.heading), Math.cos(follow.heading - loop.heading))
  const zoom = Math.min(1, (width - 60) / 1200, (height - 280) / 1200)
  return { x: follow.x + (center.x - follow.x) * blend, y: follow.y + (center.y - follow.y) * blend,
    heading: loop.heading + turn * (1 - blend), zoom: 1 + (Math.max(.4, zoom) - 1) * blend,
    screenX: 300, screenY: playerY + (height * .57 - playerY) * blend }
}
export function projectCoursePoint(point: CoursePoint, camera: ReturnType<typeof courseCamera>) {
  const dx = point.x - camera.x, dy = point.y - camera.y
  return { x: camera.screenX + (dx * Math.cos(camera.heading) - dy * Math.sin(camera.heading)) * camera.zoom,
    y: camera.screenY + (dx * Math.sin(camera.heading) + dy * Math.cos(camera.heading)) * camera.zoom }
}
