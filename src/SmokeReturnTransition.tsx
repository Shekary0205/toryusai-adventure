import { useLayoutEffect, useRef } from 'react'
import { perfDpr } from './perf'
import './smokeReturnTransition.css'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (start: number, end: number, value: number) => {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

// Keep the modal open as its background dissolves, revealing the live map below.
export default function SmokeReturnTransition({ rgb, reduced, onDone }: { rgb: string; reduced: boolean; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const callback = useRef(onDone); callback.current = onDone
  useLayoutEffect(() => {
    const canvas = canvasRef.current!
    const dialog = canvas.closest('dialog')!
    const ctx = canvas.getContext('2d')
    const arena = dialog.querySelector('.purify-arena')?.getBoundingClientRect()
    const origin = { x: arena ? clamp((arena.left + arena.width / 2) / innerWidth) : .5, y: arena ? clamp((arena.top + arena.height / 2) / innerHeight) : .45 }
    const duration = reduced ? 220 : 1800
    let width = innerWidth, height = innerHeight, raf = 0, elapsed = 0, previous = performance.now()
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 192
    const brush = sprite.getContext('2d')
    if (brush && !reduced) {
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.39996
        const x = 96 + Math.cos(angle) * (18 + i % 3 * 11), y = 96 + Math.sin(angle) * 30
        const cloud = brush.createRadialGradient(x - 8, y - 10, 0, x, y, 58)
        cloud.addColorStop(0, i % 3 ? '#171b28d9' : '#494051bb')
        cloud.addColorStop(.45, '#171a28bc'); cloud.addColorStop(1, '#080e1600')
        brush.fillStyle = cloud; brush.fillRect(0, 0, 192, 192)
      }
    }
    const resize = () => {
      width = innerWidth; height = innerHeight
      const dpr = perfDpr(1.5)
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const draw = (progress: number) => {
      dialog.style.setProperty('--smoke-return-veil', String(1 - smooth(0, reduced ? 1 : .58, progress)))
      dialog.style.setProperty('--smoke-return-content', String(1 - smooth(0, reduced ? 1 : .24, progress)))
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      if (reduced) return
      const cx = width * origin.x, cy = height * origin.y, size = Math.max(width, height)
      const travel = smooth(.04, 1, progress)
      const opacity = smooth(0, .12, progress) * (1 - smooth(.5, 1, progress))
      // Irregular clouds peel away from the victory seal in every direction.
      for (let i = 0; i < 32; i++) {
        const angle = i * 2.39996 + progress * (i % 2 ? .2 : -.15)
        const distance = size * (.08 + i % 5 * .046 + travel * (.7 + i % 3 * .12))
        const radius = size * (.32 + i % 4 * .055) * (1 + travel * .3)
        ctx.save(); ctx.translate(cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance)
        ctx.rotate(angle * .25 + progress * .2); ctx.scale(1.15, .85)
        ctx.globalAlpha = opacity * (.65 + i % 3 * .12)
        ctx.drawImage(sprite, -radius / 2, -radius / 2, radius, radius); ctx.restore()
      }
      // A soft wash and drifting embers carry the purification color onto the map.
      const light = smooth(0, .16, progress) * (1 - smooth(.25, .9, progress))
      const radius = size * (.12 + travel * .85)
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
      glow.addColorStop(0, `rgba(${rgb},${light * .24})`)
      glow.addColorStop(.65, `rgba(${rgb},${light * .08})`); glow.addColorStop(1, `rgba(${rgb},0)`)
      ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height)
      for (let i = 0; i < 24; i++) {
        const angle = i * 2.39996, distance = size * (.04 + travel * (.3 + i % 6 * .08))
        const x = cx + Math.cos(angle) * distance, y = cy + Math.sin(angle) * distance - travel * 25
        ctx.fillStyle = `rgba(${rgb},${opacity * .7})`
        ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill()
      }
    }
    resize(); draw(0)
    const tick = (now: number) => {
      const delta = Math.max(0, now - previous); previous = now
      if (!document.hidden) elapsed += delta
      const progress = clamp(elapsed / duration)
      draw(progress)
      if (progress === 1) { callback.current(); return }
      raf = requestAnimationFrame(tick)
    }
    const visibility = () => { previous = performance.now() }
    raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', visibility)
      dialog.style.removeProperty('--smoke-return-veil'); dialog.style.removeProperty('--smoke-return-content')
      sprite.width = sprite.height = 0
      // A layout cleanup runs before React detaches the node: release only once it is really gone.
      queueMicrotask(() => { if (!canvas.isConnected) canvas.width = canvas.height = 0 })
    }
  }, [rgb, reduced])
  return <div className="smoke-return-veil" role="status">
    <canvas ref={canvasRef} aria-hidden="true" />
    <span className="sr-only">黒い霧が晴れ、屋外マップへ戻っています。</span>
  </div>
}
