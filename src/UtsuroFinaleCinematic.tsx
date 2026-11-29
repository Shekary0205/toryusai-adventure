import { useEffect, useRef, useState, type RefObject } from 'react'
import firstForm from './assets/utsuro-standing.png'
import secondForm from './assets/utsuro-true-form.png'
import drawUtsuroFinale from './utsuroFinaleRenderer'
import { createUtsuroFinaleClock, UTSURO_ANIMATION_FPS, type UtsuroFinaleMode, type UtsuroFinaleSound } from './utsuroFinaleSequence'
import './utsuroFinale.css'
import { perfDpr } from './perf'
import { UTSURO_SECOND_FORM_LAYERS } from './UtsuroSecondForm'

type Props = { mode: UtsuroFinaleMode; enemyRef?: RefObject<HTMLDivElement | null>; onDone: () => void; onSound?: (cue: UtsuroFinaleSound) => void }
const CAPTIONS: Record<string, [string, string]> = {
  'last-hit': ['想いを、この一撃に。', ''], fracture: ['忘却の影に、亀裂が走る。', ''],
  shatter: ['忘却の影、撃破。', 'みんなの一撃が、その輪郭を打ち砕いた。'], aftermath: ['静寂。', 'それでも、影の奥に何かが残る。'],
  gather: ['影が、逆流する。', ''], rupture: ['砕いたはずの、殻が。', ''], rebuild: ['まだ、終わらない。', ''],
  eruption: ['忘却が、目を覚ます。', ''], 'second-form': ['ウツロ · 第2形態', '殻を捨てた、忘却の核。'],
}

export default function UtsuroFinaleCinematic(props: Props) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(props)
  current.current = props
  const [beat, setBeat] = useState(props.mode === 'defeat' ? 'last-hit' : 'gather')
  useEffect(() => {
    const element = root.current!, node = canvas.current!, ctx = node.getContext('2d')
    const first = new Image(), second = new Image(), preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clock = createUtsuroFinaleClock(props.mode)
    let raf = 0, disposed = false, firstReady = false, secondReady = props.mode === 'defeat', lastCel = -1, lastBeat = '', dirty = true
    let width = 1, height = 1, dpr = 1
    const resize = () => {
      const box = element.getBoundingClientRect(); width = Math.max(1, box.width); height = Math.max(1, box.height)
      dpr = perfDpr(1.5)
      node.width = Math.round(width * dpr); node.height = Math.round(height * dpr); dirty = true
    }
    const observer = new ResizeObserver(resize); observer.observe(element); resize()
    first.onload = first.onerror = () => { firstReady = true; dirty = true }
    second.onload = second.onerror = () => { secondReady = true; dirty = true }
    first.src = firstForm
    if (props.mode === 'transform') {
      second.src = secondForm
      // The second form's glow, shadow and echo layers load during the transformation, as its body does.
      UTSURO_SECOND_FORM_LAYERS.forEach(src => { new Image().src = src })
    }
    element.focus({ preventScroll: true })
    const draw = (now: number) => {
      if (disposed) return
      const active = !document.hidden && firstReady && secondReady
      const frame = clock.step(now, active)
      if (frame.beat !== lastBeat) { lastBeat = frame.beat; setBeat(frame.beat) }
      if (active && (frame.cel !== lastCel || dirty)) {
        const box = element.getBoundingClientRect(), target = current.current.enemyRef?.current?.getBoundingClientRect()
        const origin = target ? { x: target.left + target.width / 2 - box.left, y: target.top + target.height / 2 - box.top, height: target.height * 1.1 } : undefined
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawUtsuroFinale(ctx, { width, height, time: frame.cel * 1000 / UTSURO_ANIMATION_FPS, mode: props.mode, first, second, origin, reduced: preference.matches })
        }
        element.dataset.cel = String(frame.cel)
        lastCel = frame.cel; dirty = false
      }
      frame.sounds.forEach(sound => current.current.onSound?.(sound))
      if (frame.complete) { current.current.onDone(); return }
      raf = requestAnimationFrame(draw)
    }
    const visibility = () => { clock.step(performance.now(), false) }
    const motion = () => { dirty = true }
    document.addEventListener('visibilitychange', visibility); preference.addEventListener('change', motion)
    raf = requestAnimationFrame(draw)
    return () => {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect()
      first.onload = first.onerror = second.onload = second.onerror = null
      document.removeEventListener('visibilitychange', visibility); preference.removeEventListener('change', motion)
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!node.isConnected) node.width = node.height = 0
    }
  }, [props.mode])

  return <div ref={root} tabIndex={-1} className="utsuro-finale-cinematic" data-mode={props.mode} data-beat={beat}
    aria-label={props.mode === 'defeat' ? 'ウツロを撃破' : 'ウツロが第2形態へ変身'}>
    <canvas ref={canvas} aria-hidden="true" />
    <div className="utsuro-cinema-bars" aria-hidden="true" />
    <div className="utsuro-cinema-caption" role="status" aria-live="polite" aria-atomic="true">
      <span>{props.mode === 'defeat' ? 'UTSURO · BREAK' : beat === 'second-form' ? 'SECOND FORM · AWAKENING' : 'THE SILENCE BREAKS'}</span>
      <h2 key={beat}>{CAPTIONS[beat][0]}</h2><p>{CAPTIONS[beat][1]}</p>
    </div>
  </div>
}
