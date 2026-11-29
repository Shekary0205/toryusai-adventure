export const MEMORY_GAMES = ['letter', 'ribbon', 'shooting', 'fireworks', 'shrine'] as const
export type MemoryGame = typeof MEMORY_GAMES[number]
export type Point = { x: number; y: number }
export const MEMORY_DAMAGE = 48
export const MEMORY_PENALTY = 24
export function chooseMemoryGame(random = Math.random): MemoryGame { return MEMORY_GAMES[Math.min(MEMORY_GAMES.length - 1, Math.max(0, Math.floor(random() * MEMORY_GAMES.length)))] }
export function heartPoint(progress: number): Point {
  const t = Math.PI + progress * Math.PI * 2
  return { x: 500 + 13 * 16 * Math.sin(t) ** 3, y: 290 - 13 * (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) }
}
export function letterBox(time: number) { return { x: 500 + Math.sin(time * .0011) * 190, y: 235 } }
export function letterFits(point: Point, box: Point) { return Math.abs(point.x - box.x) <= 90 && Math.abs(point.y - box.y) <= 45 }
export function advanceHeart(progress: number, point: Point) {
  const next = Math.min(32, progress + 1), target = heartPoint(next / 32)
  return Math.hypot(point.x - target.x, point.y - target.y) < 57 ? next : progress
}
