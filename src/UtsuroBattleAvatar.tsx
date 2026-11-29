import { useEffect, useRef, useState } from 'react'
import portrait from './assets/utsuro-standing.png'
import createUtsuroAvatarRenderer from './utsuroAvatarRenderer'
import { perfDpr, subscribePerf } from './perf'
import { createUtsuroMotionClock, utsuroPose, type UtsuroAction } from './utsuroBattleMotion'
import './utsuroBattleMotion.css'

export default function UtsuroBattleAvatar({ action, paused, hpRatio }: { action?: UtsuroAction; paused: boolean; hpRatio: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef({ action, paused, hpRatio })
  current.current = { action, paused, hpRatio }
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const node = canvas.current!, image = new Image(), clock = createUtsuroMotionClock()
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let renderer: ReturnType<typeof createUtsuroAvatarRenderer> = null
    let disposed = false, raf = 0, width = 0, height = 0, dirty = true, pressure = 0, cssWidth = 0, cssHeight = 0
    const measure = () => {
      const dpr = perfDpr(1.5)
      width = Math.max(1, Math.round(cssWidth * dpr)); height = Math.max(1, Math.round(cssHeight * dpr)); dirty = true
      renderer?.resize(cssWidth, cssHeight)
    }
    const resize = new ResizeObserver(entries => { cssWidth = entries[0].contentRect.width; cssHeight = entries[0].contentRect.height; measure() })
    resize.observe(node)
    const unsubscribe = subscribePerf(measure)
    const lost = (event: Event) => { event.preventDefault(); setReady(false); cancelAnimationFrame(raf) }
    const restore = () => {
      if (disposed) return
      renderer?.dispose(); renderer = createUtsuroAvatarRenderer(node, image)
      renderer?.resize(cssWidth, cssHeight)
      setReady(!!renderer); dirty = true
      if (renderer) raf = requestAnimationFrame(draw)
    }
    const draw = (now: number) => {
      const { action, paused, hpRatio } = current.current
      const active = !paused && !document.hidden && !preference.matches
      const frame = clock.step(now / 1000, active, action)
      const target = hpRatio <= .25 ? 2 : hpRatio <= .5 ? 1 : 0
      if (active) pressure += (target - pressure) * .025
      if (renderer && width && height && (active || dirty)) {
        if (node.width !== width || node.height !== height) { node.width = width; node.height = height }
        renderer.draw(preference.matches ? 0 : frame.time, utsuroPose(frame.time, frame.kind, frame.age, pressure, preference.matches))
        dirty = false
      }
      raf = requestAnimationFrame(draw)
    }
    const preferenceChanged = () => { dirty = true }
    preference.addEventListener('change', preferenceChanged)
    node.addEventListener('webglcontextlost', lost); node.addEventListener('webglcontextrestored', restore)
    image.onload = restore; image.src = portrait
    return () => {
      disposed = true; cancelAnimationFrame(raf); resize.disconnect(); unsubscribe(); renderer?.dispose(); image.onload = null
      preference.removeEventListener('change', preferenceChanged)
      node.removeEventListener('webglcontextlost', lost); node.removeEventListener('webglcontextrestored', restore)
      // Unmounted (already detached): free the context and drawing buffer now rather than at GC.
      if (!node.isConnected) { if (renderer) node.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); node.width = node.height = 0 }
    }
  }, [])
  return <div className="utsuro-avatar" role="img" aria-label="ウツロ・第一形態" data-ready={ready} data-paused={paused}>
    <img className="utsuro-avatar-fallback" src={portrait} alt="" />
    <canvas ref={canvas} className="utsuro-avatar-mesh" aria-hidden="true" />
  </div>
}
