import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import stepAImg from './assets/council-journey/companions-step-a.png'
import stepBImg from './assets/council-journey/companions-step-b.png'
import { STAIR_DIRECTIONS, STAIR_GOAL, STAIR_POINTS, STEP_DURATION, STUMBLE_DURATION, createStairChase, startStairChase, advanceStairChase, takeStairStep, pauseStairChase, type StairChase, type StairDirection } from './councilChaseRules'
import { PAST_COUNCIL_APPROACH_LINES } from './pastStoryContent'
import type { DialogueLine } from './storyContent'
import './pastCouncilJourney.css'

const limit = (value: number) => Math.max(0, Math.min(1, value))
const smooth = (value: number) => { const t = limit(value); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Per-frame DOM writes are skipped when the value is already there.
const setAttr = (el: Element | null | undefined, name: string, value: string) => { if (el && el.getAttribute(name) !== value) el.setAttribute(name, value) }
const setVar = (el: HTMLElement | null | undefined, name: string, value: string) => { if (el && el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value) }
// The world art spans every step and the door; only its HTML wrapper moves, so the camera is a compositor transform.
const WORLD_X = Math.min(...STAIR_POINTS.map(point => point.x)) - 60, WORLD_Y = STAIR_POINTS[STAIR_GOAL].y - 150
const WORLD_W = Math.max(...STAIR_POINTS.map(point => point.x)) + 60 - WORLD_X, WORLD_H = 80 - WORLD_Y

interface Props {
  onDone: () => void
  renderDialogue: (lines: DialogueLine[], onDone: () => void) => ReactNode
  renderAudio?: (racing: boolean) => ReactNode
  introLines?: DialogueLine[]
}
export default function PastCouncilJourney({ onDone, renderDialogue, renderAudio, introLines = PAST_COUNCIL_APPROACH_LINES }: Props) {
  const [scene, setScene] = useState<'intro' | 'dialogue' | 'ready'>('intro')
  const sceneRef = useRef(scene)
  sceneRef.current = scene
  const introElapsed = useRef(0)
  const [game, setGame] = useState(createStairChase)
  const gameRef = useRef(game)
  const [ready, setReady] = useState(false)
  const readyRef = useRef(ready)
  readyRef.current = ready
  const [leaving, setLeaving] = useState(false)
  const [arrived, setArrived] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const actorRef = useRef<HTMLDivElement>(null)
  const actorBodyRef = useRef<HTMLDivElement>(null)
  const poseRefs = useRef<(SVGSVGElement | null)[]>([])
  const smokeRef = useRef<HTMLDivElement>(null)
  const smokeScaleRef = useRef<HTMLDivElement>(null)
  const stunRef = useRef<HTMLElement>(null)
  const smokeMeterRef = useRef<HTMLDivElement>(null)
  const dangerRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const callback = useRef(onDone)
  callback.current = onDone
  const completed = useRef(false)
  const clock = useRef(0)
  const tween = useRef({ from: 0, to: 0, start: 0 })
  const id = useId().replace(/:/g, '')
  const nextDirection = STAIR_DIRECTIONS[game.step]

  const commit = (next: StairChase, notify = true) => {
    gameRef.current = next
    if (notify) setGame(next)
  }
  const step = (direction: StairDirection) => {
    if (document.hidden || countdown !== null || scene !== 'ready') return
    const before = gameRef.current
    const result = takeStairStep(before, direction)
    if (result.outcome === 'ignored') return
    if (dialogRef.current) dialogRef.current.dataset.inputReady = 'false'
    if (result.state.step > before.step) tween.current = { from: before.step, to: result.state.step, start: clock.current }
    commit(result.state)
  }
  const begin = () => {
    if (!ready || countdown !== null || scene !== 'ready') return
    const fresh = createStairChase()
    commit(fresh)
    tween.current = { from: 0, to: 0, start: clock.current }
    setArrived(false)
    setCountdown(3)
    dialogRef.current?.focus({ preventScroll: true })
  }
  const pause = () => {
    commit(pauseStairChase(gameRef.current, !gameRef.current.paused))
  }
  const keys = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.repeat || event.nativeEvent.isComposing) return
    const key = event.key.toLowerCase()
    if (key === 'arrowleft' || key === 'a' || key === 'arrowright' || key === 'd') {
      event.preventDefault()
      step(key === 'arrowleft' || key === 'a' ? 'left' : 'right')
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    let cancelled = false
    Promise.all([stepAImg, stepBImg].map(src => { const img = new Image(); img.src = src; return img.decode().catch(() => {}) }))
      .then(() => { if (!cancelled) setReady(true) })
    const visibility = () => {
      dialog.dataset.hidden = String(document.hidden)
      if (document.hidden && gameRef.current.phase === 'playing') commit(pauseStairChase(gameRef.current, true))
    }
    document.addEventListener('visibilitychange', visibility)
    return () => { cancelled = true; dialog.close(); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  useEffect(() => { if (ready && scene === 'ready') startRef.current?.focus({ preventScroll: true }) }, [ready, scene])
  useEffect(() => {
    if (countdown === null) return
    let remaining = .65, previous = performance.now(), raf = 0
    const resetFrame = () => { previous = performance.now() }
    document.addEventListener('visibilitychange', resetFrame)
    const tick = (now: number) => {
      if (!document.hidden) remaining -= Math.max(0, (now - previous) / 1000)
      previous = now
      if (remaining <= 0) {
        if (countdown === 1) { commit(startStairChase(gameRef.current)); setCountdown(null) }
        else setCountdown(countdown - 1)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resetFrame) }
  }, [countdown])
  useEffect(() => {
    if (game.phase === 'caught' || game.paused || arrived) actionRef.current?.focus({ preventScroll: true })
  }, [game.phase, game.paused, arrived])
  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => { if (!completed.current) { completed.current = true; callback.current() } }, 850)
    return () => window.clearTimeout(timer)
  }, [leaving])

  useEffect(() => {
    const canvas = canvasRef.current!, dialog = dialogRef.current!
    let width = canvas.clientWidth, height = canvas.clientHeight
    // Sizes change only here; each frame then moves the world, actor and smoke layers by transform alone.
    const layout = () => {
      setVar(worldRef.current, '--chase-s', String(Math.min(width / 400, height / 500, 1.32)))
      setVar(smokeScaleRef.current, '--chase-w', `${width}px`); setVar(smokeScaleRef.current, '--chase-h', `${height}px`)
      setVar(smokeScaleRef.current, '--chase-k', String(Math.min(1, height / 400)))
    }
    layout()
    const resize = new ResizeObserver(([entry]) => { width = entry.contentRect.width; height = entry.contentRect.height; layout() })
    resize.observe(canvas)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const written = new Map<Element, string>()
    const put = (el: HTMLElement | SVGSVGElement | null | undefined, name: 'transform' | 'opacity', value: string) => { if (el && written.get(el) !== value) { written.set(el, value); el.style[name] = value } }
    const dpr = window.devicePixelRatio || 1, snap = (value: number) => Math.round(value * dpr) / dpr
    let previous = performance.now(), raf = 0, finishedArrival = false, meterWidth = ''
    const resetFrame = () => { previous = performance.now() }
    document.addEventListener('visibilitychange', resetFrame)
    const tick = (now: number) => {
      // A long stall counts as at most 0.1s, so a hitch cannot hand the smoke a free lead.
      const dt = Math.min(.1, Math.max(0, (now - previous) / 1000))
      previous = now
      const before = gameRef.current
      const frozen = document.hidden || before.paused
      if (!frozen) clock.current += dt
      if (sceneRef.current === 'intro' && readyRef.current && !document.hidden) {
        introElapsed.current += dt
        if (introElapsed.current >= 4.2) {
          sceneRef.current = 'dialogue'
          setScene('dialogue')
        }
      }
      const introduction = sceneRef.current === 'intro'
      const intro = smooth(introElapsed.current / 4.2)
      // Only the intro overlay reads --chase-intro and only the edge glow reads --chase-danger, so they are set there.
      setVar(introRef.current, '--chase-intro', String(intro))
      const next = frozen ? before : advanceStairChase(before, dt)
      if (next !== before) commit(next, next.phase !== before.phase || before.stun > 0 && next.stun === 0)
      setAttr(dialog, 'data-input-ready', String(next.phase === 'playing' && !next.paused && next.cooldown <= .0001))
      setAttr(dialog, 'data-stunned', String(next.stun > 0))
      setVar(stunRef.current, '--chase-stun', String(next.stun / STUMBLE_DURATION))
      if (next.phase !== 'won') finishedArrival = false
      const motion = tween.current
      const p = reduce ? 1 : smooth((clock.current - motion.start) / STEP_DURATION)
      const from = STAIR_POINTS[motion.from], to = STAIR_POINTS[motion.to]
      const x = mix(from.x, to.x, p), y = mix(from.y, to.y, p)
      const scale = Math.min(width / 400, height / 500, 1.32)
      const actorY = height * .68
      const ahead = STAIR_POINTS[Math.min(STAIR_GOAL, next.step + 1)]
      const cameraX = width / 2 - (x * .72 + ahead.x * .28) * scale
      const cameraY = actorY - y * scale + (introduction && !reduce ? Math.sin(intro * Math.PI) * 70 * scale : 0)
      put(worldRef.current, 'transform', `translate3d(${snap(cameraX)}px, ${snap(cameraY)}px, 0)`)
      put(actorRef.current, 'transform', `translate3d(${snap(x * scale)}px, ${snap((y - 5) * scale)}px, 0)`)
      const moving = p < 1 && motion.from !== motion.to
      const direction = motion.to > 0 ? STAIR_DIRECTIONS[motion.to - 1] : 'right'
      const lift = moving && !reduce ? Math.sin(p * Math.PI) * 5 : 0
      put(actorBodyRef.current, 'transform', `translate3d(0, ${snap(-lift * scale)}px, 0) scaleX(${direction === 'left' ? -1 : 1})`)
      const pose = moving && p >= .5 && !reduce ? 1 : 0
      poseRefs.current.forEach((el, i) => put(el, 'opacity', i === pose ? '1' : '0'))
      const gap = next.step - next.smoke
      const danger = limit(1 - (gap - .3) / 8)
      const smokeY = introduction
        ? mix(height + 170, actorY + 105 * scale, intro)
        : Math.min(height + 30, actorY + Math.max(0, gap) * 19 * scale + 30)
      put(smokeRef.current, 'transform', `translate3d(0, ${snap(smokeY)}px, 0)`)
      setVar(dangerRef.current, '--chase-danger', String(danger))
      if (smokeMeterRef.current) {
        const fill = `${danger * 100}%`
        if (fill !== meterWidth) { smokeMeterRef.current.style.width = fill; meterWidth = fill }
        setAttr(smokeMeterRef.current.parentElement, 'aria-valuenow', String(Math.round(danger * 100)))
      }
      if (next.phase === 'won' && p === 1 && !finishedArrival) { finishedArrival = true; setArrived(true) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); resize.disconnect(); document.removeEventListener('visibilitychange', resetFrame) }
  }, [])

  const overlay = scene === 'ready' && (game.phase === 'ready' && countdown === null || game.phase === 'caught' || game.paused || arrived)
  return <dialog ref={dialogRef} tabIndex={-1} className="past-council-journey stair-chase" data-phase={game.phase}
    data-scene={scene} data-overlay={overlay} data-assets-ready={ready} data-paused={game.paused} data-leaving={leaving} aria-label="学友会室への脱出" onKeyDown={keys}
    onCancel={event => { event.preventDefault(); if (gameRef.current.phase === 'playing' && !gameRef.current.paused) pause() }}>
    <header className="chase-header">
      <div><span>学友会室への階段</span><h1 id="stair-chase-title">黒い煙から逃げきれ！</h1></div>
      <div className="chase-header-actions">
        {renderAudio?.(scene === 'ready' && (countdown !== null || game.phase === 'playing' && !game.paused))}
        <button type="button" className="chase-pause" disabled={game.phase !== 'playing' || game.paused} onClick={pause} aria-label="一時停止">Ⅱ</button>
      </div>
    </header>
    <div className="chase-progress"><span>あと <strong>{STAIR_GOAL - game.step}</strong> 段</span>
      <div className="chase-route" role="progressbar" aria-label="学友会室までの進み具合" aria-valuemin={0} aria-valuemax={STAIR_GOAL} aria-valuenow={game.step}>
        <i style={{ width: `${game.step / STAIR_GOAL * 100}%` }} />
      </div><span className="chase-door-label">学友会室</span>
    </div>
    <div className="chase-stage">
      <div ref={canvasRef} className="chase-canvas" aria-hidden="true">
        <svg className="chase-wall">
          <defs><linearGradient id={`${id}-wall`} x2="0" y2="1"><stop stopColor="#303442" /><stop offset="1" stopColor="#161b29" /></linearGradient></defs>
          <rect width="100%" height="100%" fill={`url(#${id}-wall)`} />
          <g className="chase-wall-detail" stroke="#b3a995" fill="none" opacity=".12">
            <path d="M30 0V140H116V0M30 55H116M73 0V140M484 0V140H570V0M484 55H570M527 0V140" strokeWidth="5" />
            <path d="M0 158H600M0 164H600M0 300H600M0 306H600" />
          </g>
        </svg>
        <div ref={worldRef} className="chase-world">
          <svg className="chase-world-art" viewBox={`${WORLD_X} ${WORLD_Y} ${WORLD_W} ${WORLD_H}`} style={{ '--x': WORLD_X, '--y': WORLD_Y, '--w': WORLD_W, '--h': WORLD_H } as CSSProperties}>
            <defs>
              <linearGradient id={`${id}-tread`} x2="0" y2="1"><stop stopColor="#e7d7b5" /><stop offset="1" stopColor="#b4a084" /></linearGradient>
              <linearGradient id={`${id}-door`} x2="1" y2="1"><stop stopColor="#b3996e" /><stop offset="1" stopColor="#6a513b" /></linearGradient>
            </defs>
            <path d={STAIR_POINTS.map((point, i) => `${i ? 'L' : 'M'}${point.x},${point.y + 24}`).join(' ')} stroke="#0d121f" strokeWidth="82" strokeLinejoin="round" fill="none" />
            {[...STAIR_POINTS].map((point, i) => ({ point, i })).reverse().map(({ point, i }) => {
              const next = i === game.step + 1, passed = i <= game.step
              return <g key={i} transform={`translate(${point.x} ${point.y})`} className={next ? 'chase-next-step' : ''}>
                <path d="M-49-17H32L51 1H-30Z" fill={next ? '#ffe6a4' : passed ? '#bab29f' : `url(#${id}-tread)`} stroke={next ? '#fff2c7' : '#504b46'} strokeWidth={next ? 2.5 : 1} />
                <path d="M-30 1H51V22H-30Z" fill="#746e67" stroke="#49494b" />
                <path d="M-49-17L-30 1V22L-49 4Z" fill="#454951" />
                <path d="M-29 3H50" stroke={next ? '#f8cb72' : '#d2bf9e'} opacity=".75" />
                {next && <text x="0" y="-4" textAnchor="middle" fill="#594630" fontSize="21" fontWeight="800">{nextDirection === 'left' ? '↖' : '↗'}</text>}
              </g>
            })}
            <g transform={`translate(${STAIR_POINTS[STAIR_GOAL].x - 12} ${STAIR_POINTS[STAIR_GOAL].y - 126})`} className="chase-goal-door">
              <rect x="-40" y="-12" width="112" height="148" rx="3" fill="#252331" stroke="#c9b687" strokeWidth="4" />
              <rect x="-33" y="-5" width="98" height="137" fill={`url(#${id}-door)`} />
              <rect x="-20" y="12" width="74" height="25" rx="2" fill="#f1e7cf" />
              <text x="17" y="29" textAnchor="middle" fontSize="13" fill="#43382c" fontFamily="serif">学友会室</text>
              <path d="M-23 50H55V120H-23Z" fill="none" stroke="#463f36" strokeWidth="2" />
              <circle cx="48" cy="73" r="4" fill="#f7d890" /><path d="M-30 133H63" stroke="#ffde87" strokeWidth="5" />
            </g>
          </svg>
          <div ref={actorRef} className="chase-actor">
            <svg className="chase-actor-shadow" viewBox="-25 -5 50 14"><ellipse cy="2" rx="25" ry="7" fill="#0b1021" opacity=".35" /></svg>
            <div ref={actorBodyRef} className="chase-actor-body">
              {[stepAImg, stepBImg].map((src, i) => <svg key={src} ref={el => { poseRefs.current[i] = el }} className="chase-actor-pose" viewBox="0 130 566 780" style={{ opacity: i === 0 ? 1 : 0 }}><image href={src} width="1536" height="1024" /></svg>)}
            </div>
          </div>
        </div>
        <div ref={smokeRef} className="chase-smoke">
          <div ref={smokeScaleRef} className="chase-smoke-scale">
            <svg className="chase-smoke-base"><g transform="translate(0 80)">
              <rect y="0" width="100%" height="1400" fill="#070912" />
              <path d="M0-15Q80-70 165-13T330-12T510-15T720-8V1400H0Z" fill="#070912" />
            </g></svg>
            {Array.from({ length: 15 }, (_, i) => {
              const rx = 56 + i % 4 * 12, ry = 42 + i % 5 * 8, cy = -12 - i % 3 * 17
              return <i key={i} className="chase-smoke-roll" style={{ left: `calc(${i * 8 - 6}% - ${rx}px)`, top: cy - ry, width: rx * 2, height: ry * 2, '--smoke-delay': `${-i * .43}s`, '--smoke-speed': `${2.5 + i % 4 * .5}s` } as CSSProperties} />
            })}
            <svg className="chase-smoke-wisp" viewBox="-20 -190 400 240"><path d="M0 30Q75-30 28-110Q-9-159 60-173Q25-141 78-103Q112-69 90 30M250 20Q320-16 287-104Q268-156 330-175Q304-125 344-89Q367-38 350 35" fill="#161221" opacity=".8" /></svg>
          </div>
        </div>
      </div>
      <div ref={dangerRef} className="chase-danger-edge" aria-hidden="true" />
      {game.phase === 'playing' && !game.paused && <div className="chase-next-cue"><span>次の段</span><strong>{nextDirection === 'left' ? '↖ ひだり' : 'みぎ ↗'}</strong></div>}
      {game.stun > 0 && !overlay && <div className="chase-stumble" role="status"><strong>足がすくんだ！ 動けない…</strong><span>煙が近づいてくる！</span><i><b ref={stunRef} /></i></div>}
      {countdown !== null && <div className="chase-countdown" aria-live="polite"><strong key={countdown}>{countdown}</strong><span>光る段の向きへ！</span></div>}
      {overlay && <div className="chase-overlay"><section className="chase-card" aria-live="polite">
        {game.paused ? <><span className="chase-card-kicker">ひと休み</span><h2>一時停止中</h2><p>煙も止まっています。<br />準備ができたら、続きを進もう。</p><button ref={actionRef} onClick={() => { commit(pauseStairChase(gameRef.current, false)); dialogRef.current?.focus({ preventScroll: true }) }}>つづける</button></>
          : game.phase === 'caught' ? <><span className="chase-card-kicker">黒い煙に追いつかれた！</span><h2>ゲームオーバー</h2><p>階段の入口から、もう一度。<br />次の段の向きをよく見て進もう！</p><button ref={actionRef} onClick={begin}>最初からやり直す</button></>
          : arrived ? <><span className="chase-card-kicker">黒い煙を振りきった！</span><h2>学友会室に到着！</h2><p>扉の向こうに、誰かの気配がする。</p><button ref={actionRef} disabled={leaving} onClick={() => setLeaving(true)}>学友会室に入る →</button></>
          : <><span className="chase-card-kicker">黒い霧が、すぐ後ろまで来ている。</span><h2>学友会室まで逃げよう！</h2><p>光る段の向きに合わせて<br /><b>「← ひだり」「みぎ →」</b>を押そう。</p><div className="chase-example" aria-hidden="true"><span>↗</span><span>↖</span><span>↗</span><span>↖</span></div><p className="chase-rules">方向ミスで<b>1.6秒ストップ</b>。<br />煙に追いつかれたら、最初から！</p><p className="chase-small">キーボードの ← → ／ A D でも操作できます。</p><button ref={startRef} disabled={!ready} onClick={begin}>{ready ? 'ゲームスタート' : '準備しています…'}</button></>}
      </section></div>}
    </div>
    <footer className="chase-controls">
      <div className="chase-threat"><span>黒い煙</span><div role="progressbar" aria-label="黒い煙の接近度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><i ref={smokeMeterRef} /></div><small>近づくほど危険</small></div>
      <div className="chase-buttons">
        <button type="button" disabled={game.phase !== 'playing' || game.paused} onClick={() => step('left')} aria-label="ひだりへ登る"><strong>←</strong><span>ひだり</span></button>
        <button type="button" disabled={game.phase !== 'playing' || game.paused} onClick={() => step('right')} aria-label="みぎへ登る"><span>みぎ</span><strong>→</strong></button>
      </div>
    </footer>
    {scene === 'intro' && <div ref={introRef} className="chase-intro" role="status" aria-label="階段の下から黒い霧が押し寄せてくる"><div className="chase-intro-beam" /><div className="chase-intro-darkness" /><div className="chase-intro-letterbox" /></div>}
    {scene === 'dialogue' && <div className="chase-conversation">{renderDialogue(introLines, () => setScene('ready'))}</div>}
    <div className="chase-arrival-light" aria-hidden="true" />
  </dialog>
}
