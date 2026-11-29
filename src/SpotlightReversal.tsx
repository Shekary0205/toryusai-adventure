import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { SPOTLIGHT_TIMING, spotlightFrame, type SpotlightSound } from './spotlightReversalRules'
import './spotlightReversal.css'

type Props = {
  screenRef: RefObject<HTMLDivElement | null>
  barRef: RefObject<HTMLDivElement | null>
  paused: boolean
  perfectWindow: number
  onInvert: () => void
  onComplete: () => void
  onSound: (sound: SpotlightSound) => void
}

export default function SpotlightReversal(props: Props) {
  const { screenRef, barRef, paused, perfectWindow } = props
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const beams = useRef<(SVGPolygonElement | null)[]>([])
  const cores = useRef<(SVGPolygonElement | null)[]>([])
  const lamps = useRef<(SVGGElement | null)[]>([])
  const bounds = useRef({ width: 1, height: 1, x: .5, y: .7, barWidth: 1, barHeight: 1 })
  const [stage, setStage] = useState('focus')
  const [hidden, setHidden] = useState(() => document.hidden)
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const callbacks = useRef(props)
  const flags = useRef({ focus: false, inverted: false, reveal: false, complete: false })
  const clock = useRef({ value: 0, epoch: performance.now(), running: !paused && !document.hidden })
  useLayoutEffect(() => { callbacks.current = props })
  const sample = () => clock.current.value + (clock.current.running ? performance.now() - clock.current.epoch : 0)
  const freeze = () => { clock.current = { value: sample(), epoch: performance.now(), running: !callbacks.current.paused && !document.hidden } }
  useLayoutEffect(freeze, [paused])

  useLayoutEffect(() => {
    const measure = () => {
      const screen = screenRef.current, bar = barRef.current, layer = root.current
      if (!screen || !bar || !layer) return
      const outer = screen.getBoundingClientRect(), target = bar.getBoundingClientRect()
      const x = target.left + target.width / 2 - outer.left + screen.scrollLeft
      const y = target.top + target.height / 2 - outer.top + screen.scrollTop
      bounds.current = { width: outer.width, height: outer.height, x, y, barWidth: target.width, barHeight: target.height }
      svg.current?.setAttribute('viewBox', `0 0 ${outer.width} ${outer.height}`)
      layer.style.setProperty('--spot-x', `${x}px`)
      layer.style.setProperty('--spot-y', `${y}px`)
      layer.style.setProperty('--spot-bar-width', `${target.width}px`)
      layer.style.setProperty('--spot-bar-height', `${target.height}px`)
      layer.style.setProperty('--spot-copy-y', `${Math.max(105, y - 120)}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (screenRef.current) observer.observe(screenRef.current)
    if (barRef.current) observer.observe(barRef.current)
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [screenRef, barRef])

  useEffect(() => {
    let frame = 0, lastStage = 'focus'
    const tick = () => {
      const now = sample(), state = spotlightFrame(now, reduced.current), layer = root.current
      if (layer) {
        for (const key of ['white', 'dim', 'beam', 'bloom', 'windup', 'title', 'reveal'] as const) layer.style.setProperty(`--spot-${key}`, String(state[key]))
        layer.style.setProperty('--spot-bloom-scale', String(reduced.current ? 1 : .45 + state.bloom * 2.5))
        layer.style.setProperty('--spot-copy-rise', `${reduced.current ? 0 : (1 - state.title) * 14}px`)
        const { width, height, x, y, barWidth, barHeight } = bounds.current
        for (let i = 0; i < 3; i++) {
          const side = i - 1, sx = width * [.06, .5, .94][i], sy = 18
          const sweep = side * Math.min(width * .34, 380) * (1 - state.converge)
          const tx = x + sweep + side * barWidth * ( .5 - perfectWindow / 200) * state.split
          const spread = i === 1 ? Math.max(35, barWidth * .16) : Math.max(28, barWidth * .12)
          const endY = Math.min(height, y + barHeight + 55)
          beams.current[i]?.setAttribute('points', `${sx - 7},${sy} ${sx + 7},${sy} ${tx + spread},${endY} ${tx - spread},${endY}`)
          cores.current[i]?.setAttribute('points', `${sx - 2},${sy} ${sx + 2},${sy} ${tx + spread * .35},${endY} ${tx - spread * .35},${endY}`)
          lamps.current[i]?.setAttribute('transform', `translate(${sx},${sy}) rotate(${-Math.atan2(tx - sx, endY - sy) * 180 / Math.PI})`)
        }
      }
      if (state.phase !== lastStage) { lastStage = state.phase; setStage(state.phase) }
      if (!callbacks.current.paused && !document.hidden) {
        if (!flags.current.focus && now >= 120) { flags.current.focus = true; callbacks.current.onSound('spotlight-focus') }
        if (!flags.current.inverted && now >= SPOTLIGHT_TIMING.invert) {
          flags.current.inverted = true
          callbacks.current.onInvert()
          callbacks.current.onSound('spotlight-flash')
        }
        if (!flags.current.reveal && now >= SPOTLIGHT_TIMING.reveal) { flags.current.reveal = true; callbacks.current.onSound('spotlight-reveal') }
        if (!flags.current.complete && now >= SPOTLIGHT_TIMING.end) {
          flags.current.complete = true
          callbacks.current.onComplete()
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const visibility = () => { freeze(); setHidden(document.hidden) }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => { reduced.current = motion.matches }
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', updateMotion)
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility); motion.removeEventListener('change', updateMotion) }
  }, [perfectWindow])

  return <div ref={root} className="spotlight-reversal" data-stage={stage} data-paused={paused || hidden}>
    <div className="spotlight-dim" aria-hidden="true" />
    <svg ref={svg} className="spotlight-rig" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff8dc" stopOpacity=".85"/><stop offset=".55" stopColor="#eee2ff" stopOpacity=".3"/><stop offset="1" stopColor="#ffeec2" stopOpacity=".04"/></linearGradient>
        <linearGradient id={`${id}-core`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".9"/><stop offset="1" stopColor="#fff6d9" stopOpacity=".05"/></linearGradient>
      </defs>
      {[0, 1, 2].map(i => <g key={i} className={`spotlight-beam spotlight-beam--${i}`}>
        <polygon ref={el => { beams.current[i] = el }} fill={`url(#${id}-beam)`}/>
        <polygon ref={el => { cores.current[i] = el }} fill={`url(#${id}-core)`}/>
        <g ref={el => { lamps.current[i] = el }}><rect x="-19" y="-30" width="38" height="34" rx="7" fill="#211d32" stroke="#8f829f"/><path d="M-14 -18H14M-14 -12H14" stroke="#c3b0d5" strokeOpacity=".5"/><ellipse cy="6" rx="18" ry="6" fill="#fff1c5"/><ellipse cy="8" rx="11" ry="3" fill="white"/></g>
      </g>)}
    </svg>
    <div className="spotlight-focus-point" aria-hidden="true"><i/><b/></div>
    <div className="spotlight-windup" aria-hidden="true"><span>LIGHTING CUE</span><strong>照明、集中！</strong></div>
    <div className="spotlight-whiteout" aria-hidden="true" />
    <div className="spotlight-edge-reveal" aria-hidden="true"><i style={{ width: `${perfectWindow}%` }}/><i style={{ width: `${perfectWindow}%` }}/><span>←</span><span>→</span></div>
    <div className="spotlight-announcement" role="status" aria-live="polite" aria-atomic="true">
      {stage === 'reveal' ? <><span>PERFECT REVERSE</span><strong>リズム反転</strong><p>ねらうのは、両端の金色。</p></> : <span className="sr-only">スポットライトが集中！ 光が引くとPERFECTが両端へ移ります。</span>}
    </div>
  </div>
}
