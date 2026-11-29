import {
  fireworkGauge,
  shootingTargets,
  SHRINE_SEALS,
  type FestivalMemoryKind,
} from "./festivalMemoryRules"
import type { Point } from "./utsuroSecondRules"
export type FestivalAction = {
  time: number
  point: Point
  hit: boolean
  index: number
}
export type FestivalState = {
  time: number
  started: boolean
  result: boolean | null
  resultTime: number
  progress: number
  attempts: number
  hits: number[]
  actions: FestivalAction[]
  point: Point
  dragging: boolean
  pointer: number
  spawnTime: number
  lastAction: number
  feedback: string
}
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const noise = (n: number) => {
  const x = Math.sin(n * 73.17 + 31.9) * 4375.83
  return x - Math.floor(x)
}
// Gradients resolve against the transform at fill time, so identical inputs reuse the previous draw's object.
const gradientFrames = new WeakMap<
  CanvasRenderingContext2D,
  Map<string, CanvasGradient>[]
>()
// Scenery that never moves is painted once per game (and result) into a layer with room for the hit shake,
// then stamped each frame instead of redrawing its gradients and dozens of shapes.
const SHAKE_MARGIN = 16
function plainGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, "#00000000")
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
function strokeLine(ctx: CanvasRenderingContext2D, points: Point[], color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
  ctx.stroke()
}
function paintScenery(ctx: CanvasRenderingContext2D, kind: FestivalMemoryKind, won: boolean) {
  if (kind === "shooting") {
    plainGlow(ctx, 500, 300, 650, "#9d455877")
    // Weathered shooting gallery, lanterns, and the shelf behind the targets.
    ctx.fillStyle = "#281722"
    ctx.fillRect(60, 150, 880, 405)
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = i % 2 ? "#c2646b" : "#f1c194"
      ctx.fillRect(60 + i * 80, 70, 80, 85)
      ctx.beginPath()
      ctx.arc(100 + i * 80, 155, 40, 0, Math.PI)
      ctx.fill()
    }
    ctx.fillStyle = "#57352d"
    ctx.fillRect(60, 435, 880, 25)
    ctx.fillStyle = "#c58b64"
    ctx.fillRect(50, 430, 900, 12)
    for (const x of [100, 900]) {
      ctx.fillStyle = "#d88162"
      ctx.beginPath()
      ctx.ellipse(x, 239, 24, 43, 0, 0, Math.PI * 2)
      ctx.fill()
      plainGlow(ctx, x, 239, 80, "#f2b06b44")
      strokeLine(
        ctx,
        [
          { x, y: 155 },
          { x, y: 195 },
        ],
        "#d5bb8a",
        3,
      )
    }
  } else if (kind === "fireworks") {
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 4 ? "#e8d8f577" : "#f4dca9bb"
      ctx.fillRect(noise(i) * 1000, noise(i + 80) * 490, 2, 2)
    }
    plainGlow(ctx, 500, 540, 400, "#49355b77")
    ctx.fillStyle = "#111726"
    ctx.beginPath()
    ctx.moveTo(0, 515)
    for (let x = 0; x <= 1000; x += 50) ctx.lineTo(x, 485 + noise(x) * 45)
    ctx.lineTo(1000, 600)
    ctx.lineTo(0, 600)
    ctx.fill()
  } else {
    plainGlow(ctx, 500, 340, 380, won ? "#90edc466" : "#478b7b44")
    // Leaning, cracked timbers; the broken roof remains visible behind the seals.
    for (let i = 0; i < 14; i++) {
      const x = noise(i) * 1000
      strokeLine(
        ctx,
        [
          { x, y: 600 },
          { x: x + noise(i + 7) * 65 - 32, y: 80 },
        ],
        "#12292a",
        10 + noise(i + 9) * 20,
      )
    }
    const wood = (points: Point[], width: number) => {
      strokeLine(ctx, points, "#352e2b", width + 10)
      strokeLine(ctx, points, "#766653", width)
      strokeLine(
        ctx,
        points.map((p) => ({ x: p.x - 6, y: p.y })),
        "#a08d69",
        3,
      )
    }
    wood(
      [
        { x: 280, y: 575 },
        { x: 310, y: 135 },
      ],
      40,
    )
    wood(
      [
        { x: 725, y: 575 },
        { x: 690, y: 135 },
      ],
      40,
    )
    wood(
      [
        { x: 220, y: 225 },
        { x: 780, y: 214 },
      ],
      28,
    )
    wood(
      [
        { x: 170, y: 120 },
        { x: 405, y: 143 },
        { x: 450, y: 134 },
      ],
      38,
    )
    wood(
      [
        { x: 476, y: 137 },
        { x: 830, y: 113 },
      ],
      38,
    )
    wood(
      [
        { x: 240, y: 164 },
        { x: 760, y: 159 },
      ],
      22,
    )
    for (let i = 0; i < 12; i++) {
      const x = i % 2 ? 698 : 300,
        y = 245 + i * 23
      strokeLine(
        ctx,
        [
          { x, y },
          { x: x + 12, y: y + 15 },
          { x: x - 3, y: y + 38 },
        ],
        "#292924",
        2,
      )
    }
    ctx.strokeStyle = "#798667"
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(275, 208)
    ctx.quadraticCurveTo(500, 308, 731, 206)
    ctx.stroke()
    for (let i = 0; i < 5; i++) {
      const x = 335 + i * 82,
        y = 231 + Math.sin((i / 4) * Math.PI) * 29
      strokeLine(
        ctx,
        [
          { x, y },
          { x: x - 10, y: y + 21 },
          { x: x + 8, y: y + 35 },
          { x: x - 8, y: y + 54 },
        ],
        "#b5b6a0",
        7,
      )
    }
  }
}
const sceneries = new WeakMap<
  CanvasRenderingContext2D,
  { key: string; canvas: HTMLCanvasElement }
>()
function drawScenery(ctx: CanvasRenderingContext2D, kind: FestivalMemoryKind, won: boolean) {
  const key = `${kind},${won}`
  let layer = sceneries.get(ctx)
  if (layer?.key !== key) {
    const canvas = layer?.canvas ?? document.createElement("canvas")
    canvas.width = 1000 + SHAKE_MARGIN * 2
    canvas.height = 700 + SHAKE_MARGIN * 2
    const c = canvas.getContext("2d")!
    c.translate(SHAKE_MARGIN, SHAKE_MARGIN)
    paintScenery(c, kind, won)
    sceneries.set(ctx, (layer = { key, canvas }))
  }
  ctx.drawImage(layer.canvas, -SHAKE_MARGIN, -SHAKE_MARGIN)
}

// Moving glows stamp a pre-drawn falloff per colour (the same gradient) instead of a new gradient per frame.
const glowSprites = new Map<string, HTMLCanvasElement>()
function glowSprite(color: string) {
  let sprite = glowSprites.get(color)
  if (!sprite) {
    sprite = document.createElement("canvas")
    sprite.width = sprite.height = 128
    plainGlow(sprite.getContext("2d")!, 64, 64, 64, color)
    glowSprites.set(color, sprite)
  }
  return sprite
}

// The talisman's glow is the shadow of its shape (shadowBlur 22), painted once off to one side.
let talisman: { canvas: HTMLCanvasElement; x: number; y: number } | null = null
function talismanPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.moveTo(-29, -55)
  ctx.quadraticCurveTo(38, -48, 29, 55)
  ctx.lineTo(-29, 55)
  ctx.closePath()
}
function talismanHalo() {
  if (!talisman) {
    const pad = 44,
      canvas = document.createElement("canvas")
    canvas.width = 60 + pad * 2
    canvas.height = 110 + pad * 2
    const c = canvas.getContext("2d")!,
      x = 29 + pad,
      y = 55 + pad
    // Only the shadow, offset back by the same distance, lands on the canvas.
    c.shadowColor = "#bcebd5"
    c.shadowBlur = 22
    c.shadowOffsetX = 2000
    c.translate(x - 2000, y)
    c.fillStyle = "#f9e7b9"
    talismanPath(c)
    c.fill()
    talisman = { canvas, x, y }
  }
  return talisman
}

export default function drawFestivalMemory(
  ctx: CanvasRenderingContext2D,
  kind: FestivalMemoryKind,
  s: FestivalState,
  reduced: boolean,
) {
  const t = s.time,
    resultAge = (t - s.resultTime) / 1000
  const frames: Map<string, CanvasGradient>[] = [
    new Map(),
    gradientFrames.get(ctx)?.[0] ?? new Map(),
  ]
  gradientFrames.set(ctx, frames)
  const glow = (
    x: number,
    y: number,
    r: number,
    color: string,
    alpha = 1,
    moving = false,
  ) => {
    if (r <= 0 || alpha <= 0) return
    ctx.save()
    ctx.globalAlpha = clamp(alpha)
    if (moving) ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2)
    else {
      const key = `${x},${y},${r},${color}`
      let g = frames[0].get(key) ?? frames[1].get(key)
      if (!g) {
        g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, color)
        g.addColorStop(1, "#00000000")
      }
      frames[0].set(key, g)
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.restore()
  }
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color = "#ffe8c8",
  ) => {
    ctx.fillStyle = color
    ctx.font = `bold ${size}px serif`
    ctx.textAlign = "center"
    ctx.fillText(value, x, y)
  }
  const line = (points: Point[], color: string, width: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.stroke()
  }
  const ring = (p: Point, r: number, color: string, alpha: number) => {
    ctx.save()
    ctx.globalAlpha = clamp(alpha)
    ctx.strokeStyle = color
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.max(1, r), 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  ctx.clearRect(0, 0, 1000, 700)
  ctx.fillStyle =
    kind === "shrine" ? "#071619" : kind === "shooting" ? "#21101c" : "#090e25"
  ctx.fillRect(0, 0, 1000, 700)
  ctx.save()
  const shake = 1 - clamp((t - s.lastAction) / 350)
  if (!reduced && shake > 0)
    ctx.translate(
      Math.sin(t * 0.09) * 7 * shake,
      Math.cos(t * 0.07) * 4 * shake,
    )
  if (kind === "shooting") {
    drawScenery(ctx, kind, s.result === true)
    shootingTargets(t).forEach((p, i) => {
      const action = s.actions.find((a) => a.hit && a.index === i),
        age = action ? (t - action.time) / 1000 : 0
      if (action && age > 1.1) return
      ctx.save()
      ctx.translate(p.x, p.y)
      if (action) {
        ctx.globalAlpha = 1 - clamp(age / 1.1)
        ctx.translate(age * 70, age * age * 170)
        ctx.rotate(reduced ? 0 : age * 2.4 * (i % 2 ? 1 : -1))
      }
      ctx.fillStyle = "#79523f"
      ctx.fillRect(-6, 30, 12, 135)
      for (const [radius, color] of [
        [65, "#ecd7ae"],
        [50, "#b94059"],
        [32, "#eeddbb"],
        [15, "#ba3856"],
      ] as const) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(0, 0, radius, 0, Math.PI * 2)
        ctx.fill()
      }
      text(String(i + 1), 0, -82, 23)
      ctx.restore()
    })
    // Cork rifle follows the aim, with a brief visible recoil.
    ctx.save()
    ctx.translate(500, 655)
    ctx.rotate(Math.atan2(s.point.y - 655, s.point.x - 500) + Math.PI / 2)
    ctx.translate(0, shake * 13)
    ctx.fillStyle = "#7b4536"
    ctx.fillRect(-19, -75, 38, 95)
    ctx.fillStyle = "#b5a68a"
    ctx.fillRect(-9, -137, 18, 90)
    ctx.fillStyle = "#e8c892"
    ctx.fillRect(-6, -146, 12, 13)
    ctx.restore()
    s.actions.forEach((a) => {
      const age = (t - a.time) / 1000
      if (age > 1.15) return
      const travel = clamp(age / 0.13),
        cork = {
          x: 500 + (a.point.x - 500) * travel,
          y: 520 + (a.point.y - 520) * travel,
        }
      if (age < 0.2) {
        line([{ x: 500, y: 520 }, cork], "#fff0b7", 5)
        glow(cork.x, cork.y, 33, "#ffdc8bee", 1, true)
      }
      if (age > 0.12) {
        ring(
          a.point,
          (age - 0.12) * 170,
          a.hit ? "#ffda93" : "#bc86b5",
          1 - age,
        )
        for (let i = 0; i < 14; i++) {
          const ang = i * 2.399,
            d = (age - 0.12) * (110 + (i % 4) * 60)
          ctx.save()
          ctx.globalAlpha = 1 - clamp(age)
          ctx.fillStyle = a.hit ? "#ffdda2" : "#bd91bd"
          ctx.translate(
            a.point.x + Math.cos(ang) * d,
            a.point.y + Math.sin(ang) * d + age * age * 75,
          )
          ctx.rotate(ang + age)
          ctx.fillRect(-4, -4, 8, 15)
          ctx.restore()
        }
      }
    })
    if (s.result === null) {
      ring(s.point, 24, "#fff3bd", 0.85)
      line(
        [
          { x: s.point.x - 35, y: s.point.y },
          { x: s.point.x + 35, y: s.point.y },
        ],
        "#fff3bd",
        2,
      )
      line(
        [
          { x: s.point.x, y: s.point.y - 35 },
          { x: s.point.x, y: s.point.y + 35 },
        ],
        "#fff3bd",
        2,
      )
    }
    text(`残り ${5 - s.attempts} 発`, 500, 605, 25)
    if (s.result === true) {
      glow(500, 300, 450, "#ffcd7955", 1 - clamp(resultAge / 2.5))
      for (let i = 0; i < 3; i++)
        ring(
          { x: 500, y: 300 },
          (resultAge - i * 0.15) * 320,
          "#ffe0a2",
          1 - resultAge / 2.5,
        )
    }
  } else if (kind === "fireworks") {
    drawScenery(ctx, kind, s.result === true)
    s.actions.forEach((a) => {
      const age = (t - a.time) / 1000
      if (!a.hit) {
        if (age < 0.7) {
          glow(500, 530, 70, "#c8885155", 1 - age)
          text("しゅう……", 500, 460 - age * 25, 22, "#cbb59c")
        }
        return
      }
      const dest = {
          x: 250 + (a.index % 3) * 250,
          y: 160 + (a.index % 2) * 95,
        },
        colors = ["#ffb87e", "#b3b3ff", "#99ebd6"],
        color = colors[a.index % 3]
      if (age < 0.85) {
        const p = clamp(age / 0.85),
          rocket = { x: 500 + (dest.x - 500) * p, y: 535 - (535 - dest.y) * p }
        line(
          [{ x: rocket.x - (dest.x - 500) * 0.06, y: rocket.y + 45 }, rocket],
          color,
          4,
        )
        glow(rocket.x, rocket.y, 24, color, 1, true)
        for (let i = 0; i < 9; i++)
          glow(
            rocket.x + Math.sin(i * 5 + age * 20) * 7,
            rocket.y + i * 8,
            3,
            color,
            1 - i / 10,
            true,
          )
      } else if (age < 3.8) {
        const burst = age - 0.85,
          count = reduced ? 28 : 88
        for (let i = 0; i < count; i++) {
          const angle = (i * Math.PI * 2) / count,
            speed = 120 + noise(i + a.index * 100) * 115,
            d = speed * (1 - Math.exp(-burst * 1.5)),
            gravity = burst * burst * 42
          const p = {
            x: dest.x + Math.cos(angle) * d,
            y: dest.y + Math.sin(angle) * d + gravity,
          }
          ctx.save()
          ctx.globalAlpha = clamp(1 - burst / 3)
          line(
            [
              {
                x: p.x - Math.cos(angle) * 14,
                y: p.y - Math.sin(angle) * 14 - 9,
              },
              p,
            ],
            color,
            2 + noise(i) * 2,
          )
          ctx.fillStyle = "#fff1d4"
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4)
          ctx.restore()
        }
        glow(dest.x, dest.y, 240, color, Math.max(0, 0.32 - burst * 0.25))
        ring(dest, burst * 270, color, 0.6 - burst)
      }
    })
    for (const x of [400, 500, 600]) {
      ctx.fillStyle = "#624650"
      ctx.fillRect(x - 20, 495, 40, 68)
      ctx.fillStyle = "#d09b87"
      ctx.fillRect(x - 24, 491, 48, 10)
    }
    ctx.fillStyle = "#261b34"
    ctx.fillRect(160, 600, 680, 40)
    ctx.fillStyle = "#e5bb69"
    ctx.fillRect(160 + 680 * 0.37, 600, 680 * 0.26, 40)
    const x = 160 + fireworkGauge(t) * 680
    ctx.fillStyle = "#fff4d5"
    ctx.fillRect(x - 5, 589, 10, 62)
    glow(x, 620, 22, "#ffd99277", 1, true)
    text("金色の帯で点火", 500, 684, 22)
  } else {
    drawScenery(ctx, kind, s.result === true)
    // Ground fog travels slowly; reduced motion keeps it still.
    for (let i = 0; i < 6; i++)
      glow(
        100 + i * 185 + (reduced ? 0 : Math.sin(t * 0.0005 + i) * 30),
        570,
        145,
        "#6c96941b",
        1,
        true,
      )
    SHRINE_SEALS.forEach((p, i) => {
      const placed = i < s.progress,
        active = i === s.progress
      if (placed) {
        ctx.fillStyle = "#fae8bb"
        ctx.fillRect(p.x - 27, p.y - 47, 54, 94)
        ctx.strokeStyle = "#b77459"
        ctx.lineWidth = 3
        ctx.strokeRect(p.x - 22, p.y - 42, 44, 84)
        text(p.mark, p.x, p.y + 12, 33, "#6d3445")
        glow(p.x, p.y, 100, "#c4f3c244", 1)
      } else {
        ring(p, 52, active ? "#e6dab0" : "#7a9f95", active ? 0.85 : 0.4)
        text(p.mark, p.x, p.y + 12, 33, active ? "#eee2b9" : "#6c988d")
      }
    })
    if (s.progress < 3) {
      const p = s.point,
        age = (t - s.spawnTime) / 1050,
        angle = reduced
          ? 0
          : s.dragging
            ? Math.sin(t * 0.01) * 0.05
            : Math.sin(t * 0.006) * 0.11
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(angle)
      ctx.globalAlpha = clamp(age * 3 + 0.1)
      const halo = talismanHalo()
      ctx.drawImage(halo.canvas, -halo.x, -halo.y)
      ctx.fillStyle = "#f9e7b9"
      talismanPath(ctx)
      ctx.fill()
      ctx.strokeStyle = "#a25c54"
      ctx.lineWidth = 3
      ctx.strokeRect(-22, -47, 44, 92)
      text(SHRINE_SEALS[s.progress].mark, 0, 12, 33, "#733b44")
      ctx.restore()
    }
    s.actions.forEach((a) => {
      const age = (t - a.time) / 1000
      if (age < 1)
        ring(a.point, 35 + age * 135, a.hit ? "#deefb5" : "#bc718e", 1 - age)
    })
    if (s.result === true) {
      const p = clamp(resultAge / 0.8)
      ctx.save()
      ctx.globalAlpha = p
      line(
        [SHRINE_SEALS[0], SHRINE_SEALS[1], SHRINE_SEALS[2], SHRINE_SEALS[0]],
        "#def7b2",
        5,
      )
      for (let i = 0; i < 3; i++)
        ring(
          { x: 500, y: 290 },
          Math.max(0, resultAge - i * 0.2) * 290,
          "#b1ebd2",
          1 - resultAge / 3,
        )
      for (let i = 0; i < 30; i++) {
        const a = i * 2.399,
          r = 70 + resultAge * 170
        glow(
          500 + Math.cos(a) * r,
          290 + Math.sin(a) * r,
          4,
          "#d7ffc8",
          1 - resultAge / 3,
          true,
        )
      }
      ctx.restore()
      text("封", 500, 365, 70, "#e6f9c9")
    }
  }
  if (s.result === false) {
    const p = clamp(resultAge / 0.5)
    glow(500, 330, 520, "#ad386766", p * 0.7)
    if (resultAge < 1.4)
      for (let i = 0; i < 8; i++) {
        const x = 90 + i * 120
        line(
          [
            { x, y: 0 },
            { x: x + 30, y: 200 },
            { x: x - 20, y: 390 },
            { x: x + 10, y: 700 },
          ],
          "#bb789d88",
          3,
        )
      }
  }
  ctx.restore()
}
