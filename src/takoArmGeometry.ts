export type ArmPoint = { x: number; y: number }
export type ArmRect = ArmPoint & { width: number; height: number }
type ArmSample = ArmPoint & { distance: number; radius: number; nx: number; ny: number }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }
const coord = (n: number) => n.toFixed(2)

function cubic(a: ArmPoint, b: ArmPoint, c: ArmPoint, d: ArmPoint, t: number): ArmPoint {
  const u = 1 - t
  return { x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * d.x,
    y: u ** 3 * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t ** 3 * d.y }
}

function ribbon(samples: ArmSample[], offset = 0, width = 1) {
  const edge = (s: ArmSample, direction: number) => `${coord(s.x + s.nx * s.radius * (offset + direction * width))},${coord(s.y + s.ny * s.radius * (offset + direction * width))}`
  const start = samples[0]
  const cap = `${coord(start.x - start.ny * start.radius * width * 1.5)},${coord(start.y + start.nx * start.radius * width * 1.5)}`
  return `M${samples.map(s => edge(s, 1)).join('L')}L${[...samples].reverse().map(s => edge(s, -1)).join('L')}Q${cap} ${edge(start, 1)}Z`
}

// 長さに沿って先端が進むため、伸長中も吸盤の間隔と足の太さが保たれる。
export function takoArmGeometry(source: ArmPoint, bar: ArmRect, side: -1 | 1, progress: number, beat: number) {
  const cy = bar.y + bar.height / 2 + side * 5
  const edge = side === -1 ? bar.x - 10 : bar.x + bar.width + 10
  const far = edge + side * Math.min(40, bar.width * .12)
  const end = side === -1 ? bar.x + bar.width + 16 : bar.x - 16
  const elbow = { x: far, y: cy - 48 }
  const landing = { x: edge, y: cy }
  const curves: [ArmPoint, ArmPoint, ArmPoint, ArmPoint][] = [
    [source, { x: source.x + side * 65, y: source.y + 45 }, { x: far, y: cy - 115 }, elbow],
    [elbow, { x: far, y: cy - 10 }, { x: edge + side * 28, y: cy }, landing],
    [landing, { x: mix(edge, end, .33), y: cy - side * 3 }, { x: mix(edge, end, .73), y: cy + side * 3 }, { x: end, y: cy }],
  ]
  const points: ArmPoint[] = []
  curves.forEach((curve, section) => {
    for (let i = section ? 1 : 0; i <= 32; i++) {
      const t = i / 32
      const p = cubic(...curve, t)
      const phase = (Number.isFinite(beat) ? beat : 0) * Math.PI + side * 1.8
      const wave = section === 2 ? Math.sin(phase + t * 5) * 3 * Math.sin(Math.PI * t) : Math.sin(phase + (section + t) * 4) * 7 * Math.sin(Math.PI * t)
      points.push({ x: p.x + (section === 2 ? 0 : wave * .45), y: p.y + wave })
    }
  })
  const distances = [0]
  for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y))
  const length = distances[distances.length - 1]
  const reach = length * clamp(progress)
  const visible = points.filter((_, i) => distances[i] <= reach)
  const visibleDistances = distances.slice(0, visible.length)
  if (visible.length > 0 && visible.length < points.length) {
    const i = visible.length - 1
    const t = (reach - distances[i]) / (distances[i + 1] - distances[i])
    visible.push({ x: mix(points[i].x, points[i + 1].x, t), y: mix(points[i].y, points[i + 1].y, t) })
    visibleDistances.push(reach)
  }
  if (visible.length < 2) return { outline: '', underside: '', highlight: '', cups: [], reach, length }
  const samples: ArmSample[] = visible.map((p, i) => {
    const a = visible[Math.max(0, i - 1)], b = visible[Math.min(visible.length - 1, i + 1)]
    const norm = Math.max(.01, Math.hypot(b.x - a.x, b.y - a.y))
    const radius = Math.max(23, bar.height * .66) * (.58 + .42 * smooth(visibleDistances[i] / length * 2)) * Math.sqrt(clamp((reach - visibleDistances[i]) / 55))
    return { ...p, distance: visibleDistances[i], radius, nx: -(b.y - a.y) / norm, ny: (b.x - a.x) / norm }
  })
  const cups = []
  for (let d = 24; d < reach - 17; d += 22) {
    const index = samples.findIndex(p => p.distance >= d)
    if (index < 1) break
    const a = samples[index - 1], b = samples[index]
    const t = (d - a.distance) / Math.max(.01, b.distance - a.distance)
    const s = { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), nx: mix(a.nx, b.nx, t), ny: mix(a.ny, b.ny, t), radius: mix(a.radius, b.radius, t) }
    cups.push({ x: s.x - s.nx * s.radius * .48, y: s.y - s.ny * s.radius * .48,
      angle: Math.atan2(-s.nx, s.ny) * 180 / Math.PI, scale: Math.min(1.15, s.radius / 23) })
  }
  return { outline: ribbon(samples), underside: ribbon(samples, -.43, .34),
    highlight: `M${samples.map(s => `${coord(s.x + s.nx * s.radius * .62)},${coord(s.y + s.ny * s.radius * .62)}`).join('L')}`,
    cups, reach, length }
}
