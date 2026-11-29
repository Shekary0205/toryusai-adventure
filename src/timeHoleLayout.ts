// Render, input and collision detection share one playfield above the controls.
export function timeHoleViewport(width: number, height: number) {
  const portrait = width < 700 && height > width
  const top = portrait ? 155 : height < 540 ? 92 : 164
  const bottom = portrait ? 112 : height < 540 ? 82 : 116
  const fieldHeight = Math.max(120, height - top - bottom)
  return { width, height: fieldHeight, top, aspect: width / fieldHeight }
}
export function dragonLength(aspect: number) { return Math.max(.22, Math.min(.39, .62 / aspect)) }
export function flightBounds(aspect: number) {
  const partyScale = dragonLength(aspect) * aspect
  // Leave room for seated riders above and Ellie's dangling feet below the dragon.
  return { minX: dragonLength(aspect) + .025, maxX: .72, minY: Math.max(.11, partyScale * .21), maxY: Math.min(.82, .98 - partyScale * .44) }
}
export function playerHitPoint(player: { x: number; y: number }, aspect: number) {
  return { x: player.x - dragonLength(aspect) * .17, y: player.y + .01 }
}
