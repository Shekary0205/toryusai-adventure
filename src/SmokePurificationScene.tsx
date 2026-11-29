import { useEffect, useRef, type RefObject } from 'react'
import { isLite, perfCount, perfDpr, subscribePerf } from './perf'
import { MEMORY_LIGHTS, PULSE_PERIOD, type PastSmokeId, type SmokePhase, type SmokeSound } from './pastSmokeRules'

export interface SmokeSceneSignal {
  purity: number; cleared: boolean; paused: boolean; burst: number; x: number; y: number
  phase: SmokePhase; elapsed: number; round: number; light: number | null; serial: number; quality: SmokeSound
  trail: { x: number; y: number; age: number }[]
}
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number }
interface Ripple { x: number; y: number; age: number; clear: boolean }
const TAU = Math.PI * 2
const fract = (n: number) => n - Math.floor(n)

// Turbulent density and rim lighting are baked into three sprites, never recomputed per frame.
function smokePixels(layer: number) {
  const resolution = 192, pixels = new ImageData(resolution, resolution)
  const density = new Float32Array(resolution * resolution), texture = new Float32Array(density.length)
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }
  const hash = (x: number, y: number) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + layer * 1274126177
    h = Math.imul(h ^ h >>> 13, 1274126177)
    return ((h ^ h >>> 16) >>> 0) / 4294967295
  }
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy)
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
  }
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const u = x / resolution * 2 - 1, v = y / resolution * 2 - 1
    const wx = u + (noise(u * 3 + 7, v * 3) - .5) * .28
    const wy = v + (noise(u * 3, v * 3 + 5) - .5) * .28
    const n = noise(wx * 3, wy * 3) * .55 + noise(wx * 7 + 8, wy * 7) * .27 + noise(wx * 16, wy * 16) * .12 + noise(wx * 36, wy * 36) * .06
    const edge = smooth((1 - Math.hypot(u, v)) * 4)
    const index = y * resolution + x
    density[index] = clamp((1 - wx * wx - wy * wy) * .85 + (n - .5) * .85) * edge
    texture[index] = n
  }
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const index = y * resolution + x, d = density[index]
    const inner = density[Math.min(resolution - 1, y + 5) * resolution + Math.min(resolution - 1, x + 3)]
    const rim = Math.max(0, inner - d) * 125
    const light = 12 + texture[index] * 32 + rim + layer * 2
    pixels.data[index * 4] = light
    pixels.data[index * 4 + 1] = light + 1
    pixels.data[index * 4 + 2] = light + 9
    pixels.data[index * 4 + 3] = smooth(d * 2.4) * 245
  }
  return pixels
}
// The pixels are deterministic, so every scene shares one baked set instead of recomputing the noise.
// Canvases are rebuilt per scene, so a lost 2D context never blanks the smoke for later scenes.
let bakedPixels: ImageData[] | undefined
function smokeSprite(pixels: ImageData) {
  const sprite = document.createElement('canvas')
  sprite.width = pixels.width; sprite.height = pixels.height
  sprite.getContext('2d')!.putImageData(pixels, 0, 0)
  return sprite
}

// The CSS mask (an ellipse sized to the farthest corner) is fully transparent from 76%, in half-sizes of the box.
const MASK_EDGE = .76 * Math.SQRT2
const TICKS = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * TAU; return [Math.cos(a), Math.sin(a), i % 4 ? .45 : .47] as const })

export default function SmokePurificationScene({ signal, id, rgb, reduced }: { signal: RefObject<SmokeSceneSignal>; id: PastSmokeId; rgb: string; reduced: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const smokeRef = useRef<HTMLCanvasElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const root = rootRef.current!, smokeCanvas = smokeRef.current!, canvas = canvasRef.current!
    // Soft smoke and glows sit on a 1x canvas scaled up by CSS; engravings, ash, sparks and the trail stay sharp above it.
    const smokeCtx = smokeCanvas.getContext('2d'), ctx = canvas.getContext('2d')
    if (!ctx || !smokeCtx) return
    const sprites = (bakedPixels ??= [0, 1, 2].map(smokePixels)).map(smokeSprite)
    let width = 1, height = 1, arenaWidth = 1, arenaHeight = 1, raf = 0, previous = 0, time = 0, purity = 0
    // Gradients resolve against the transform at fill time; identical inputs reuse the same object.
    let glow: CanvasGradient | undefined, glowKey = '', lightGlow: CanvasGradient | undefined, lightKey = '', smokeKey = ''
    let lastBurst = signal.current.burst, lastSerial = signal.current.serial, lastRound = signal.current.round
    let lastPhase = signal.current.phase, surge = 0, clearAge = 0
    let sparks: Spark[] = [], ripples: Ripple[] = []
    const solid = `rgb(${rgb})`
    // Ash flecks that share colour, alpha and width are stroked as one path ('lighter' adds them in any order).
    const ashGroups = new Map<string, { color: string; alpha: number; width: number; items: number[] }>()
    for (let i = 0; i < (reduced ? 25 : perfCount(78)); i++) {
      const key = `${i % 3 ? 1 : 0}${i % 5}${i % 8 ? 0 : 1}`
      const group = ashGroups.get(key) ?? { color: i % 3 ? solid : '#b4b3c7', alpha: .12 + (i % 5) * .08, width: i % 8 ? 1 : 1.8, items: [] }
      group.items.push(i); ashGroups.set(key, group)
    }
    const resize = () => {
      const box = root.getBoundingClientRect(), arena = root.parentElement!.getBoundingClientRect()
      width = box.width; height = box.height; arenaWidth = arena.width; arenaHeight = arena.height
      const dpr = perfDpr(1.5), smokeDpr = Math.min(window.devicePixelRatio || 1, isLite() ? .75 : 1)
      canvas.width = Math.max(1, Math.floor(width * dpr)); canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      smokeCanvas.width = Math.max(1, Math.floor(width * smokeDpr)); smokeCanvas.height = Math.max(1, Math.floor(height * smokeDpr))
      smokeCtx.setTransform(smokeDpr, 0, 0, smokeDpr, 0, 0)
      smokeKey = ''
    }
    resize()
    const observer = new ResizeObserver(resize); observer.observe(root)
    const unsubscribe = subscribePerf(resize)
    const paint = (now: number) => {
      raf = requestAnimationFrame(paint)
      const state = signal.current
      if (now - previous < (reduced ? 80 : 30)) return
      const dt = Math.min(60, now - (previous || now)); previous = now
      if (state.paused || document.hidden) return
      const step = dt / 1000, size = Math.min(width, height), cx = width / 2, cy = height / 2
      const originX = (width - arenaWidth) / 2, originY = (height - arenaHeight) / 2
      const active = state.phase === 'playing' || state.phase === 'showing'
      if (state.round !== lastRound || (lastPhase === 'ready' && active)) surge = 1
      if (state.serial !== lastSerial && state.quality === 'miss') surge = 1
      if (state.elapsed === 0 && active && lastPhase !== state.phase) { sparks = []; ripples = []; clearAge = 0 }
      lastRound = state.round; lastPhase = state.phase; lastSerial = state.serial
      surge = Math.max(0, surge - step * .6)
      time += reduced ? 0 : step * (active ? 1 + surge * .8 : .55)
      purity += ((state.cleared ? 1 : state.purity) - purity) * (1 - Math.exp(-step * 2.5))
      clearAge = state.cleared ? clearAge + step : 0
      const smokeOpacity = state.cleared ? Math.max(0, 1 - clearAge / 1.7) : 1 - purity * .58
      const clearPush = reduced ? 0 : Math.min(1.5, clearAge) * size * .62
      const px = originX + state.x * arenaWidth, py = originY + state.y * arenaHeight

      if (state.burst !== lastBurst) {
        lastBurst = state.burst
        if (!reduced) {
          ripples.push({ x: state.x, y: state.y, age: 0, clear: state.cleared })
          ripples = ripples.slice(-6)
          for (let i = 0; i < perfCount(state.cleared ? 85 : 28); i++) {
            const angle = Math.random() * TAU, speed = size * (.15 + Math.random() * (state.cleared ? .9 : .55))
            const life = .6 + Math.random() * .65
            sparks.push({ x: px, y: py, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, max: life })
          }
          sparks = sparks.slice(-180)
        }
      }
      let kept = 0
      for (const wave of ripples) if ((wave.age += step) < (wave.clear ? 1.7 : 1.1)) ripples[kept++] = wave
      ripples.length = kept

      const glowInner = `rgba(${rgb},${(.09 + purity * .13).toFixed(3)})`, glowMiddle = `rgba(${rgb},${(.085 + surge * .03).toFixed(3)})`
      const light = id === 'memory' && state.light !== null ? MEMORY_LIGHTS[state.light] : null
      const lx = light ? originX + light[0] / 100 * arenaWidth : 0, ly = light ? originY + light[1] / 100 * arenaHeight : 0
      // Without smoke the low canvas only holds glows, so it is redrawn just when one of them changes.
      const nextSmokeKey = smokeOpacity > 0 ? '' : [width, height, glowInner, glowMiddle, light ? `${lx},${ly}` : ''].join()
      if (!nextSmokeKey || nextSmokeKey !== smokeKey) {
        smokeKey = nextSmokeKey
        smokeCtx.clearRect(0, 0, width, height)
        const nextGlowKey = [cx, cy, width, height, glowInner, glowMiddle].join()
        if (!glow || nextGlowKey !== glowKey) {
          glow = smokeCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * .65)
          glow.addColorStop(0, glowInner)
          glow.addColorStop(.4, glowMiddle)
          glow.addColorStop(1, `rgba(${rgb},0)`)
          glowKey = nextGlowKey
        }
        smokeCtx.fillStyle = glow; smokeCtx.fillRect(0, 0, width, height)

        // Deep, middle and foreground banks pour in at different speeds and scales.
        // Lite mode draws fewer, proportionally larger puffs so the banks keep their coverage.
        const fullCount = reduced ? 60 : width < 600 ? 126 : 192, count = perfCount(fullCount, .65), puffScale = Math.sqrt(fullCount / count)
        const beat = reduced ? 0 : Math.sin(state.elapsed / PULSE_PERIOD * TAU)
        const maskX = MASK_EDGE * cx, maskY = MASK_EDGE * cy, maskMin = Math.min(maskX, maskY)
        for (let i = 0; i < count && smokeOpacity > 0; i++) {
          const layer = Math.floor(i / (count / 3)), seed = fract(i * .618034), lane = fract(i * .38197)
          const travel = fract(seed + time * (.105 + layer * .04 + lane * .035))
          const side = i % 2 ? 1 : -1
          let x: number, y: number
          if (id === 'wind' || i % 4 === 0) {
            // Two heavy diagonal avalanches, with a rolling wake across the floor.
            x = cx + side * (width * (.57 + lane * .17) - travel * width * .78)
            y = -size * .35 + travel * (height + size * .62) + Math.sin(time * 1.5 + i) * size * .07
            x += Math.sin(travel * TAU * 1.4 + i) * size * .08
          } else if (id === 'pulse') {
            const angle = i * 2.39996 + time * side * .19
            const radius = (.2 + (1 - travel) * .54 + beat * .025) * (1 + purity * .2)
            x = cx + Math.cos(angle) * width * radius
            y = cy + Math.sin(angle) * height * radius
          } else {
            // Braided arms spiral around the four lights without covering their controls.
            const angle = i % 4 * Math.PI / 2 + travel * TAU * .85 + time * .17
            const radius = .13 + (1 - travel) * .59
            x = cx + Math.cos(angle) * width * radius
            y = cy + Math.sin(angle) * height * radius * .95
          }
          const outward = Math.atan2(y - cy, x - cx)
          x += Math.cos(outward) * clearPush; y += Math.sin(outward) * clearPush
          let alpha = (.46 + layer * .15 + surge * .13) * smokeOpacity
          for (const wave of ripples) {
            const dx = x - (originX + wave.x * arenaWidth), dy = y - (originY + wave.y * arenaHeight)
            const distance = Math.hypot(dx, dy) || 1
            const radius = wave.age * size * (wave.clear ? 1.3 : .85)
            const force = Math.max(0, 1 - Math.abs(distance - radius) / (size * .26)) * Math.max(0, 1 - wave.age / 1.7)
            x += dx / distance * force * size * .22; y += dy / distance * force * size * .22
            alpha *= 1 - force * .65
          }
          if (light) {
            const distance = Math.hypot(x - lx, y - ly)
            alpha *= .3 + Math.min(1, distance / (size * .22)) * .7
          }
          const puffSize = size * (.28 + layer * .12 + lane * .14) * (1 + surge * .1) * puffScale
          // The sprite fades out inside its inscribed circle: skip puffs wholly off the canvas or under the transparent mask.
          const reach = puffSize / 2, ex = (x - cx) / maskX, ey = (y - cy) / maskY
          if (x + reach < 0 || x - reach > width || y + reach < 0 || y - reach > height || ex * ex + ey * ey > (1 + reach / maskMin) ** 2) continue
          smokeCtx.globalAlpha = Math.min(1, alpha)
          smokeCtx.save(); smokeCtx.translate(x, y); smokeCtx.rotate(i * 1.7 + time * side * (.12 + layer * .04))
          smokeCtx.drawImage(sprites[layer], -puffSize / 2, -puffSize / 2, puffSize, puffSize)
          smokeCtx.restore()
        }
        smokeCtx.globalAlpha = 1
        if (light) {
          const nextLightKey = [lx, ly, size].join()
          if (!lightGlow || nextLightKey !== lightKey) {
            lightGlow = smokeCtx.createRadialGradient(lx, ly, 0, lx, ly, size * .3)
            lightGlow.addColorStop(0, `rgba(${rgb},.3)`); lightGlow.addColorStop(1, `rgba(${rgb},0)`)
            lightKey = nextLightKey
          }
          smokeCtx.globalCompositeOperation = 'lighter'
          smokeCtx.fillStyle = lightGlow; smokeCtx.fillRect(0, 0, width, height)
          smokeCtx.globalCompositeOperation = 'source-over'
        }
      }

      // Ritual engravings and drifting ash remain visible through the smoke.
      ctx.clearRect(0, 0, width, height)
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, .8); ctx.rotate(time * .035)
      ctx.strokeStyle = `rgba(${rgb},${.08 + purity * .12})`; ctx.lineWidth = 1
      ctx.beginPath()
      for (const radius of [.28, .43, .46]) { ctx.moveTo(size * radius, 0); ctx.arc(0, 0, size * radius, 0, TAU) }
      for (const [cos, sin, outer] of TICKS) { ctx.moveTo(cos * size * .44, sin * size * .44); ctx.lineTo(cos * size * outer, sin * size * outer) }
      ctx.stroke(); ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
      for (const group of ashGroups.values()) {
        ctx.globalAlpha = group.alpha; ctx.strokeStyle = group.color; ctx.lineWidth = group.width
        ctx.beginPath()
        for (const i of group.items) {
          const drift = fract(i * .618034 + time * (.055 + i % 4 * .012))
          const x = id === 'wind' ? width * fract(i * .17 + drift * .65) : cx + Math.cos(i * 2.39996 + time * .18) * width * (.2 + i % 9 * .05)
          const y = height * drift
          ctx.moveTo(x, y); ctx.lineTo(x + (id === 'wind' ? 6 : 1), y + (reduced ? 1 : 3 + i % 6))
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      for (const wave of ripples) {
        const x = originX + wave.x * arenaWidth, y = originY + wave.y * arenaHeight
        const fade = Math.max(0, 1 - wave.age / (wave.clear ? 1.7 : 1.1)), radius = wave.age * size * (wave.clear ? 1.3 : .85)
        ctx.strokeStyle = `rgba(${rgb},${fade * .75})`; ctx.lineWidth = 1 + fade * 3
        ctx.beginPath(); ctx.ellipse(x, y, radius, radius * (id === 'wind' ? .6 : 1), id === 'wind' ? -.4 : 0, 0, TAU); ctx.stroke()
        if (id === 'wind' && !wave.clear) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(-.5)
          const length = size * (.25 + wave.age * .75)
          const slash = ctx.createLinearGradient(-length, 0, length, 0)
          slash.addColorStop(0, `rgba(${rgb},0)`); slash.addColorStop(.5, `rgba(${rgb},${fade})`); slash.addColorStop(1, `rgba(${rgb},0)`)
          ctx.strokeStyle = slash; ctx.lineWidth = fade * 7
          ctx.beginPath(); ctx.moveTo(-length, length * .13); ctx.quadraticCurveTo(0, -length * .12, length, -length * .13); ctx.stroke(); ctx.restore()
        }
      }
      // Alpha rides on globalAlpha, so sparks and the trail need no per-stroke colour strings.
      let alive = 0
      ctx.strokeStyle = solid; ctx.lineWidth = 1.6
      for (const spark of sparks) {
        if (spark.life <= 0) continue
        sparks[alive++] = spark
        spark.life -= step; spark.x += spark.vx * step; spark.y += spark.vy * step
        const drag = Math.exp(-step * 2); spark.vx *= drag; spark.vy *= drag
        ctx.globalAlpha = Math.max(0, spark.life / spark.max)
        ctx.beginPath(); ctx.moveTo(spark.x, spark.y); ctx.lineTo(spark.x - spark.vx * .035, spark.y - spark.vy * .035); ctx.stroke()
      }
      sparks.length = alive
      const trail = state.trail
      for (let i = 1; i < trail.length; i++) {
        ctx.globalAlpha = i / trail.length * .8; ctx.lineWidth = i / trail.length * (reduced ? 3 : 7); ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(originX + trail[i-1].x * arenaWidth, originY + trail[i-1].y * arenaHeight)
        ctx.lineTo(originX + trail[i].x * arenaWidth, originY + trail[i].y * arenaHeight); ctx.stroke()
      }
      ctx.globalAlpha = 1
      let fresh = 0
      for (const point of trail) if ((point.age -= dt) > 0) trail[fresh++] = point
      trail.length = fresh
      ctx.globalCompositeOperation = 'source-over'
    }
    raf = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(raf); observer.disconnect(); unsubscribe()
      sprites.forEach(sprite => { sprite.width = sprite.height = 0 })
      // Unmounted (already detached): release the backing stores now rather than at GC.
      if (!root.isConnected) canvas.width = canvas.height = smokeCanvas.width = smokeCanvas.height = 0
    }
  }, [signal, id, rgb, reduced])
  return <div className="purify-canvas" ref={rootRef} aria-hidden="true"><canvas ref={smokeRef} /><canvas ref={canvasRef} /></div>
}
