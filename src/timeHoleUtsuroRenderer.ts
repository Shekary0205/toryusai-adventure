import type { TimeHoleGame } from './timeHoleRules'
import { UTSURO_COUNTERATTACK_DELAY } from './subspaceSequence'
export function drawUtsuro(ctx: CanvasRenderingContext2D, game: TimeHoleGame, sprite: HTMLImageElement, w: number, h: number, reduced: boolean) {
  const enemy = game.utsuro
  if (!enemy) return
  const t = game.fallTime, size = Math.min(h * .64, w * .42), x = enemy.x * w, y = enemy.y * h
  ctx.save(); ctx.translate(x, y)
  ctx.globalAlpha = t === null ? 1 : Math.max(0, 1 - t / 1.5)
  if (!reduced) ctx.rotate(Math.sin(enemy.age * 1.3) * .035)
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .65)
  halo.addColorStop(0, '#a78cc755'); halo.addColorStop(1, '#37244500')
  ctx.fillStyle = halo; ctx.fillRect(-size, -size, size * 2, size * 2)
  // Warp narrow strips of the robe while keeping the floating head recognizable.
  const width = size * sprite.width / sprite.height
  for (let row = 0; row < 24; row++) {
    const p = row / 24, sway = reduced ? 0 : Math.sin(enemy.age * 2.5 - p * 6) * p * size * .035
    ctx.drawImage(sprite, 0, row * sprite.height / 24, sprite.width, sprite.height / 24 + 1,
      -width / 2 + sway, -size / 2 + row * size / 24, width, size / 24 + 1)
  }
  if (enemy.flash > 0) {
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha *= enemy.flash * .5
    ctx.drawImage(sprite, -width / 2, -size / 2, width, size)
  }
  ctx.restore()
}
export function drawUtsuroFall(ctx: CanvasRenderingContext2D, game: TimeHoleGame, w: number, h: number, reduced: boolean) {
  if (game.fallTime === null) return
  const t = game.fallTime - UTSURO_COUNTERATTACK_DELAY
  const x = game.player.x * w, y = game.player.y * h
  ctx.save()
  if (t > 1.5 && t < 3.6) {
    // A moving, pointed plasma front passes the dragon at 2.1s and exits the left edge.
    const front = Math.max(-w * .35, w + 80 - (w + 80 - x) * (t - 1.5) / .6)
    const strength = Math.min(1, (t - 1.5) / .1, (3.6 - t) / .8)
    const half = Math.min(h * .095, w * .09) * (1 + Math.sin(t * 27) * (reduced ? 0 : .08))
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = strength * (reduced ? .55 : 1)
    const lance = (thickness: number, color: string, blur: number) => {
      ctx.fillStyle = color; ctx.shadowColor = '#c68bff'; ctx.shadowBlur = reduced ? 0 : blur
      ctx.beginPath(); ctx.moveTo(front, y)
      ctx.bezierCurveTo(front + w * .10, y - thickness * .15, front + w * .2, y - thickness, w + 100, y - thickness)
      ctx.lineTo(w + 100, y + thickness)
      ctx.bezierCurveTo(front + w * .2, y + thickness, front + w * .10, y + thickness * .15, front, y)
      ctx.closePath(); ctx.fill()
    }
    lance(half * 1.5, '#884cff30', 45)
    lance(half, '#c48aff65', 28)
    lance(half * .4, '#eacaffbb', 18)
    lance(half * .09, '#fffaf7', 10)
    ctx.shadowBlur = 0; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    // Jagged streamers surround the core without a rectangular leading cap.
    for (let strand = 0; strand < (reduced ? 2 : 6); strand++) {
      ctx.beginPath()
      for (let j = 0; j <= 22; j++) {
        const p = j / 22, sx = front + (w + 100 - front) * p
        const bend = Math.sin(j * 2.1 + strand * 3.7 + t * 17) * Math.sin(j * .7 + strand) * half * .35
        const sy = y + Math.min(1, p * 5) * ((strand - 2.5) * half * .28 + bend)
        if (!j) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy)
      }
      ctx.strokeStyle = strand % 2 ? '#e9cdffb3' : '#bc8cfb99'; ctx.lineWidth = strand % 2 ? 1.2 : 2.2; ctx.stroke()
    }
    ctx.restore()
  }
  if (t >= 2.1 && t < 3.7) {
    const age = t - 2.1, fade = Math.max(0, 1 - age / 1.6)
    ctx.save(); ctx.globalCompositeOperation = 'screen'
    const radius = Math.min(w * .45, h * .5) * (.4 + Math.sqrt(age) * .9)
    const impact = ctx.createRadialGradient(x, y, 0, x, y, radius)
    impact.addColorStop(0, `rgba(255,250,244,${fade * .95})`)
    impact.addColorStop(.12, `rgba(239,212,255,${fade * .85})`)
    impact.addColorStop(.4, `rgba(174,105,251,${fade * .38})`)
    impact.addColorStop(1, '#a662ed00')
    ctx.globalAlpha = reduced ? .4 : 1; ctx.fillStyle = impact
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill()
    for (let i = 0; i < (reduced ? 10 : 38); i++) {
      const angle = i * 2.39996, speed = 80 + (i % 7) * 38
      const distance = age * speed, length = (1 - age / 1.6) * (12 + i % 4 * 9)
      const sx = x + Math.cos(angle) * distance, sy = y + Math.sin(angle) * distance * .8
      ctx.strokeStyle = i % 3 ? `rgba(221,176,255,${fade})` : `rgba(255,248,229,${fade})`
      ctx.lineWidth = i % 3 ? 1.4 : 2.5
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(angle) * length, sy + Math.sin(angle) * length); ctx.stroke()
    }
    ctx.restore()
  }
  if (t > 2.1 && t < 5) {
    const p = (t - 2.1) / 2.9
    ctx.globalAlpha = (1 - p) * (reduced ? .3 : .8)
    ctx.strokeStyle = '#eedaff'; ctx.lineWidth = (1 - p) * 9 + 1
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, p * w * 1.6), Math.max(1, p * h * 1.8), 0, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = '#e8d4ff'; ctx.globalAlpha *= .15; ctx.fillRect(0, -200, w, h + 400)
  }
  if (t > 3) {
    const p = Math.min(1, (t - 3) / 5)
    ctx.globalAlpha = p * .85
    const voidGlow = ctx.createRadialGradient(w * .48, h * 1.05, 0, w * .48, h * 1.05, w * .8)
    voidGlow.addColorStop(0, '#080516'); voidGlow.addColorStop(.35, '#30204e'); voidGlow.addColorStop(1, '#08051600')
    ctx.fillStyle = voidGlow; ctx.fillRect(0, 0, w, h * 1.4)
    for (let i = 0; i < 14; i++) {
      const r = (i + 1) / 14
      ctx.strokeStyle = `rgba(179,145,224,${(1 - r) * .4})`; ctx.lineWidth = 1
      ctx.beginPath(); ctx.ellipse(w * .48, h * 1.05, w * r * .75, h * r * .35, reduced ? 0 : t * .12 + i * .06, 0, Math.PI * 2); ctx.stroke()
    }
  }
  ctx.restore()
}
