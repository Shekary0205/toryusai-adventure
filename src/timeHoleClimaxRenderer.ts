import { TIME_HOLE_RIFT_GAP, TIME_HOLE_RIFT_WARNING, enemyRadius, type TimeHoleEnemy, type TimeHoleGame } from './timeHoleRules'

const TAU = Math.PI * 2
// Soft lights are stamped from one small radial-gradient sprite per colour instead of shading a new gradient per call.
// Every stop shares the colour's RGB, so the scaled sprite matches a fresh gradient of any radius.
const radialSprites = new Map<string, HTMLCanvasElement>()
export function radialSprite(color: string, midStop: boolean) {
  const key = `${color}${midStop ? '+' : ''}`
  let sprite = radialSprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas'); sprite.width = sprite.height = 128
    const c = sprite.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, color); if (midStop) g.addColorStop(.3, `${color}88`); g.addColorStop(1, `${color.slice(0, 7)}00`)
    c.fillStyle = g; c.fillRect(0, 0, 128, 128); radialSprites.set(key, sprite)
  }
  return sprite
}
export function releaseRadialSprites() { for (const sprite of radialSprites.values()) sprite.width = sprite.height = 0; radialSprites.clear() }
function light(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, opacity: number) {
  if (!(r > 0)) return
  const alpha = ctx.globalAlpha; ctx.globalAlpha = alpha * opacity
  ctx.drawImage(radialSprite(color, true), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = alpha
}
function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, angle = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, TAU)
}

/** The solid central body follows the hit radius; wings and trails remain translucent. */
export function drawClimaxEnemy(ctx: CanvasRenderingContext2D, enemy: TimeHoleEnemy, w: number, h: number, reduced: boolean) {
  const r = enemyRadius(enemy) * h, x = enemy.x * w, y = enemy.y * h
  if (x < -r * 5 || x > w + r * 5) return
  const t = reduced ? enemy.seed : enemy.age + enemy.seed
  ctx.save(); ctx.translate(x, y)
  if (enemy.kind === 'hunter') {
    const flap = Math.sin(t * 5.2) * .18, bank = Math.cos(t * 3) * .09
    ctx.rotate(bank)
    light(ctx, r * .4, 0, r * 3.5, '#e06c8a', .24)
    // Three ribbons trail the creature, with a travelling wave instead of rigid rotation.
    for (let i = -1; i <= 1; i++) {
      const trail = ctx.createLinearGradient(0, 0, r * 5, 0)
      trail.addColorStop(0, '#ffab8666'); trail.addColorStop(1, '#9d386700')
      ctx.strokeStyle = trail; ctx.lineWidth = r * (.13 - Math.abs(i) * .025)
      ctx.beginPath(); ctx.moveTo(r * .4, i * r * .28)
      ctx.bezierCurveTo(r * 2, i * r + Math.sin(t * 4 + i) * r * .5, r * 3, i * r * .4, r * 5, Math.sin(t * 2 + i) * r)
      ctx.stroke()
    }
    // Paired membrane wings, jointed spars and layered feather tips.
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(1, side)
      const span = r * (1.8 + flap)
      const wing = ctx.createLinearGradient(-r * .4, 0, r, span)
      wing.addColorStop(0, '#ce7a91cc'); wing.addColorStop(.38, '#683856c4'); wing.addColorStop(1, '#181c3899')
      ctx.beginPath(); ctx.moveTo(-r * .55, -r * .12)
      ctx.bezierCurveTo(-r * .25, -span * .7, r * .45, -span, r * 1.9, -span * 1.15)
      ctx.bezierCurveTo(r * 1.3, -span * .7, r * 1.2, -span * .3, r * 1.55, -span * .22)
      ctx.quadraticCurveTo(r * .65, -r * .2, r * .6, r * .24); ctx.closePath()
      ctx.fillStyle = wing; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = '#ffb7a890'; ctx.stroke()
      for (let k = 0; k < 4; k++) {
        const endX = r * (1.85 - k * .2), endY = -span * (1.12 - k * .23)
        ctx.beginPath(); ctx.moveTo(-r * .3, 0)
        ctx.quadraticCurveTo(r * (.15 + k * .15), -span * .3, endX, endY)
        ctx.strokeStyle = k === 0 ? '#ffe0b4b3' : '#e595a352'; ctx.lineWidth = k === 0 ? 1.5 : .8; ctx.stroke()
        ctx.beginPath(); ctx.moveTo(endX, endY); ctx.lineTo(endX + r * .33, endY - r * .16); ctx.lineTo(endX - r * .14, endY + r * .27)
        ctx.fillStyle = '#d6a2a377'; ctx.fill()
      }
      ctx.restore()
    }
    const body = ctx.createRadialGradient(-r * .35, -r * .32, r * .05, 0, 0, r * 1.1)
    body.addColorStop(0, '#d3a5b3'); body.addColorStop(.42, '#763c61'); body.addColorStop(1, '#17152b')
    ctx.beginPath(); ctx.moveTo(-r * 1.05, 0)
    ctx.bezierCurveTo(-r * .35, -r * .92, r * .6, -r * .65, r * .98, 0)
    ctx.bezierCurveTo(r * .6, r * .65, -r * .35, r * .92, -r * 1.05, 0)
    ctx.fillStyle = enemy.flash > 0 ? '#ffeade' : body; ctx.fill(); ctx.strokeStyle = '#eeadbcaa'; ctx.lineWidth = 1; ctx.stroke()
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(r * (-.25 + i * .23), -r * .38)
      ctx.quadraticCurveTo(r * (-.7 + i * .25), 0, r * (-.25 + i * .23), r * .38)
      ctx.strokeStyle = '#f5c6b54d'; ctx.stroke()
    }
    light(ctx, -r * .57, -r * .02, r * .9, '#ff9f70', .6)
    ellipse(ctx, -r * .57, -r * .02, r * .3, r * .12, -.12)
    ctx.fillStyle = '#fff2c7'; ctx.fill()
    ellipse(ctx, -r * .6, -r * .02, r * .05, r * .11); ctx.fillStyle = '#692d42'; ctx.fill()
  } else {
    const charge = Math.max(0, 1 - enemy.fireIn / .8)
    light(ctx, 0, 0, r * (3 + charge), '#67d7ff', .2 + charge * .13)
    // A six-limbed sentry: separate elbow and wrist bends make the orbit feel organic.
    for (let i = 0; i < 6; i++) {
      const angle = i * TAU / 6 + t * .18
      ctx.save(); ctx.rotate(angle)
      const reach = r * (1.75 + Math.sin(t * 2 + i) * .18)
      ctx.beginPath(); ctx.moveTo(r * .55, 0)
      ctx.bezierCurveTo(r * 1.25, -r * .6, reach, -r * .6, reach + r * .26, r * .35)
      ctx.strokeStyle = '#182d49'; ctx.lineWidth = r * .17; ctx.stroke()
      ctx.strokeStyle = '#86d7e39c'; ctx.lineWidth = 1.15; ctx.stroke()
      ellipse(ctx, reach, 0, r * .13, r * .25, -.5); ctx.fillStyle = '#b8ebf1'; ctx.fill()
      ctx.beginPath(); ctx.moveTo(reach + r * .26, r * .35); ctx.lineTo(reach + r * .48, r * .63)
      ctx.strokeStyle = '#dcfaff'; ctx.lineWidth = 1.5; ctx.stroke()
      ctx.restore()
    }
    ctx.save(); ctx.rotate(-t * .25); ctx.strokeStyle = '#8ce0ff59'; ctx.lineWidth = 1
    ellipse(ctx, 0, 0, r * 1.35, r * .87, -.35); ctx.stroke()
    ctx.setLineDash([r * .16, r * .13]); ellipse(ctx, 0, 0, r * 1.53, r * 1.53); ctx.stroke(); ctx.setLineDash([]); ctx.restore()
    const shell = ctx.createRadialGradient(-r * .3, -r * .4, 0, 0, 0, r)
    shell.addColorStop(0, '#bde9ed'); shell.addColorStop(.25, '#508ba7'); shell.addColorStop(.6, '#233b63'); shell.addColorStop(1, '#10162e')
    ellipse(ctx, 0, 0, r * .96, r * .92)
    ctx.fillStyle = enemy.flash > 0 ? '#f1ffff' : shell; ctx.fill(); ctx.strokeStyle = '#caefff'; ctx.lineWidth = 1.5; ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + t * .12
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .87, Math.sin(a) * r * .84)
      ctx.quadraticCurveTo(Math.cos(a + .3) * r * .65, Math.sin(a + .3) * r * .65, Math.cos(a + .8) * r * .42, Math.sin(a + .8) * r * .42)
      ctx.strokeStyle = '#a3e7ff91'; ctx.lineWidth = 1.2; ctx.stroke()
    }
    ellipse(ctx, -r * .13, 0, r * .48, r * .48); ctx.fillStyle = '#060f22'; ctx.fill()
    light(ctx, -r * .13, 0, r * (.75 + charge), charge ? '#ffe2a4' : '#68d9ff', .75)
    ellipse(ctx, -r * .16, 0, r * (.21 + charge * .12), r * .32)
    ctx.fillStyle = charge ? '#fff3c4' : '#ddffff'; ctx.fill()
    ellipse(ctx, -r * .19, 0, r * .065, r * .24); ctx.fillStyle = '#122338'; ctx.fill()
    // Three converging motes preview the exact fan attack, without additional strobing.
    if (charge > 0) for (const a of [-.24, 0, .24]) {
      const distance = r * (2 - charge)
      light(ctx, -Math.cos(a) * distance, Math.sin(a) * distance, r * .24, '#ffe6a3', charge)
    }
  }
  ctx.restore()
}

/** Light, debris and membrane live outside the fixed safe aperture. */
export function drawTimeRift(ctx: CanvasRenderingContext2D, game: TimeHoleGame, w: number, h: number, reduced: boolean) {
  const rift = game.rift
  if (!rift) return
  const warning = rift.age < TIME_HOLE_RIFT_WARNING
  const t = reduced ? 0 : rift.age
  const opening = Math.min(1, rift.age / TIME_HOLE_RIFT_WARNING)
  const x = (warning ? Math.min(.97, rift.x) : rift.x) * w
  const top = (rift.gapY - TIME_HOLE_RIFT_GAP) * h, bottom = (rift.gapY + TIME_HOLE_RIFT_GAP) * h
  const thickness = Math.max(8, h * .035) * (warning ? .25 + opening * .4 : 1)
  ctx.save()
  // A dim aurora behind the tear establishes depth without covering the playfield.
  for (const [from, to] of [[0, top], [bottom, h]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(-50, from, w + 100, to - from); ctx.clip()
    const atmosphere = ctx.createLinearGradient(x - h * .28, 0, x + h * .2, 0)
    atmosphere.addColorStop(0, '#20182b00'); atmosphere.addColorStop(.5, '#a06bda30'); atmosphere.addColorStop(.8, '#4d63852a'); atmosphere.addColorStop(1, '#10203700')
    ctx.fillStyle = atmosphere; ctx.fillRect(x - h * .28, from, h * .48, to - from)
    // Torn glass plates fan away from a dark central seam.
    for (let i = 0; i < 13; i++) {
      const y = from + (to - from) * i / 12
      const bend = Math.sin(i * 2.4 + t * 1.6) * thickness * .2
      const reach = thickness * (1.5 + (i * 7 % 5) * .65)
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(x + bend, y - 14)
        ctx.lineTo(x + side * reach, y - 28 - i % 3 * 7)
        ctx.lineTo(x + side * reach * .67, y + 13)
        ctx.lineTo(x - side * thickness * .2, y + 25); ctx.closePath()
        const shard = ctx.createLinearGradient(x, y, x + side * reach, y)
        shard.addColorStop(0, warning ? '#ac83dc22' : '#c6acff80'); shard.addColorStop(.35, '#4c437d99'); shard.addColorStop(1, '#1a213c00')
        ctx.fillStyle = shard; ctx.fill(); ctx.strokeStyle = '#c0b6e82c'; ctx.lineWidth = .8; ctx.stroke()
      }
    }
    // Continuous plasma strands. Slow waves avoid random frame-to-frame flashing.
    for (let strand = 0; strand < 4; strand++) {
      ctx.beginPath()
      for (let py = from - 8; py < to + 10; py += 7) {
        const offset = Math.sin(py * .045 + t * 2.3 + strand) * thickness * .33 + Math.sin(py * .095 - t * 1.7) * thickness * .12
        const sx = x + offset + (strand - 1.5) * thickness * .28
        if (py === from - 8) ctx.moveTo(sx, py); else ctx.lineTo(sx, py)
      }
      ctx.strokeStyle = strand === 0 ? '#0a0c22' : strand === 3 ? '#f7e3ff' : '#ae8bdb88'
      ctx.lineWidth = strand === 0 ? thickness : strand === 3 ? 1.3 : thickness * .4
      ctx.globalAlpha = warning ? .3 + opening * .5 : 1; ctx.stroke()
    }
    ctx.globalAlpha = 1
    if (!reduced) for (let i = 0; i < 18; i++) {
      const phase = (t * .35 + i * .137) % 1, side = i % 2 ? 1 : -1
      const px = x + side * phase * h * .19, py = from + (to - from) * ((i * .317) % 1)
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (warning ? .25 : .65)
      ctx.fillStyle = i % 3 ? '#d5b7ff' : '#eaffff'
      ctx.save(); ctx.translate(px, py - phase * 14); ctx.rotate(i + t * .3)
      ctx.fillRect(-1, -1, 2 + i % 3, 2 + i % 3); ctx.restore()
    }
    ctx.restore()
  }
  // Mint light marks the true collision boundary and stays steady throughout the sweep.
  for (const edge of [top, bottom]) {
    const trail = ctx.createLinearGradient(0, edge, w, edge)
    trail.addColorStop(0, '#a6ffe009'); trail.addColorStop(.3, '#a6ffe045'); trail.addColorStop(1, '#a6ffe077')
    ctx.strokeStyle = trail; ctx.lineWidth = 1; ctx.setLineDash([5, 10])
    ctx.beginPath(); ctx.moveTo(0, edge); ctx.lineTo(w, edge); ctx.stroke(); ctx.setLineDash([])
    light(ctx, x, edge, thickness * 4, '#acffe1', warning ? .25 : .55)
    ctx.strokeStyle = '#c9fff0'; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(x - thickness * 1.8, edge); ctx.lineTo(x + thickness * 1.8, edge); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(x - thickness, edge + (edge === top ? -8 : 8)); ctx.lineTo(x, edge); ctx.lineTo(x + thickness, edge + (edge === top ? -8 : 8)); ctx.stroke()
  }
  // Directional motes lead through the aperture, visually separated from damaging shards.
  for (let i = 0; i < 3; i++) {
    const px = Math.min(w * .88, Math.max(w * .15, x - 28)) - i * 18
    ctx.globalAlpha = .6 - i * .14; ctx.strokeStyle = '#b7ffe5'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(px - 5, rift.gapY * h - 6); ctx.lineTo(px, rift.gapY * h); ctx.lineTo(px - 5, rift.gapY * h + 6); ctx.stroke()
  }
  ctx.globalAlpha = 1
  const text = warning ? '時空の裂け目 — 光る隙間へ' : '光る隙間をくぐろう'
  const font = Math.max(11, Math.min(16, h * .029))
  ctx.font = `600 ${font}px sans-serif`; ctx.textAlign = 'right'
  const labelX = w - 16, labelY = top + font + 15, labelW = ctx.measureText(text).width + 22
  ctx.fillStyle = '#081f2cdd'; ctx.fillRect(labelX - labelW, labelY - font - 6, labelW + 6, font + 14)
  ctx.fillStyle = '#d7fff0'; ctx.fillText(text, labelX, labelY)
  ctx.restore()
}
