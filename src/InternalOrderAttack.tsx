import { battleDamageTaken, type BattleAllyEffects } from './ellieSpecialRules'
import { BATTLE_ANSWER_CLASS, battleAnswerStyle } from './battleAnswerAppearance'
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { RING_GOOD_MS, RING_APPROACH_MS, ringRadius } from './starLiveRules'
import { battleRhythmPosition } from './battleTiming'
import { RING_FORM_MS, RING_RESTORE_MS, ORDER_READ_MS, ORDER_RESULT_MS, ORDER_SUMMARY_MS, RING_ROUNDS, judgeRingAnswer, ringAnswerTime, smoothMorph, timingLoopPath, timingLoopPoint, type DodgeResult, type OrderQuestion } from './internalOrderRules'
import './internalOrderAttack.css'

type Phase = 'forming' | 'ready' | 'playing' | 'result' | 'summary' | 'restoring'
interface Props {
  questions: OrderQuestion[]
  target: { hp: number } & BattleAllyEffects
  targetIndex: number
  timingRef: RefObject<HTMLDivElement | null>
  barRef: RefObject<HTMLDivElement | null>
  enemyRef: RefObject<HTMLDivElement | null>
  partyCards: RefObject<(HTMLButtonElement | null)[]>
  commandRef: RefObject<HTMLDivElement | null>
  questionRef: RefObject<HTMLDivElement | null>
  getBeat: () => number
  paused: boolean
  onStrike: (result: DodgeResult) => boolean
  onComplete: () => void
  onSound: (sound: 'ring' | 'dodge' | 'hit') => void
}
const VERDICTS = {
  perfect: ['正解！ PERFECT', '回避成功 · ダメージなし · 必殺 +5'],
  dodge: ['正解！ GOOD', '回避成功 · ダメージなし · 必殺 +3'],
  wrong: ['答えが違った！', '正しい答えを確かめて、次の問題へ。'],
  early: ['正解！ でも少し早い', '縮む輪が金色の輪と重なるまで待とう。'],
  late: ['正解！ でも少し遅い', '次は輪が重なる瞬間に答えよう。'],
  timeout: ['時間切れ！', '輪が重なる瞬間に、正しい答えを選ぼう。'],
}

export default function InternalOrderAttack(props: Props) {
  const { questions, timingRef, barRef, commandRef, questionRef, enemyRef, paused } = props
  const [phase, setPhase] = useState<Phase>('forming')
  const [index, setIndex] = useState(0)
  const [result, setResult] = useState<DodgeResult | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [history, setHistory] = useState<DodgeResult[]>([])
  const [countdown, setCountdown] = useState(3)
  const telegraph = useRef<HTMLDivElement>(null)
  const warning = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState(() => document.hidden)
  const svg = useRef<SVGSVGElement>(null)
  const strip = useRef<SVGPathElement>(null)
  const goodZone = useRef<SVGPathElement>(null)
  const perfectZone = useRef<SVGPathElement>(null)
  const marker = useRef<SVGCircleElement>(null)
  const tips = useRef<(SVGCircleElement | null)[]>([])
  const approach = useRef<SVGCircleElement>(null)
  // Glows drawn as wider, fainter copies (strokes or gradient discs) instead of drop-shadow filters on a redrawn SVG.
  const stripGlows = useRef<(SVGPathElement | null)[]>([])
  const markerGlow = useRef<SVGCircleElement>(null)
  const tipGlows = useRef<(SVGCircleElement | null)[]>([])
  const approachGlows = useRef<(SVGCircleElement | null)[]>([])
  const burst = useRef<SVGCircleElement>(null)
  const core = useRef<SVGGElement>(null)
  const choices = useRef<(HTMLButtonElement | null)[]>([])
  const glowId = useId().replace(/:/g, '')
  const phaseRef = useRef<Phase>('forming')
  const indexRef = useRef(0)
  const arrival = useRef<number>(RING_ROUNDS[0].duration)
  const dimensions = useRef({ width: 0, barHeight: 36, ringHeight: 140, radius: 30 })
  const clock = useRef({ value: 0, epoch: performance.now(), running: !paused && !document.hidden })
  const done = useRef(false)
  const alive = useRef(true)
  const markedCards = useRef(new Set<HTMLButtonElement>())
  const callbacks = useRef(props)
  useLayoutEffect(() => { callbacks.current = props })
  const sample = () => clock.current.value + (clock.current.running ? performance.now() - clock.current.epoch : 0)
  const transition = (next: Phase) => {
    phaseRef.current = next
    if (next === 'ready') setCountdown(3)
    clock.current = { value: 0, epoch: performance.now(), running: !callbacks.current.paused && !document.hidden }
    setPhase(next)
  }
  const freeze = () => {
    clock.current = { value: sample(), epoch: performance.now(), running: !callbacks.current.paused && !document.hidden }
  }
  useLayoutEffect(freeze, [paused])
  useEffect(() => {
    if (!paused && !hidden && phase === 'ready') choices.current[0]?.focus({ preventScroll: true })
  }, [phase, paused, hidden])

  const clearCardEffects = () => {
    markedCards.current.forEach(card => { delete card.dataset.orderVerdict })
    markedCards.current.clear()
  }
  const resolve = (choice: string | null, offset: number | null) => {
    const latest = callbacks.current
    if (done.current || phaseRef.current !== 'playing' || latest.paused || document.hidden) return
    const question = latest.questions[indexRef.current]
    const judged = judgeRingAnswer(choice === question.answer, offset, RING_ROUNDS[indexRef.current].damage)
    const next = { ...judged, damage: battleDamageTaken(latest.target, judged.damage) }
    // Lock the phase before applying damage so overlapping pointer/key events resolve once.
    transition('result')
    setResult(next); setSelected(choice)
    setHistory(previous => [...previous, next])
    const card = latest.partyCards.current[latest.targetIndex]
    if (card) { card.dataset.orderVerdict = next.verdict; markedCards.current.add(card) }
    alive.current = latest.onStrike(next)
    latest.onSound(next.damage ? 'hit' : 'dodge')
  }
  const answer = (choice: string) => resolve(choice, sample() - arrival.current)
  const complete = () => {
    if (done.current || callbacks.current.paused || document.hidden) return
    done.current = true
    clearCardEffects()
    callbacks.current.onComplete()
  }
  const liveActions = useRef({ resolve, transition, complete })
  useLayoutEffect(() => { liveActions.current = { resolve, transition, complete } })

  useLayoutEffect(() => {
    const slot = timingRef.current, bar = barRef.current
    if (!slot || !bar) return
    const measure = () => {
      const compact = window.innerHeight <= 700
      dimensions.current = { width: slot.clientWidth, barHeight: bar.offsetHeight, ringHeight: compact ? 116 : 148, radius: compact ? 24 : 31 }
    }
    measure()
    slot.style.height = `${dimensions.current.barHeight}px`
    slot.dataset.ringActive = 'true'
    const observer = new ResizeObserver(measure)
    observer.observe(slot)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect(); window.removeEventListener('resize', measure)
      slot.style.removeProperty('height'); delete slot.dataset.ringActive
      bar.style.removeProperty('opacity')
    }
  }, [timingRef, barRef])

  useEffect(() => {
    const visibility = () => { freeze(); setHidden(document.hidden) }
    document.addEventListener('visibilitychange', visibility)
    let frame = 0
    // Most of the loop is still between phases: write an attribute or style only when its value changes.
    const written = new WeakMap<Element, Map<string, string>>()
    const set = (element: Element | null | undefined, name: string, value: string) => {
      if (!element) return
      let last = written.get(element)
      if (!last) written.set(element, last = new Map())
      if (last.get(name) === value) return
      last.set(name, value)
      if (name.startsWith('--')) (element as HTMLElement).style.setProperty(name, value)
      else if (name.startsWith('style.')) (element as HTMLElement).style.setProperty(name.slice(6), value)
      else element.setAttribute(name, value)
    }
    let shape = ''
    const tick = () => {
      let currentPhase = phaseRef.current
      let elapsed = sample()
      if (!callbacks.current.paused && !document.hidden) {
        if (currentPhase === 'forming' && elapsed >= RING_FORM_MS) {
          liveActions.current.transition('ready')
          callbacks.current.onSound('ring')
        } else if (currentPhase === 'ready' && elapsed >= ORDER_READ_MS) {
          arrival.current = ringAnswerTime(RING_ROUNDS[indexRef.current].duration, callbacks.current.getBeat())
          liveActions.current.transition('playing')
        } else if (currentPhase === 'playing' && elapsed > arrival.current + RING_GOOD_MS) {
          liveActions.current.resolve(null, null)
        } else if (currentPhase === 'result' && elapsed >= ORDER_RESULT_MS && alive.current) {
          clearCardEffects()
          if (indexRef.current === RING_ROUNDS.length - 1) liveActions.current.transition('summary')
          else {
            indexRef.current += 1
            setIndex(indexRef.current); setResult(null); setSelected(null)
            liveActions.current.transition('ready')
          }
        } else if (currentPhase === 'summary' && elapsed >= ORDER_SUMMARY_MS) liveActions.current.transition('restoring')
        else if (currentPhase === 'restoring' && elapsed >= RING_RESTORE_MS) liveActions.current.complete()
      }
      currentPhase = phaseRef.current
      elapsed = sample()
      const progress = currentPhase === 'forming' ? Math.min(1, elapsed / RING_FORM_MS) : currentPhase === 'restoring' ? Math.max(0, 1 - elapsed / RING_RESTORE_MS) : 1
      const morph = smoothMorph((progress - .12) / .88)
      const opacity = Math.min(1, progress / .12)
      const { width, barHeight, ringHeight, radius } = dimensions.current
      const thickness = (barHeight - 4) * (1 - morph) + 4 * morph
      // Make room before the strip bends so its ends never cross the question text.
      const length = (width - 36) * (1 - morph) + Math.PI * 2 * radius * morph
      const arcHeight = morph < .00001 ? 0 : length / (2 * Math.PI * morph) * (1 - Math.cos(Math.PI * morph))
      const height = Math.max(barHeight + (ringHeight - barHeight) * smoothMorph(Math.min(1, morph * 1.8)), arcHeight + thickness + 4)
      const slot = callbacks.current.timingRef.current, bar = callbacks.current.barRef.current
      set(slot, 'style.height', `${height}px`)
      set(bar, 'style.opacity', String(1 - opacity))
      set(svg.current, 'viewBox', `0 0 ${width} ${height}`)
      set(svg.current, 'style.opacity', String(opacity))
      set(svg.current, 'data-morph', morph.toFixed(3))
      // The loop's shape only changes while it forms or unwinds (or on resize); skip rebuilding the paths otherwise.
      const nextShape = `${morph}|${width}|${height}|${radius}`
      if (nextShape !== shape) {
        shape = nextShape
        const loop = timingLoopPath(morph, width, height, radius)
        set(strip.current, 'd', loop)
        set(strip.current, 'stroke-width', String(thickness))
        set(strip.current, 'stroke', `color-mix(in srgb, #1d1835 ${100 * (1 - morph)}%, #f1d28e)`)
        stripGlows.current.forEach((glow, i) => { set(glow, 'd', loop); set(glow, 'stroke-width', String(thickness + [8, 20][i])) })
        for (const [path, start, end] of [[goodZone.current, .22, .78], [perfectZone.current, .35, .65]] as const) {
          set(path, 'd', timingLoopPath(morph, width, height, radius, start, end))
          set(path, 'stroke-width', String(thickness - 1))
          set(path, 'opacity', String(1 - morph))
        }
        tips.current.forEach((tip, i) => {
          const point = timingLoopPoint(i, morph, width, height, radius)
          for (const element of [tip, tipGlows.current[i]]) {
            set(element, 'cx', String(point.x)); set(element, 'cy', String(point.y))
            set(element, 'opacity', String(Math.sin(morph * Math.PI)))
          }
        })
        set(core.current, 'transform', `translate(${width / 2} ${height / 2})`)
        set(core.current, 'opacity', String(morph ** 4))
      }
      // The bar's marker is hidden once the loop is closed (opacity 0); it stops moving there.
      if (morph < 1) {
        const markerPoint = timingLoopPoint(battleRhythmPosition(callbacks.current.getBeat()) / 100, morph, width, height, radius)
        for (const element of [marker.current, markerGlow.current]) {
          set(element, 'cx', String(markerPoint.x)); set(element, 'cy', String(markerPoint.y))
          set(element, 'opacity', String(1 - morph))
        }
      } else for (const element of [marker.current, markerGlow.current]) set(element, 'opacity', '0')
      const remaining = arrival.current - elapsed
      const charging = currentPhase === 'forming' || currentPhase === 'ready' || currentPhase === 'playing'
      const charge = currentPhase === 'playing' ? .35 + .65 * Math.min(1, elapsed / arrival.current) : currentPhase === 'ready' ? .15 + .2 * Math.min(1, elapsed / ORDER_READ_MS) : .1
      if (currentPhase === 'playing') setCountdown(remaining <= RING_GOOD_MS ? 0 : Math.max(1, Math.ceil(remaining / (arrival.current / 3))))
      for (const element of [telegraph.current, warning.current]) {
        set(element, '--attack-charge', String(charge))
        set(element, 'data-imminent', String(charging && currentPhase === 'playing' && remaining <= 800))
      }
      for (const element of [approach.current, ...approachGlows.current]) {
        set(element, 'cx', String(width / 2)); set(element, 'cy', String(height / 2))
        set(element, 'r', String(ringRadius(currentPhase === 'playing' ? remaining : RING_APPROACH_MS) * radius / 62))
        set(element, 'opacity', String(currentPhase === 'playing' ? Math.min(1, elapsed / 220) : 0))
        set(element, 'data-close', String(Math.abs(remaining) <= RING_GOOD_MS))
      }
      if (burst.current) {
        const t = Math.min(1, elapsed / 550)
        set(burst.current, 'cx', String(width / 2)); set(burst.current, 'cy', String(height / 2))
        set(burst.current, 'r', String(radius * (1 + t * .9)))
        set(burst.current, 'opacity', String(currentPhase === 'result' ? (1 - t) * .8 : 0))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); clearCardEffects(); document.removeEventListener('visibilitychange', visibility) }
  }, [])

  const question = questions[index]
  const successes = history.filter(item => item.damage === 0).length
  const damage = history.reduce((sum, item) => sum + item.damage, 0)
  const canAnswer = phase === 'playing' && !paused && !hidden
  const status = phase === 'forming' ? '敵が反撃準備！ バーが輪に変わる…' : phase === 'restoring' ? '輪がほどけて、元のリズムへ' : phase === 'summary' ? `${successes} / 3 回避成功 · 被ダメージ ${damage}` : phase === 'result' && result ? VERDICTS[result.verdict][0] : phase === 'ready' ? '敵が力をためている… 答えを見つけよう' : '反撃が迫る！ 輪が重なる瞬間に正解を！'
  const controls = <div className="order-quiz-controls" data-phase={phase} data-verdict={result?.verdict} onKeyDown={event => {
    if (event.repeat && ['Space', 'Enter', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'].includes(event.code)) { event.preventDefault(); return }
    const choiceIndex = /^[1-4]$/.test(event.key) ? Number(event.key) - 1 : -1
    if (choiceIndex >= 0) { event.preventDefault(); answer(question.choices[choiceIndex]) }
  }}>
    <div className="order-quiz-cue" role="status" aria-live="polite" aria-atomic="true"><strong>{status}</strong><span>{phase === 'result' && result ? result.damage ? `HP −${result.damage} · 正解：${question.answer}` : VERDICTS[result.verdict][1] : phase === 'summary' || phase === 'restoring' ? `必殺 +${history.reduce((sum, item) => sum + item.charge, 0)}` : `${index + 1} / 3`}</span></div>
    <div className="order-quiz-choices battle-answer-choices grid grid-cols-2 gap-2">
      {question.choices.map((choice, i) => <button key={`${index}-${choice}`} ref={element => { choices.current[i] = element }} type="button" className={`${BATTLE_ANSWER_CLASS} order-answer`}
        data-result={result && choice === question.answer ? 'correct' : selected === choice ? 'wrong' : undefined}
        style={battleAnswerStyle(!!result, selected === choice, !!result && choice === question.answer)}
        aria-disabled={!canAnswer} data-correct={!!result && choice === question.answer} data-wrong={selected === choice && choice !== question.answer}
        onPointerDown={event => { if (event.button === 0) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); answer(choice) } }}
        onClick={event => { if (event.detail === 0) answer(choice) }}>
        {result && choice === question.answer ? '✓ ' : selected === choice ? '× ' : ''}<span>{choice}</span>
      </button>)}
    </div>
    <div className="order-quiz-footer"><span>{phase === 'result' ? question.note : '正解 ＋ 輪のタイミングで回避 · キー 1〜4'}</span><span className="order-inline-progress" aria-label={`3問中${history.length}問終了`}>{RING_ROUNDS.map((_, i) => <i key={i} data-result={history[i] ? history[i].damage ? 'hit' : 'dodge' : i === index ? 'active' : 'pending'} />)}</span></div>
  </div>
  return <>
    {enemyRef.current && (phase === 'forming' || phase === 'ready' || phase === 'playing') && createPortal(<div ref={telegraph} className="internal-attack-telegraph" data-phase={phase} data-paused={paused || hidden} aria-hidden="true">
      <div className="internal-attack-glow" />
      <div className="internal-attack-orbit" /><div className="internal-attack-orbit internal-attack-orbit--inner" />
      {Array.from({ length: 8 }, (_, i) => <i key={i} className="internal-attack-spark" style={{ '--ray': `${i * 45}deg` } as CSSProperties} />)}
      <span className="internal-attack-caption">{phase === 'playing' ? '反撃が迫る！' : '反撃を準備中…'}</span>
    </div>, enemyRef.current)}
    {timingRef.current && createPortal(<div className="internal-timing-loop" data-phase={phase} data-paused={paused || hidden} data-verdict={result?.verdict} role="img" aria-label="輪のタイミングバー。縮む光の輪が金色の輪に重なったら、正しい答えを選ぼう。">
      {(phase === 'ready' || phase === 'playing') && <div ref={warning} className="internal-attack-warning" data-phase={phase} aria-hidden="true"><span>{phase === 'ready' ? '⚠ 反撃予告' : countdown === 0 ? '今！ 正しい答えで回避' : '⚠ 敵の反撃が迫る'}</span><i /><i /></div>}
      <svg ref={svg} className="internal-loop-svg" aria-hidden="true">
        <defs>
          <radialGradient id={`${glowId}-marker`}><stop offset=".29" stopColor="#4ade80" stopOpacity=".26" /><stop offset=".41" stopColor="#4ade80" stopOpacity=".18" /><stop offset=".53" stopColor="#4ade80" stopOpacity=".11" /><stop offset=".65" stopColor="#4ade80" stopOpacity=".058" /><stop offset=".76" stopColor="#4ade80" stopOpacity=".027" /><stop offset=".88" stopColor="#4ade80" stopOpacity=".012" /><stop offset="1" stopColor="#4ade80" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${glowId}-tip`}><stop offset=".25" stopColor="#ffdc80" stopOpacity=".21" /><stop offset=".375" stopColor="#ffdc80" stopOpacity=".15" /><stop offset=".5" stopColor="#ffdc80" stopOpacity=".09" /><stop offset=".625" stopColor="#ffdc80" stopOpacity=".05" /><stop offset=".75" stopColor="#ffdc80" stopOpacity=".023" /><stop offset=".875" stopColor="#ffdc80" stopOpacity=".01" /><stop offset="1" stopColor="#ffdc80" stopOpacity="0" /></radialGradient>
        </defs>
        {[0, 1].map(i => <path key={i} ref={element => { stripGlows.current[i] = element }} className={`internal-loop-strip internal-loop-strip-glow internal-loop-strip-glow--${i}`} />)}
        <path ref={strip} className="internal-loop-strip" />
        <path ref={goodZone} className="internal-loop-zone" stroke="#426950" />
        <path ref={perfectZone} className="internal-loop-zone" stroke="#ae9254" />
        <circle ref={markerGlow} r="17" fill={`url(#${glowId}-marker)`} />
        <circle ref={marker} r="5" className="internal-loop-marker" />
        {[0, 1].map(i => <circle key={i} ref={element => { tipGlows.current[i] = element }} r="16" className="internal-loop-tip-glow" fill={`url(#${glowId}-tip)`} />)}
        {[0, 1].map(i => <circle key={i} ref={element => { tips.current[i] = element }} r="4" className="internal-loop-tip" />)}
        {[0, 1].map(i => <circle key={i} ref={element => { approachGlows.current[i] = element }} className={`internal-loop-approach-glow internal-loop-approach-glow--${i}`} />)}
        <circle ref={approach} className="internal-loop-approach" />
        <circle ref={burst} className="internal-loop-burst" />
        <g ref={core} className="internal-loop-core"><text y="-3">{phase === 'result' ? result?.damage ? 'MISS' : result?.verdict === 'perfect' ? 'JUST' : 'GOOD' : phase === 'summary' || phase === 'restoring' ? 'CLEAR' : phase === 'playing' ? countdown === 0 ? '今！' : countdown : '!'}</text><text y="12" className="internal-loop-subtitle">{phase === 'ready' ? '攻撃予告' : phase === 'playing' ? countdown === 0 ? '答えて！' : '攻撃まで' : phase === 'result' ? result?.damage ? '次へ' : '回避！' : 'RHYTHM'}</text></g>
      </svg>
      {phase === 'result' && result && <div key={index} className="internal-result-fx" data-success={result.damage === 0} data-perfect={result.verdict === 'perfect'} aria-hidden="true">
        <div className="internal-result-aura" />
        <div className="internal-result-waves">{[0, 1, 2].map(i => <i key={i} style={{ '--wave': i } as CSSProperties} />)}</div>
        <div className="internal-result-particles">{Array.from({ length: result.verdict === 'perfect' ? 18 : 12 }, (_, i) => {
          const angle = i * Math.PI * 2 / (result.verdict === 'perfect' ? 18 : 12)
          return <i key={i} style={{ '--dx': `${Math.cos(angle) * (90 + i % 3 * 24)}px`, '--dy': `${Math.sin(angle) * (38 + i % 3 * 12)}px`, '--angle': `${angle}rad`, '--delay': `${i % 3 * 35}ms` } as CSSProperties} />
        })}</div>
        <div className="internal-result-slash" />
        <div className="internal-result-label">
          <strong>{result.damage ? 'MISS!' : result.verdict === 'perfect' ? 'PERFECT!' : 'GOOD!'}</strong>
          <span>{result.damage ? `HP −${result.damage}` : '回避成功！'}</span>
        </div>
      </div>}
    </div>, timingRef.current)}
    {questionRef.current && createPortal(<span className="order-question">{question.text}</span>, questionRef.current)}
    {commandRef.current && createPortal(controls, commandRef.current)}
  </>
}
