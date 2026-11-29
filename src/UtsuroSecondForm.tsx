import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import secondForm from './assets/utsuro-true-form.png'
import under from './assets/utsuro-fx/second-under.webp'
import cyanUpper from './assets/utsuro-fx/echo-cyan-1.webp'
import cyanLower from './assets/utsuro-fx/echo-cyan-2.webp'
import pinkUpper from './assets/utsuro-fx/echo-pink-1.webp'
import pinkLower from './assets/utsuro-fx/echo-pink-2.webp'
import { createUtsuroMotionClock, type UtsuroAction } from './utsuroBattleMotion'
import './utsuroSecondForm.css'

// The echoes' tint and clip-path bands are baked into strips (tools/make_utsuro_assets.py): image, top %, height %,
// base offset px, and the direction of the split. Each strip is its own layer, so the split never repaints the body.
const ECHO_BANDS = [
  [cyanUpper, 22.9818, 2.0182, -3, -1], [cyanLower, 61.9792, 3.0599, -3, -1],
  [pinkUpper, 39.974, 3.0599, 4, 1], [pinkLower, 81.9661, 2.0833, 4, 1],
] as const
// The layers besides the body, for the transformation to fetch ahead so they appear with the body.
export const UTSURO_SECOND_FORM_LAYERS = [under, ...ECHO_BANDS.map(([src]) => src)]

export default function UtsuroSecondForm({ paused, action }: { paused: boolean; action?: UtsuroAction }) {
  const body = useRef<HTMLDivElement>(null), echoes = useRef<(HTMLImageElement | null)[]>([]), current = useRef({ paused, action })
  current.current = { paused, action }
  useEffect(() => {
    const node = body.current!, preference = matchMedia('(prefers-reduced-motion: reduce)'), clock = createUtsuroMotionClock()
    const written = ECHO_BANDS.map(() => '')
    let raf = 0, pose = ''
    const draw = (now: number) => {
      const active = !current.current.paused && !document.hidden && !preference.matches
      const { time, age, kind } = clock.step(now / 1000, active, current.current.action)
      const hurt = kind === 'hurt' ? Math.max(0, 1 - age / .65) : 0
      const surge = kind === 'attack' ? Math.sin(Math.min(1, age / 1.4) * Math.PI) : 0
      // While paused the clock stands still; skip writes that would not change anything.
      const transform = preference.matches ? 'none' : `translate(${Math.sin(age * 29) * hurt * 7}px, ${Math.sin(time * 1.1) * 6 + surge * 7}px) rotate(${Math.sin(time * .7) * 1.4 - hurt * 4}deg) scale(${1 + surge * .065})`
      if (transform !== pose) { pose = transform; node.style.transform = transform }
      const split = preference.matches ? 0 : Math.sin(time * 1.9) * 2 + surge * 8
      ECHO_BANDS.forEach(([, , , offset, direction], i) => {
        const value = `translateX(${offset + direction * split}px)`, echo = echoes.current[i]
        if (echo && written[i] !== value) { written[i] = value; echo.style.transform = value }
      })
      raf = requestAnimationFrame(draw)
    }
    const visibility = () => { clock.step(performance.now() / 1000, false) }
    document.addEventListener('visibilitychange', visibility); raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  return <div ref={body} className="utsuro-second-avatar">
    <img className="utsuro-second-under" src={under} alt="" aria-hidden="true" />
    <div className="utsuro-second-halo" aria-hidden="true" />
    <img className="utsuro-second-body" src={secondForm} alt="ウツロ 第二形態。割れた仮面の奥に、忘却の核が浮かぶ" />
    {ECHO_BANDS.map(([src, top, height, offset], i) => <img key={src} ref={echo => { echoes.current[i] = echo }} className="utsuro-second-echo" src={src} alt="" aria-hidden="true"
      style={{ top: `${top}%`, height: `${height}%`, transform: `translateX(${offset}px)` }} />)}
  </div>
}

export function UtsuroSecondIntro() {
  return <div className="utsuro-second-intro" role="status">
    <span>WORLD INTEGRITY : LOST</span><h2>ウツロ <small>第二形態</small></h2><p>壊れた世界で、決戦は続く。</p>
  </div>
}

export function UtsuroSecondDefeat({ onDone, enemyRef }: { onDone: () => void; enemyRef: RefObject<HTMLDivElement | null> }) {
  const root = useRef<HTMLDivElement>(null), callback = useRef(onDone)
  callback.current = onDone
  useEffect(() => {
    const node = root.current!, clock = createUtsuroMotionClock()
    let raf = 0
    const place = () => {
      const box = node.getBoundingClientRect(), target = enemyRef.current?.getBoundingClientRect()
      node.style.setProperty('--core-x', `${target ? target.left + target.width / 2 - box.left : box.width / 2}px`)
      node.style.setProperty('--core-y', `${target ? target.top + target.height / 2 - box.top : box.height * .35}px`)
      node.style.setProperty('--core-size', `${target?.height ?? 250}px`)
    }
    const observer = new ResizeObserver(place); observer.observe(node); place()
    const tick = (now: number) => {
      const { time } = clock.step(now / 1000, !document.hidden)
      node.style.setProperty('--collapse', String(Math.min(1, time / 2.5)))
      if (time >= 3.4) { callback.current(); return }
      raf = requestAnimationFrame(tick)
    }
    const visibility = () => { clock.step(performance.now() / 1000, false) }
    document.addEventListener('visibilitychange', visibility); raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); observer.disconnect(); document.removeEventListener('visibilitychange', visibility) }
  }, [enemyRef])
  return <div ref={root} className="utsuro-second-defeat" role="status" aria-label="ウツロ第二形態を撃破">
    <div className="utsuro-second-collapse" aria-hidden="true"><img src={secondForm} alt="" />{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--ray': `${i * 20}deg` } as CSSProperties} />)}</div>
    <div className="utsuro-second-defeat-label"><small>SECOND FORM · BREAK</small><h2>忘却の核が、ほどけていく。</h2></div>
  </div>
}

export function UtsuroSecondResult({ onExit, exitLabel }: { onExit: () => void; exitLabel: string }) {
  const exit = useRef<HTMLButtonElement>(null)
  useEffect(() => { exit.current?.focus({ preventScroll: true }) }, [])
  return <div className="utsuro-second-result">
    <div className="utsuro-second-result-light" aria-hidden="true" />
    <div role="status"><small>MEMORIES REMAIN</small><h2>ウツロ 第二形態、撃破。</h2><p>壊れた世界に、記憶の光が戻っていく。</p></div>
    <button type="button" ref={exit} onClick={onExit}>{exitLabel}</button>
  </div>
}
