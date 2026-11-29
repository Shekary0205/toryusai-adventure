import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createUtsuroMotionClock } from './utsuroBattleMotion'
import { drawMonitorWarp } from './utsuroRiftRenderer'
import type { UtsuroFinaleSound } from './utsuroFinaleSequence'
import './utsuroMemoryPortal.css'
import { MemoryMonitorReady } from './memoryMonitorContext'
import { perfDpr } from './perf'

export default function UtsuroMemoryPortal({ children, onSound }: { children: ReactNode; onSound?: (cue: UtsuroFinaleSound) => void }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), sound = useRef(onSound)
  sound.current = onSound
  const [phase, setPhase] = useState<'distorting' | 'forming' | 'ready'>('distorting')
  useEffect(() => {
    const node = root.current!, surface = canvas.current!, ctx = surface.getContext('2d')
    const clock = createUtsuroMotionClock(), preference = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, width = 1, height = 1, dpr = 1, lastDraw = -Infinity, dirty = true, forming = false, windup = false, open = false
    const resize = () => {
      const box = node.getBoundingClientRect(); width = box.width; height = box.height; dpr = perfDpr(1.5)
      surface.width = Math.max(1, Math.round(width * dpr)); surface.height = Math.max(1, Math.round(height * dpr)); dirty = true
    }
    const observer = new ResizeObserver(resize); observer.observe(node); resize(); node.focus({ preventScroll: true })
    const draw = (now: number) => {
      const { time } = clock.step(now / 1000, !document.hidden), reduced = preference.matches
      const progress = Math.min(1, time / (reduced ? .45 : 2.1))
      const enter = reduced ? progress : Math.min(1, Math.max(0, (progress - .3) / .7))
      const eased = enter * enter * (3 - 2 * enter)
      node.style.setProperty('--monitor-enter', String(eased))
      node.style.setProperty('--monitor-fold', String(reduced ? 1 : eased))
      if (!document.hidden && !windup) { windup = true; sound.current?.('utsuro-rewind') }
      if (!forming && progress >= .3) { forming = true; setPhase('forming') }
      if (!open && progress >= .56) { open = true; sound.current?.('utsuro-rebuild') }
      if (ctx && !document.hidden && (dirty || now - lastDraw >= 32)) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawMonitorWarp(ctx, width, height, reduced ? 2 : time, reduced)
        lastDraw = now; dirty = false
      }
      if (progress >= 1) { ctx?.clearRect(0, 0, width, height); setPhase('ready'); return }
      raf = requestAnimationFrame(draw)
    }
    const visibility = () => { clock.step(performance.now() / 1000, false) }
    document.addEventListener('visibilitychange', visibility); raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf); observer.disconnect(); document.removeEventListener('visibilitychange', visibility)
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!surface.isConnected) surface.width = surface.height = 0
    }
  }, [])
  useEffect(() => { if (phase === 'ready') root.current?.querySelector<HTMLDivElement>('.memory-playfield')?.focus({ preventScroll: true }) }, [phase])

  return <div ref={root} tabIndex={-1} className="second-memory-layer rift-memory-portal" data-phase={phase} aria-label="時空の裂け目に現れた記憶のモニター">
    <canvas ref={canvas} className="rift-monitor-warp" aria-hidden="true" />
    <div className="rift-monitor-aura" aria-hidden="true" />
    <div className="rift-monitor-shell">
      <div className="rift-monitor-top" aria-hidden="true"><span><i /> FESTIVAL MEMORY</span><span>時を越えた記憶</span></div>
      <div className="rift-monitor-screen">
        {/* Keep the final screen dimensions throughout materialization. Games
            begin only after the monitor has finished appearing. */}
        <div className="rift-monitor-content" inert={phase !== 'ready'} aria-hidden={phase !== 'ready'}><MemoryMonitorReady.Provider value={phase === 'ready'}>{children}</MemoryMonitorReady.Provider></div>
        {phase !== 'ready' && <div className="rift-monitor-boot" role="status"><i /><span>記憶を、映し出す。</span></div>}
        <div className="rift-monitor-glass" aria-hidden="true" />
      </div>
      <div className="rift-monitor-chin" aria-hidden="true"><i /><span>◇</span><b /><b /><b /></div>
      <i className="rift-monitor-corner rift-monitor-corner--tl" aria-hidden="true" /><i className="rift-monitor-corner rift-monitor-corner--tr" aria-hidden="true" />
      <i className="rift-monitor-corner rift-monitor-corner--bl" aria-hidden="true" /><i className="rift-monitor-corner rift-monitor-corner--br" aria-hidden="true" />
    </div>
    {phase !== 'ready' && <p className="rift-monitor-arrival" role="status">時空が歪み、記憶が浮かび上がる。</p>}
  </div>
}
