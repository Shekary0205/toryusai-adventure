import { useEffect, useRef } from 'react'
import drawUtsuroVoid from './utsuroVoidRenderer'
import { createUtsuroMotionClock, type UtsuroAction } from './utsuroBattleMotion'
import { perfDpr, subscribePerf } from './perf'

export default function UtsuroVoidBackground({ paused, hpRatio, action }: { paused: boolean; hpRatio: number; action?: UtsuroAction }) {
  const canvas = useRef<HTMLCanvasElement>(null), current = useRef({ paused, hpRatio, action })
  current.current = { paused, hpRatio, action }
  useEffect(() => {
    const node = canvas.current!, ctx = node.getContext('2d')
    if (!ctx) return
    const clock = createUtsuroMotionClock(), preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0, height = 0, dpr = 1, frame = 0, lastDraw = 0, pressure = 0, dirty = true, lastHp = -1
    let flowTime = 0, previousTime = 0
    const size = () => {
      dpr = perfDpr(1.5)
      node.width = Math.max(1, Math.round(width * dpr)); node.height = Math.max(1, Math.round(height * dpr)); dirty = true
    }
    const observer = new ResizeObserver(entries => { width = entries[0].contentRect.width; height = entries[0].contentRect.height; size() })
    observer.observe(node)
    const unsubscribe = subscribePerf(size)
    const preferenceChanged = () => { dirty = true }
    preference.addEventListener('change', preferenceChanged)
    const draw = (now: number) => {
      const { paused, hpRatio, action } = current.current
      const active = !paused && !document.hidden && !preference.matches
      const pose = clock.step(now / 1000, active, action)
      const target = hpRatio <= .25 ? 2 : hpRatio <= .5 ? 1 : 0
      if (active) pressure += (target - pressure) * .02
      // Integrate speed: multiplying elapsed time by a new speed would snap
      // every orbit to a different angle at each HP threshold.
      flowTime += (pose.time - previousTime) * (1 + pressure * .24)
      previousTime = pose.time
      if (hpRatio !== lastHp) { dirty = true; lastHp = hpRatio }
      // The broad scenic layers need only 30 fps; the character remains at 60.
      if (width && height && !document.hidden && (dirty || active && now - lastDraw >= 32)) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawUtsuroVoid(ctx, width, height, { time: flowTime, pressure: preference.matches ? target : pressure, action: pose.kind, age: pose.age, reduced: preference.matches })
        lastDraw = now; dirty = false
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribe(); preference.removeEventListener('change', preferenceChanged)
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!node.isConnected) node.width = node.height = 0
    }
  }, [])
  return <canvas ref={canvas} className="utsuro-void-canvas" aria-hidden="true" />
}
