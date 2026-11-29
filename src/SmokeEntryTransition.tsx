import { useLayoutEffect, useRef } from 'react'
import { smokeDefinition, type PastSmokeId } from './pastSmokeRules'
import { perfDpr } from './perf'
import './smokeEntryTransition.css'

export interface SmokeEntryOrigin { x: number; y: number }
export interface SmokeEntry { id: PastSmokeId; origin: SmokeEntryOrigin; stage: 'cover' | 'reveal' }
const COVER_MS = 1150
const REVEAL_MS = 950
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (a: number, b: number, n: number) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t) }

/** The second half lives inside the game's native dialog, above its top-layer content. */
export function SmokeEntryVeil({ entry, onDone }: { entry: SmokeEntry; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const callback = useRef(onDone); callback.current = onDone
  useLayoutEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const revealing = entry.stage === 'reveal'
    const duration = reduced ? 180 : revealing ? REVEAL_MS : COVER_MS
    let width = innerWidth, height = innerHeight, raf = 0, previous = performance.now(), elapsed = 0, finished = false
    const rgb = smokeDefinition(entry.id).rgb
    const direction = entry.origin.x <= .5 ? 1 : -1
    const resize = () => {
      width = innerWidth; height = innerHeight
      const dpr = perfDpr(1.5)
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    // Pre-render wispy, irregular smoke volumes once rather than blurring the viewport.
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 256
    const brush = sprite.getContext('2d')
    if (brush) {
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.39996, radius = 16 + i % 5 * 11
        const x = 128 + Math.cos(angle) * radius, y = 128 + Math.sin(angle) * radius * .8
        const gradient = brush.createRadialGradient(x - 9, y - 12, 0, x, y, 67 + i % 3 * 9)
        gradient.addColorStop(0, i % 3 === 0 ? '#484353bc' : '#1b1b29e8')
        gradient.addColorStop(.32, '#191a27e8'); gradient.addColorStop(.65, '#0b101bbe'); gradient.addColorStop(1, '#080e1600')
        brush.fillStyle = gradient; brush.fillRect(0, 0, 256, 256)
      }
    }
    const draw = (progress: number) => {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      const veil = revealing ? 1 - smooth(0, .78, progress) : smooth(.56, .95, progress)
      ctx.fillStyle = `rgba(8,14,22,${reduced ? revealing ? 1 - progress : progress : veil})`
      ctx.fillRect(0, 0, width, height)
      if (reduced) return
      const grow = revealing ? 1 : 1 - (1 - progress) ** 2
      const departure = revealing ? smooth(0, 1, progress) : 0
      const clock = revealing ? COVER_MS + progress * REVEAL_MS : progress * COVER_MS
      const size = Math.max(width * .75, height)
      const cx = width * (entry.origin.x + (.5 - entry.origin.x) * grow + direction * Math.sin(grow * Math.PI) * .16 + direction * departure * 1.35)
      const cy = height * (entry.origin.y + (.5 - entry.origin.y) * grow - Math.sin(departure * Math.PI) * .17)
      const opacity = revealing ? 1 - smooth(.42, 1, progress) : smooth(0, .12, progress)
      // Soft, tapered smoke ribbons follow the gust; stretched cached wisps
      // avoid hard brush-stroke edges and expensive full-screen blur filters.
      for (let i = 0; i < 20; i++) {
        const u = i / 19
        const x = cx + direction * (u - .5) * width * 1.6 * grow
        const y = cy + Math.sin(u * Math.PI * 2 + grow * 1.2) * height * .13 * grow
        const ribbonSize = size * (.02 + grow * .34)
        ctx.save(); ctx.translate(x, y)
        ctx.rotate(direction * Math.cos(u * Math.PI * 2 + grow * 1.2) * .28)
        ctx.scale(2.6, .62)
        ctx.globalAlpha = opacity * Math.sin(u * Math.PI) * .5
        ctx.drawImage(sprite, -ribbonSize / 2, -ribbonSize / 2, ribbonSize, ribbonSize)
        ctx.restore()
      }
      for (let i = 0; i < 42; i++) {
        const angle = i * 2.39996 + clock * .00028 * (i % 2 ? 1 : -1)
        const orbit = size * (.025 + i % 9 * .035) * grow
        const x = cx + Math.cos(angle) * orbit * 1.45
        const y = cy + Math.sin(angle) * orbit * .72
        const radius = size * (.055 + grow * (.26 + i % 5 * .053)) * (1 + departure * .25)
        ctx.save(); ctx.translate(x, y); ctx.rotate(direction * (-.2 + Math.sin(angle) * .25)); ctx.scale(1.35, .9)
        ctx.globalAlpha = opacity * (.55 + i % 4 * .12)
        ctx.drawImage(sprite, -radius / 2, -radius / 2, radius, radius); ctx.restore()
      }
      // Flecks and fine wind filaments reveal the travel direction without a flash.
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996 + clock * .0004
        const distance = size * (.09 + i % 8 * .057) * grow
        const x = cx + Math.cos(a) * distance * 1.35, y = cy + Math.sin(a) * distance * .8
        ctx.strokeStyle = `rgba(${rgb},${opacity * .17})`; ctx.lineWidth = i % 4 === 0 ? 1.5 : .7
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - direction * 25 * grow, y + 5, x - direction * (40 + i % 5 * 13) * grow, y + 15 * grow); ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      // At the cut both canvases are exactly opaque, preventing any map/game flash.
      if (!revealing) { ctx.fillStyle = `rgba(8,14,22,${smooth(.88, 1, progress)})`; ctx.fillRect(0, 0, width, height) }
    }
    resize(); draw(0)
    const tick = (now: number) => {
      const delta = Math.max(0, now - previous); previous = now
      if (!document.hidden) elapsed += delta
      const progress = clamp(elapsed / duration)
      draw(progress)
      if (progress === 1) { if (!finished) { finished = true; callback.current() }; return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', resize)
      sprite.width = sprite.height = 0
      // A layout cleanup runs before React detaches the node: release only once it is really gone.
      queueMicrotask(() => { if (!canvas.isConnected) canvas.width = canvas.height = 0 })
    }
  }, [entry.id, entry.origin.x, entry.origin.y, entry.stage])
  return <div className="smoke-entry-veil" data-stage={entry.stage} role="status" aria-live="polite">
    <canvas ref={canvasRef} aria-hidden="true" /><span className="sr-only">黒煙が風に流れ、浄化の広場へ移動しています。</span>
  </div>
}

export default function SmokeEntryTransition({ entry, onCovered }: { entry: SmokeEntry; onCovered: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="smoke-entry-dialog" aria-label="黒煙の中へ移動" onCancel={event => event.preventDefault()}>
    <SmokeEntryVeil entry={entry} onDone={onCovered} />
  </dialog>
}
