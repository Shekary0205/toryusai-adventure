import { memo, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { FrySound } from './PotatoFryGame'
import bagShadow from './assets/potato-shadows/bag.webp'
import bagFloorShadow from './assets/potato-shadows/bag-floor.webp'
import friesShadow from './assets/potato-shadows/bag-fries.webp'
import { SEASONINGS, SEASONING_DURATION, SEASONING_SHAKE_TARGET, seasoningResult, type Seasoning } from './potatoSeasoningRules'
import './potatoSeasoning.css'

type Phase = 'choose' | 'pouring' | 'ready' | 'shaking' | 'reveal' | 'result' | 'serving'
interface Props { onComplete: (damage: number) => void; onSound: (sound: FrySound) => void }

function ShakeIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m11 9 12 3-4 17-12-3Z" strokeLinejoin="round"/><path d="m11 9 1-5 12 3-1 5M4 8V3m0 0L1 6m3-3 3 3M28 23v6m0 0 3-3m-3 3-3-3" strokeLinecap="round"/></svg>
}

const VIEW = { x: 135, y: 38, width: 330, height: 388, originX: 300, originY: 280 }

function ShakerArt({ color }: { color: string }) {
  return <>
    <path d="m397 65 42 12-28 84-43-12Z" fill="#fff5d8" stroke="#97623f" strokeWidth="2"/>
    <path d="m386 104 41 12-11 31-42-12Z" fill={color}/>
    <path d="m397 65 4-13 42 12-4 13Z" fill="#486d56" stroke="#31533e" strokeWidth="2"/>
    <path d="m405 56 27 8" stroke="#c6d5aa" strokeWidth="2" strokeDasharray="3 4"/>
    <text x="388" y="122" fontSize="8" fontWeight="900" fill="#62401d" transform="rotate(17 388 122)">FLAVOR</text>
  </>
}

// Three stacked SVGs with one viewBox: the still floor, the bag (shaken as a whole layer by its HTML wrapper)
// and the shaker on top. Shadows are pre-rendered (tools/make_potato_shadows.py) instead of a CSS filter.
// Memoized: the countdown re-renders the game ten times a second, the bag only changes with these props.
const SeasoningBag = memo(function SeasoningBag({ phase, flavor, shakes, shakeRef }: { phase: Phase; flavor: Seasoning; shakes: number; shakeRef: RefObject<HTMLDivElement | null> }) {
  const id = useId().replace(/:/g, '')
  const closed = phase === 'ready' || phase === 'shaking'
  const completed = ['reveal', 'result', 'serving'].includes(phase)
  const coverage = seasoningResult(shakes).coverage / 100
  const viewBox = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`
  return <div className="season-art" aria-hidden="true">
    <svg className="season-art-layer" viewBox={viewBox}>
      {/* The shaker's shadow stays under the bag, as it was under the whole drawing. It is still while choosing and moves only for the 1.4s pour. */}
      <defs><filter id={`${id}-drop`} x="-80%" y="-80%" width="260%" height="260%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="10.5"/><feOffset dy="15.1" result="blur"/><feFlood floodColor="#030f13" floodOpacity=".6"/><feComposite in2="blur" operator="in"/></filter></defs>
      <image href={bagFloorShadow} x="100" y="50" width="400" height="470" preserveAspectRatio="none"/>
      {(phase === 'choose' || phase === 'pouring') && <g filter={`url(#${id}-drop)`}><g className="season-shaker"><ShakerArt color={flavor.color}/></g></g>}
      <ellipse className="season-bag-shadow" cx="294" cy="406" rx="120" ry="17" fill="#183e2b" opacity=".17"/>
    </svg>
    <div ref={shakeRef} className="season-bag-shake"><svg className="season-art-layer" viewBox={viewBox}>
    <defs>
      <linearGradient id={`${id}-bag`} x2="1" y2=".5"><stop stopColor="#d5a269"/><stop offset=".35" stopColor="#f3d4a2"/><stop offset=".8" stopColor="#e9bc80"/><stop offset="1" stopColor="#c78e57"/></linearGradient>
      <linearGradient id={`${id}-fry`} x2="1" y2="0"><stop stopColor="#fff3a7"/><stop offset=".45" stopColor="#f8cc59"/><stop offset="1" stopColor="#df982c"/></linearGradient>
      <pattern id={`${id}-paper`} width="9" height="9" patternUnits="userSpaceOnUse"><path d="M1 2h1m4 4h1" stroke="#7b5328" strokeWidth=".7" opacity=".16"/></pattern>
    </defs>
    <g className="season-bag-motion">
      <image href={bagShadow} x="100" y="50" width="400" height="470" preserveAspectRatio="none"/>
      {/* What the risen fries add to the bag's shadow: it rises and appears with them (potatoSeasoning.css). */}
      <g className="season-fries-shadow"><image href={friesShadow} x="100" y="50" width="400" height="470" preserveAspectRatio="none"/></g>
      <path d="M195 169 211 123 382 123 403 170 383 389Q293 410 211 389Z" fill="#b07b47" stroke="#8f6038" strokeWidth="2"/>
      {!closed && <ellipse cx="297" cy="170" rx="103" ry="33" fill="#775032"/>}
      <g className="season-fries" style={{ '--coating': coverage } as CSSProperties}>
        {Array.from({ length: 13 }, (_, i) => <g key={i} transform={`translate(${218 + i % 7 * 23} ${130 + Math.floor(i / 7) * 27}) rotate(${(i * 13 % 39) - 19} 7 60)`}>
          <rect width="17" height={83 + i % 3 * 8} rx="4" fill={`url(#${id}-fry)`} stroke="#d8972e"/>
          <path d="M4 9v57" stroke="#fff8c2" strokeWidth="2" opacity=".8"/>
          {Array.from({ length: 8 }, (_, j) => <circle key={j} cx={4 + j * 7 % 10} cy={10 + j * 13 % 70} r={1.2 + j % 2 * .4} fill={flavor.speck} opacity={shakes >= (i * 7 + j * 3) % SEASONING_SHAKE_TARGET + 1 ? .85 : 0}/>)}
        </g>)}
      </g>
      <path d="M195 169Q295 200 403 170L383 389Q293 410 211 389Z" fill={`url(#${id}-bag)`} stroke="#b2804c" strokeWidth="2"/>
      <path d="M195 169Q295 200 403 170L383 389Q293 410 211 389Z" fill={`url(#${id}-paper)`}/>
      <path d="m211 196 14 175-12 17m178-188-15 171 7 18M232 386q63-14 128 0" fill="none" stroke="#bc8a54" strokeWidth="2" opacity=".65"/>
      <path d="m232 206 5 37m-3 96 2 26m127-158-4 27" stroke="#fff0c8" strokeWidth="3" opacity=".5"/>
      <g transform="rotate(-4 297 288)">
        <rect x="235" y="239" width="124" height="105" rx="5" fill="#fcf1d4" stroke="#bf8e58"/>
        <text x="297" y="261" textAnchor="middle" fill="#48705a" fontSize="9" fontWeight="800" letterSpacing="2">MORI KITCHEN</text>
        <g fill="#b7673d" transform="translate(275 273)"><ellipse cx="7" cy="9" rx="4" ry="6" transform="rotate(-25 7 9)"/><ellipse cx="20" cy="5" rx="4" ry="6"/><ellipse cx="33" cy="9" rx="4" ry="6" transform="rotate(25 33 9)"/><path d="M8 26c0-8 7-12 12-12s12 4 12 12c0 9-8 4-12 4s-12 5-12-4Z"/></g>
        <text x="297" y="331" textAnchor="middle" fill="#48705a" fontSize="10" fontWeight="900" letterSpacing="1">SHAKE! SHAKE!</text>
      </g>
      {closed && <g className="season-bag-fold"><path d="m200 153 17-19 170 0 12 19-6 41-188 0Z" fill="#dcb17c" stroke="#a67748" strokeWidth="2"/><path d="M202 172h194M216 143h168" stroke="#b78550" strokeWidth="2"/><rect x="278" y="140" width="40" height="49" rx="3" fill="#f6e8b6" opacity=".8"/></g>}
    </g>
    </svg></div>
    <svg className="season-art-layer" viewBox={viewBox}>
    {(phase === 'choose' || phase === 'pouring') && <g className="season-shaker"><ShakerArt color={flavor.color}/></g>}
    {phase === 'pouring' && <g className="season-powder-stream" fill={flavor.color}>{Array.from({ length: 32 }, (_, i) => <circle key={i} cx={279 + i * 17 % 71} cy={72 + i % 6 * 8} r={1.5 + i % 3} style={{ '--i': i } as CSSProperties}/>)}</g>}
    {completed && <g className="season-finish-sparkles" fill="#edba4f">{[[170, 140], [425, 220], [380, 90], [178, 300]].map(([x,y], i) => <path key={i} d={`M${x} ${y-11}q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11Z`} style={{ animationDelay: `${i * .15}s` }}/>)}</g>}
    </svg>
  </div>
})

export default function PotatoSeasoningGame({ onComplete, onSound }: Props) {
  const [phase, setPhase] = useState<Phase>('choose')
  const [flavor, setFlavor] = useState<Seasoning>(SEASONINGS[0])
  const [shakes, setShakes] = useState(0)
  const [remaining, setRemaining] = useState(SEASONING_DURATION)
  const [paused, setPaused] = useState(false)
  const phaseRef = useRef<Phase>('choose')
  const shakesRef = useRef(0)
  const pausedRef = useRef(false)
  const completedRef = useRef(false)
  const clock = useRef({ elapsed: 0, previous: 0 })
  const motion = useRef({ impulse: 0, direction: 1, lastTap: 0 })
  const shakeRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const callbacks = useRef({ onComplete, onSound })
  callbacks.current = { onComplete, onSound }
  const result = seasoningResult(shakes)

  const changePhase = useCallback((next: Phase) => { phaseRef.current = next; setPhase(next) }, [])
  const finish = useCallback(() => {
    if (phaseRef.current !== 'shaking') return
    changePhase('reveal')
    const grade = seasoningResult(shakesRef.current).grade
    callbacks.current.onSound(grade === 'perfect' ? 'fry-perfect' : grade === 'good' ? 'fry-good' : 'fry-soft')
  }, [changePhase])
  const updateClock = useCallback((now: number) => {
    if (phaseRef.current !== 'shaking' || pausedRef.current) return
    clock.current.elapsed = Math.min(SEASONING_DURATION, clock.current.elapsed + Math.max(0, now - clock.current.previous))
    clock.current.previous = now
    if (clock.current.elapsed >= SEASONING_DURATION) finish()
  }, [finish])

  useEffect(() => { buttonRef.current?.focus({ preventScroll: true }) }, [phase, paused])
  useEffect(() => {
    if (paused) return
    let timer: ReturnType<typeof setTimeout> | undefined
    if (phase === 'pouring') timer = setTimeout(() => changePhase('ready'), 1400)
    if (phase === 'reveal') timer = setTimeout(() => changePhase('result'), 1100)
    if (phase === 'serving') timer = setTimeout(() => {
      if (completedRef.current) return
      completedRef.current = true
      callbacks.current.onComplete(seasoningResult(shakesRef.current).damage)
    }, 1000)
    return () => clearTimeout(timer)
  }, [phase, paused, changePhase])

  // The shake used to move a group inside the SVG (a full repaint every frame). The wrapper now moves the whole bag layer:
  // the same offset, converted from viewBox units to CSS px, around the same point of the artwork.
  const fit = useRef({ scale: 1, written: '' })
  useEffect(() => {
    const wrapper = shakeRef.current
    if (!wrapper) return
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = wrapper
      if (!width || !height) return
      const scale = Math.min(width / VIEW.width, height / VIEW.height)
      fit.current.scale = scale
      wrapper.style.transformOrigin = `${(width - VIEW.width * scale) / 2 + (VIEW.originX - VIEW.x) * scale}px ${(height - VIEW.height * scale) / 2 + (VIEW.originY - VIEW.y) * scale}px`
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    let raf = 0
    let lastPaint = 0
    const loop = (now: number) => {
      updateClock(now)
      const movement = motion.current
      const age = now - movement.lastTap
      const strength = pausedRef.current ? 0 : Math.exp(-age / 160) * movement.impulse
      // Settled (strength below 0.1%, under 0.02px): write nothing until the next tap.
      const { scale } = fit.current
      const transform = strength < .001 ? '' : `translate(${Math.sin(age / 34) * strength * movement.direction * 17 * scale}px, ${-Math.abs(Math.sin(age / 55)) * strength * 21 * scale}px) rotate(${Math.sin(age / 44) * strength * movement.direction * 10}deg)`
      if (transform !== fit.current.written && shakeRef.current) { shakeRef.current.style.transform = transform; fit.current.written = transform }
      if (now - lastPaint >= 80 && phaseRef.current === 'shaking') {
        const left = Math.max(0, SEASONING_DURATION - clock.current.elapsed)
        setRemaining(left)
        lastPaint = now
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [updateClock])

  const pause = useCallback(() => {
    if (!['pouring', 'ready', 'shaking'].includes(phaseRef.current) || pausedRef.current) return
    updateClock(performance.now())
    pausedRef.current = true
    setPaused(true)
  }, [updateClock])
  useEffect(() => {
    const hide = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('blur', pause)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause) }
  }, [pause])

  const action = useCallback(() => {
    if (pausedRef.current) {
      pausedRef.current = false
      clock.current.previous = performance.now()
      setPaused(false)
      return
    }
    if (phaseRef.current === 'choose') { changePhase('pouring'); callbacks.current.onSound('season-pour') }
    else if (phaseRef.current === 'ready') {
      clock.current = { elapsed: 0, previous: performance.now() }
      changePhase('shaking')
    } else if (phaseRef.current === 'shaking') {
      // Check the real deadline before counting: clicks after time-up cannot score.
      const now = performance.now()
      updateClock(now)
      if (phaseRef.current !== 'shaking') return
      shakesRef.current = Math.min(SEASONING_SHAKE_TARGET, shakesRef.current + 1)
      setShakes(shakesRef.current)
      const previousTap = motion.current.lastTap
      motion.current = { impulse: Math.min(1.5, 1 + (now - previousTap < 240 ? .5 : 0)), direction: -motion.current.direction, lastTap: now }
      if (now - previousTap > 65) callbacks.current.onSound('season-shake')
      if (shakesRef.current >= SEASONING_SHAKE_TARGET) finish()
    } else if (phaseRef.current === 'result') { changePhase('serving'); callbacks.current.onSound('fry-serve') }
  }, [changePhase, finish, updateClock])

  const activeStep = phase === 'choose' || phase === 'pouring' ? 0 : phase === 'ready' || phase === 'shaking' ? 1 : 2
  const canAct = paused || ['choose', 'ready', 'shaking', 'result'].includes(phase)
  const buttonText = paused ? 'つづきから再開' : phase === 'choose' ? '粉を入れる！' : phase === 'pouring' ? 'さらさら… 味付け中' : phase === 'ready' ? '9秒シェイク、スタート！' : phase === 'shaking' ? 'シャカシャカ！' : phase === 'reveal' ? '袋をあけるよ…' : phase === 'result' ? 'おいしさパワーを届ける！' : 'すけっとに、お届け！'
  const message = paused ? 'ひと休み。時間は止まっているよ。' : phase === 'choose' ? '揚げたポテトに、好きな粉をまぶそう！' : phase === 'pouring' ? 'いい香り！ 袋に粉が入っていくよ。' : phase === 'ready' ? '袋を閉じたら準備OK。連打でまぜよう！' : phase === 'shaking' ? result.coverage >= 75 ? 'あと少し！ すみずみまで、シャカシャカ！' : result.coverage >= 40 ? 'いい感じ！ だんだん味が広がってきた！' : '連打で袋をふってね！ 目指せ24シェイク！' : result.label

  return <section className="season-game" data-phase={phase} data-paused={paused} style={{ '--season-color': flavor.color, '--season-speck': flavor.speck } as CSSProperties} aria-label="2回目のポテトチャレンジ：粉をまぶす">
    <div className="season-field-glow" aria-hidden="true"/>
    <header className="season-heading"><span className="season-eyebrow">CHALLENGE 2 / 2 · ポテトチャレンジ</span><h2>シャカシャカ<span>ポテト！</span></h2></header>
    <ol className="season-steps" aria-label="チャレンジの手順">{['粉を入れる', '連打でシェイク', 'できあがり'].map((step, i) => <li key={step} aria-current={activeStep === i ? 'step' : undefined} data-done={activeStep > i}><b>{activeStep > i ? '✓' : `0${i + 1}`}</b>{step}</li>)}</ol>
    <div className="season-scene">
      <div className="season-halo" aria-hidden="true"/>
      <div className="season-floor-ring" aria-hidden="true"/><div className="season-floor-ring season-floor-ring--outer" aria-hidden="true"/>
      <SeasoningBag phase={phase} flavor={flavor} shakes={shakes} shakeRef={shakeRef}/>
      {phase === 'shaking' && shakes > 0 && <div key={shakes} className="season-shake-burst" aria-hidden="true">
        <span className="season-shake-call">{shakes % 2 ? 'シャカッ' : 'シャカシャカ！'}</span>
        {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--angle': `${i * 30}deg`, '--distance': `${80 + i % 3 * 25}px`, '--i': i } as CSSProperties}/>)}
      </div>}
      <div className="season-flavor-tag"><i/>{flavor.name}<span>{flavor.mark}</span></div>
      {activeStep === 2 && <div className="season-quality" data-grade={result.grade} role="status"><span>{result.english}</span><b>{result.damage}<small> POWER</small></b></div>}
    </div>
    <div className="season-dashboard">
      <p className="season-coach" role="status"><span>すけっと</span>{message}</p>
      {activeStep === 0 ? <fieldset className="season-flavors" disabled={phase !== 'choose' || paused}><legend>好きなフレーバーを選ぼう</legend><div>{SEASONINGS.map(item => <button key={item.id} type="button" aria-pressed={flavor.id === item.id} onClick={() => setFlavor(item)} style={{ '--flavor': item.color } as CSSProperties}><i aria-hidden="true"/><strong>{item.name}</strong><span aria-hidden="true">{flavor.id === item.id ? '✓' : '+'}</span></button>)}</div><p>どの味でもパワーは同じ！</p></fieldset> : <div className="season-scoreboard">
        <div className="season-score-top">
          <span>まぶし度<b>{result.coverage}<small>%</small></b></span>
          <span className="season-shake-count"><ShakeIcon/><b>{shakes}<small>/ {SEASONING_SHAKE_TARGET}</small></b><span>シェイク</span></span>
          <span className="season-time">{activeStep === 2 ? 'できあがり' : 'のこり時間'}<b>{activeStep === 2 ? result.grade === 'perfect' ? '★★★' : result.grade === 'good' ? '★★' : '★' : (remaining / 1000).toFixed(1)}{activeStep < 2 && <small>秒</small>}</b></span>
        </div>
        <div className="season-coating-meter" role="progressbar" aria-label="粉のまぶし度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.coverage}><span style={{ width: `${result.coverage}%` }}/></div>
        <div className="season-milestones"><span data-done={result.coverage >= 40}>40% いい感じ</span><span data-done={result.coverage >= 75}>75% おいしい</span><span data-done={result.coverage === 100}>100% 大成功</span></div>
      </div>}
      <button ref={buttonRef} type="button" className="season-action" disabled={!canAct} onClick={action} onKeyDown={event => {
        if (event.code !== 'Space' && event.code !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) action()
      }}><ShakeIcon/><span>{buttonText}</span><b aria-hidden="true">{phase === 'shaking' ? '↕' : '→'}</b></button>
      <p className="season-input-help">{phase === 'shaking' ? 'ボタンを連続タップ / Space・Enter を連打' : 'タップ / Space・Enter で操作'}</p>
    </div>
    {paused && <div className="season-pause-note" role="status">一時停止中 · ボタンで再開できます</div>}
  </section>
}
