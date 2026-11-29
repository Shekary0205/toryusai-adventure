import { useEffect, useRef } from 'react'
import { createUtsuroMotionClock } from './utsuroBattleMotion'
import drawUtsuroCorrupted from './utsuroCorruptedRenderer'
import { perfDpr, subscribePerf } from './perf'
import './utsuroSecondForm.css'

export default function UtsuroCorruptedBackground({ paused, hpRatio }: { paused: boolean; hpRatio: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), current = useRef({ paused, hpRatio })
  current.current = { paused, hpRatio }
  useEffect(() => {
    const node = canvas.current!, ctx = node.getContext('2d')
    if (!ctx) return
    const clock = createUtsuroMotionClock(), preference = matchMedia('(prefers-reduced-motion: reduce)')
    const stage = node.parentElement?.querySelector('.battle-stage')
    let width = 1, height = 1, focusY = 1, dpr = 1, raf = 0, lastDraw = -Infinity, dirty = true, lastHp = -1
    const resize = () => {
      const box = node.getBoundingClientRect(), field = stage?.getBoundingClientRect()
      width = box.width; height = box.height; focusY = field ? field.top - box.top + field.height * .53 : height * .35
      dpr = perfDpr(1.5)
      node.width = Math.max(1, Math.round(width * dpr)); node.height = Math.max(1, Math.round(height * dpr)); dirty = true
    }
    const observer = new ResizeObserver(resize); observer.observe(node); if (stage) observer.observe(stage)
    const unsubscribe = subscribePerf(resize)
    const motion = () => { dirty = true }
    const visibility = () => { clock.step(performance.now() / 1000, false); dirty = true }
    preference.addEventListener('change', motion); document.addEventListener('visibilitychange', visibility)
    const draw = (now: number) => {
      const { paused, hpRatio } = current.current
      const active = !paused && !document.hidden && !preference.matches
      const pose = clock.step(now / 1000, active)
      if (lastHp !== hpRatio) { dirty = true; lastHp = hpRatio }
      if (width && height && !document.hidden && (dirty || active && now - lastDraw >= 32)) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawUtsuroCorrupted(ctx, width, height, preference.matches ? 0 : pose.time, focusY, hpRatio, dpr)
        lastDraw = now; dirty = false
      }
      raf = requestAnimationFrame(draw)
    }
    resize(); raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf); observer.disconnect(); unsubscribe(); preference.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility)
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!node.isConnected) node.width = node.height = 0
    }
  }, [])
  return <canvas ref={canvas} className="utsuro-corrupted-world" aria-hidden="true" />
}
