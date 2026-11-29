import { SmokeEntryVeil, type SmokeEntry } from './SmokeEntryTransition'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import SmokePurificationScene, { type SmokeSceneSignal } from './SmokePurificationScene'
import SmokeReturnTransition from './SmokeReturnTransition'
import { advanceSmokeGame, createSmokeGame, MEMORY_LIGHTS, PULSE_PERIOD, PULSE_TARGET, PULSE_WINDOW, replaySmokeMemory, revealedSmokeLight, smokeDefinition, smokeDuration, smokePulsePosition, smokePulseQuality, smokePurity, startSmokeGame, strikeSmoke, WIND_LAYOUTS, type PastSmokeId, type SmokeGameState, type SmokeSound } from './pastSmokeRules'
import ryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import './pastSmoke.css'

interface Props { entry?: SmokeEntry; onEntryDone?: () => void; id: PastSmokeId; clearedCount: number; onClear: () => void; onExit: () => void; onSound?: (sound: SmokeSound) => void; audioControl?: React.ReactNode }
const portraits = { ryu, suketto, ellie }
const companionNames = { ryu: 'りゅうりゅうくん', suketto: 'すけっと', ellie: 'エリーちゃん' }

// Only these small parts read the advancing clock. They receive every published
// state at the same cadence; the dialog itself re-renders on hits and phase changes.
interface LiveGame { current: SmokeGameState; listeners: Set<(game: SmokeGameState) => void> }
function useLiveGame(live: LiveGame) {
  const [game, setGame] = useState(live.current)
  useLayoutEffect(() => { live.listeners.add(setGame); setGame(live.current); return () => { live.listeners.delete(setGame) } }, [live])
  return game
}
const pulseSpent = (game: SmokeGameState) => game.lastPulse === Math.floor(game.elapsed / PULSE_PERIOD)
const pulseReadyNow = (game: SmokeGameState) => smokePulseQuality(game.elapsed) !== 'miss' && !pulseSpent(game)
const erf = (x: number) => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y }
// The ready glow is painted as radial-gradient rings: a stroke of half-width h and alpha a, spread like the former
// drop-shadow(0 0 9px rgba(color, .55)), which was recomputed over the whole dial at every ring update.
function glowStops(r: number, h: number, a: number) {
  const reach = h + 10
  return Array.from({ length: 13 }, (_, i) => {
    const d = -reach + i * reach / 6, level = (erf((d + h) / (4.5 * Math.SQRT2)) - erf((d - h) / (4.5 * Math.SQRT2))) / 2
    return <stop key={i} offset={(r + d) / (r + reach)} stopColor="currentColor" stopOpacity={level * a * .55} />
  })
}
function SmokePulseDial({ live }: { live: LiveGame }) {
  const game = useLiveGame(live), pulseReady = pulseReadyNow(game), pulsePosition = smokePulsePosition(game.elapsed)
  const glowId = useId().replace(/:/g, ''), band = 25 + PULSE_TARGET * 152, ring = 25 + pulsePosition * 152
  return <div className="purify-pulse" data-ready={pulseReady}>
    <svg viewBox="0 0 400 400" aria-hidden="true">{pulseReady && <>
      <defs><radialGradient id={`${glowId}-band`} gradientUnits="userSpaceOnUse" cx="200" cy="200" r={band + 26}>{glowStops(band, PULSE_WINDOW * 152, .15)}</radialGradient>
        <radialGradient id={`${glowId}-ring`} gradientUnits="userSpaceOnUse" cx="200" cy="200" r={ring + 11.5}>{glowStops(ring, 1.5, 1)}</radialGradient></defs>
      <circle cx="200" cy="200" r={band + 26} fill={`url(#${glowId}-band)`} /><circle cx="200" cy="200" r={ring + 11.5} fill={`url(#${glowId}-ring)`} />
    </>}<circle cx="200" cy="200" r={25 + PULSE_TARGET * 152} fill="none" stroke="currentColor" strokeWidth={PULSE_WINDOW * 304} opacity=".15" /><circle cx="200" cy="200" r={25 + PULSE_TARGET * 152} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" opacity=".7" /><circle cx="200" cy="200" r={25 + pulsePosition * 152} fill="none" stroke="currentColor" strokeWidth="3" opacity={pulseSpent(game) ? .15 : 1}/></svg>
    <div className="purify-pulse-center"><span>{pulseReady ? '今！' : pulseSpent(game) ? '次の輪へ' : '重ねて'}</span><strong>{game.hits}<small> / 4</small></strong></div>
  </div>
}
function SmokePulseRelease({ live, buttonRef, onHit }: { live: LiveGame; buttonRef: React.RefObject<HTMLButtonElement | null>; onHit: () => void }) {
  const game = useLiveGame(live)
  return <button ref={buttonRef} className="purify-primary purify-release" onClick={onHit} data-ready={pulseReadyNow(game)}>光を放つ <span>✦</span></button>
}
function SmokeMemoryLights({ live, onHit }: { live: LiveGame; onHit: (target: number) => void }) {
  const game = useLiveGame(live), showLight = revealedSmokeLight(game)
  return MEMORY_LIGHTS.map(([x, y], i) => <button key={i} className="purify-memory-light" data-lit={showLight === i} data-last={game.phase === 'playing' && game.input.at(-1) === i} disabled={game.phase === 'showing'} style={{ left: `${x}%`, top: `${y}%` }} aria-label={`灯 ${i + 1}`} onClick={() => onHit(i)}><span>{i + 1}</span></button>)
}
function SmokeRemaining({ live, id }: { live: LiveGame; id: PastSmokeId }) {
  const game = useLiveGame(live), remaining = Math.max(0, Math.ceil((smokeDuration(id) - game.elapsed) / 1000))
  return <strong data-urgent={remaining <= 10}>{remaining}<small>秒</small></strong>
}

export default function SmokePurificationGame({ id, clearedCount, onClear, onExit, onSound, audioControl, entry, onEntryDone }: Props) {
  const smoke = smokeDefinition(id)
  const [game, setGame] = useState(() => createSmokeGame(id))
  const [paused, setPaused] = useState(false)
  const [returning, setReturning] = useState(false)
  const exitStarted = useRef(false)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const gameRef = useRef(game)
  const pauseRef = useRef(false)
  const saved = useRef(false)
  const completedBefore = useRef(clearedCount)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const arenaRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const resumeRef = useRef<HTMLButtonElement>(null)
  const callbacks = useRef({ onClear, onExit, onSound }); callbacks.current = { onClear, onExit, onSound }
  const pointer = useRef<number | null>(null)
  const lastHit = useRef(-1000)
  const nextWaveAt = useRef(0)
  const lastNote = useRef<number | null>(null)
  const signal = useRef<SmokeSceneSignal>({ purity: 0, cleared: false, paused: false, burst: 0, x: .5, y: .5, trail: [], phase: 'ready', elapsed: 0, round: 0, light: null, serial: 0, quality: 'start' })
  const [live] = useState<LiveGame>(() => ({ current: game, listeners: new Set() }))
  const active = game.phase === 'playing' || game.phase === 'showing'
  const complete = game.phase === 'cleared'
  const percent = Math.round(smokePurity(game) * 100)
  const allDone = completedBefore.current + 1 === 3

  const exit = () => {
    if (entry || exitStarted.current) return
    exitStarted.current = true
    if (complete) {
      signal.current.paused = true
      pointer.current = null
      dialogRef.current?.focus({ preventScroll: true })
      setReturning(true)
    } else callbacks.current.onExit()
  }

  const syncScene = useCallback((next: SmokeGameState) => {
    Object.assign(signal.current, { purity: smokePurity(next), cleared: next.phase === 'cleared', phase: next.phase,
      elapsed: next.elapsed, round: next.round, light: revealedSmokeLight(next), serial: next.serial, quality: next.quality })
  }, [])
  const publish = useCallback((next: SmokeGameState) => { live.current = next; live.listeners.forEach(listener => listener(next)) }, [live])
  const commit = useCallback((next: SmokeGameState) => {
    gameRef.current = next; setGame(next); publish(next)
    syncScene(next)
    if (next.phase === 'cleared' && !saved.current) {
      saved.current = true
      callbacks.current.onClear()
    }
  }, [syncScene, publish])
  const togglePause = useCallback((value: boolean) => {
    pauseRef.current = value; signal.current.paused = value; pointer.current = null; setPaused(value)
  }, [])
  const hit = useCallback((target = 0) => {
    if (pauseRef.current || document.hidden || gameRef.current.phase !== 'playing') return
    const now = performance.now()
    if (id === 'wind' ? now < nextWaveAt.current : now - lastHit.current < 85) return
    const previous = gameRef.current
    const next = strikeSmoke(previous, target)
    if (next === previous) return
    lastHit.current = now
    if (id === 'wind' && next.round !== previous.round) nextWaveAt.current = now + 100
    const point = id === 'wind' ? WIND_LAYOUTS[previous.round][target] : id === 'memory' ? MEMORY_LIGHTS[target] : [50, 50]
    signal.current.x = point[0] / 100; signal.current.y = point[1] / 100
    if (next.quality !== 'miss') signal.current.burst++
    if (next.phase === 'cleared') { signal.current.x = .5; signal.current.y = .5 }
    callbacks.current.onSound?.(next.quality)
    // Removed wind targets must not take keyboard focus out of the modal.
    if (id === 'wind') arenaRef.current?.focus({ preventScroll: true })
    commit(next)
  }, [commit, id])

  useLayoutEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current!
    dialog.showModal()
    return () => { dialog.close(); if (previous?.isConnected) previous.focus({ preventScroll: true }) }
  }, [])
  useEffect(() => {
    if (entry || returning) return
    if (paused) resumeRef.current?.focus()
    else if (!active || id === 'pulse') actionRef.current?.focus({ preventScroll: true })
    else arenaRef.current?.focus({ preventScroll: true })
  }, [paused, game.phase, id, active, entry, returning])
  useEffect(() => {
    const visibility = () => { if (document.hidden && ['playing', 'showing'].includes(gameRef.current.phase)) togglePause(true) }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', visibility)
    return () => { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', visibility) }
  }, [togglePause])
  useEffect(() => {
    let raf = 0, previous = performance.now(), lastRender = 0
    const tick = (now: number) => {
      // A stall longer than 100 ms (under 10 fps) no longer skips the ring or a revealed light.
      const delta = Math.min(100, Math.max(0, now - previous)); previous = now
      if (!pauseRef.current && !document.hidden && ['playing', 'showing'].includes(gameRef.current.phase)) {
        const before = gameRef.current
        const next = advanceSmokeGame(before, delta)
        gameRef.current = next
        syncScene(next)
        const note = revealedSmokeLight(next)
        if (note !== null && note !== lastNote.current) callbacks.current.onSound?.('note')
        lastNote.current = note
        if (now - lastRender >= 32 || before.phase !== next.phase) { if (before.phase !== next.phase) setGame(next); publish(next); lastRender = now }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [syncScene, publish])

  const start = () => {
    if (entry) return
    lastHit.current = -1000; nextWaveAt.current = 0; lastNote.current = null; signal.current.trail = []
    const next = startSmokeGame(createSmokeGame(id))
    commit(next); callbacks.current.onSound?.('start')
  }
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId || id !== 'wind' || pauseRef.current || gameRef.current.phase !== 'playing') return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height
    signal.current.trail.push({ x, y, age: 240 })
    if (signal.current.trail.length > 30) signal.current.trail.shift()
    // Hit test the real button bounds, so swipes and taps share generous touch targets.
    for (const button of event.currentTarget.querySelectorAll<HTMLElement>('[data-smoke-target]')) {
      const rect = button.getBoundingClientRect()
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) { hit(Number(button.dataset.smokeTarget)); break }
    }
  }
  return <dialog ref={dialogRef} className="purify-dialog" tabIndex={-1} aria-labelledby="purify-title" data-smoke={id} data-phase={game.phase} data-entering={!!entry} data-returning={returning} data-paused={paused}
    style={{ '--purify-color': smoke.color, '--purify-rgb': smoke.rgb } as CSSProperties}
    onCancel={event => { event.preventDefault(); if (entry || exitStarted.current) return; if (active) togglePause(!paused); else exit() }}
    onKeyDown={event => {
      if (entry || returning || event.repeat || paused || !active || (event.target as HTMLElement).closest('[data-purify-utility]')) return
      if (id === 'pulse' && event.code === 'Space') { event.preventDefault(); hit() }
      if (id !== 'pulse' && /^[1-4]$/.test(event.key)) { event.preventDefault(); hit(Number(event.key) - 1) }
    }}>
    <div className="purify-shell" inert={paused || !!entry || returning}>
      <header className="purify-header">
        <div className="purify-heading"><span className="purify-heading-seal">{smoke.kanji}</span><div><p>黒煙浄化 <span>／ {smoke.location}</span></p><h1 id="purify-title">{smoke.name}</h1></div></div>
        <div className="purify-header-actions" data-purify-utility>{audioControl}<button type="button" aria-label={active ? '浄化を一時停止' : complete ? '仲間との会話へ' : '屋外マップへ戻る'} onClick={() => active ? togglePause(true) : exit()}>{active ? 'Ⅱ' : '×'}</button></div>
      </header>
      <div className="purify-status"><span>過去の文化祭 <b>道を取り戻せ</b></span><div aria-label={`${Math.min(3, completedBefore.current + (complete ? 1 : 0))}か所浄化済み`}>{[0, 1, 2].map(i => <i key={i} data-lit={i < completedBefore.current + (complete ? 1 : 0)} />)}<small>{String(completedBefore.current + (complete ? 1 : 0)).padStart(2, '0')} / 03</small></div></div>
      <div className="purify-stage" data-complete={complete} data-active={active}>
        <div className="purify-scene-label" aria-hidden="true"><span>浄</span><span>化</span></div>
        <div ref={arenaRef} className="purify-arena" tabIndex={-1} aria-label="黒煙を浄化する広場"
          onPointerDown={event => { if (id === 'wind' && active && !paused && event.button === 0) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); pointerMove(event) } }}
          onPointerMove={pointerMove} onPointerUp={() => { pointer.current = null }} onPointerCancel={() => { pointer.current = null }}>
          <SmokePurificationScene signal={signal} id={id} rgb={smoke.rgb} reduced={reduced} />
          <div className="purify-orbit" aria-hidden="true" />
          {game.phase === 'ready' && <div className="purify-intro-symbol" aria-hidden="true"><span data-glyph={smoke.kanji}>{smoke.kanji}</span><i /><i /></div>}
          {active && id === 'wind' && <>
            <div className="purify-wave-label">第 {game.round + 1} 波 <span>／ 3</span></div>
            {WIND_LAYOUTS[game.round].map(([x, y], i) => !game.removed.includes(i) && <button key={`${game.round}-${i}`} className="purify-core" data-smoke-target={i} aria-label={`光の核 ${i + 1}`} style={{ left: `${x}%`, top: `${y}%`, '--core-delay': `${i * -.5}s` } as CSSProperties} onClick={() => hit(i)}><span /><b>{i + 1}</b></button>)}
          </>}
          {active && id === 'pulse' && <SmokePulseDial live={live} />}
          {active && id === 'memory' && <>
            <div className="purify-wave-label">記憶 {game.round + 1} <span>／ 3</span></div>
            <svg className="purify-memory-thread" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={game.input.map(i => MEMORY_LIGHTS[i].join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth=".65" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div className="purify-memory-center"><span>{game.phase === 'showing' ? '覚えよう' : '結ぼう'}</span><div>{game.sequences[game.round].map((_, i) => <i key={i} data-lit={i < game.input.length} />)}</div></div>
            <SmokeMemoryLights live={live} onHit={hit} />
          </>}
          {complete && <div className="purify-success-art" aria-hidden="true"><i /><i /><i /><span>浄</span></div>}
          {game.phase === 'failed' && <div className="purify-intro-symbol purify-failed-art" aria-hidden="true"><span data-glyph={smoke.kanji}>{smoke.kanji}</span></div>}
          {active && game.serial > 0 && <div key={game.serial} className="purify-hit-wave" data-miss={game.quality === 'miss'} style={{ left: `${signal.current.x * 100}%`, top: `${signal.current.y * 100}%` }} aria-hidden="true" />}
        </div>
        {!active && <div className="purify-stage-caption"><p>{complete ? 'PURIFICATION COMPLETE' : game.phase === 'failed' ? 'TRY AGAIN' : `PURIFICATION / ${smoke.number}`}</p><h2>{complete ? '黒煙を、払いきった。' : game.phase === 'failed' ? '光は、まだ消えていない。' : smoke.title}</h2><span>{complete ? allDone ? '3つの光がつながり、入り口への道が開いた！' : `${smoke.location}に、あたたかな光が戻ってきた。` : game.phase === 'failed' ? game.feedback : smoke.description}</span></div>}
      </div>
      <footer className="purify-footer">
        {active ? <>
          <div className="purify-live-info"><div><span>浄化率</span><strong>{percent}<small>%</small></strong></div><p className="purify-feedback" key={`${game.serial}-${game.phase}`} role="status">{game.feedback}</p><div className="purify-remaining">{id === 'memory' ? <><span>残りの挑戦</span><strong>{'◇'.repeat(3 - game.mistakes)}</strong></> : <><span>残り時間</span><SmokeRemaining live={live} id={id} /></>}</div></div>
          <div className="purify-meter" role="progressbar" aria-label="浄化率" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${percent}%` }} /></div>
          <div className="purify-controls"><p>{id === 'wind' ? '光る核をなぞって切り払おう' : id === 'pulse' ? '輪が金色の帯と重なる瞬間に！' : game.phase === 'showing' ? '光る順番をよく見てね' : '光った順番に灯を選ぼう'}<small>{smoke.keyboard}</small></p>
            {id === 'pulse' && <SmokePulseRelease live={live} buttonRef={actionRef} onHit={() => hit()} />}
            {id === 'memory' && <button data-purify-utility className="purify-replay" disabled={game.phase === 'showing'} onClick={() => commit(replaySmokeMemory(gameRef.current))}>順番をもう一度見る</button>}
          </div>
        </> : <>
          <div className="purify-companion"><img src={portraits[smoke.companion]} alt={companionNames[smoke.companion]} /><div><b>{companionNames[smoke.companion]}</b><p>{complete ? allDone ? '煙が晴れたよ！ 入り口の人に、この場所のことを聞いてみよう。' : 'やったね！ 残りの黒煙も、みんなで払おう。' : game.phase === 'failed' ? '何度でも挑戦できるよ。落ち着いて、もう一度やってみよう！' : smoke.line}</p></div></div>
          {!complete && <p className="purify-instruction">{smoke.instruction}<small>{smoke.keyboard}</small></p>}
          <button ref={actionRef} type="button" className="purify-primary" onClick={() => complete ? exit() : start()}>{complete ? 'みんなと話す' : game.phase === 'failed' ? 'もう一度、浄化する' : '浄化をはじめる'}<span>→</span></button>
          {(complete || id === 'memory') && <p className="purify-footnote">{complete ? '浄化した場所は進行に記録されます' : '制限時間なし · 3つの記憶を結ぼう'}</p>}
        </>}
      </footer>
    </div>
    {entry && <SmokeEntryVeil entry={entry} onDone={() => onEntryDone?.()} />}
    {returning && <SmokeReturnTransition rgb={smoke.rgb} reduced={reduced} onDone={() => callbacks.current.onExit()} />}
    {paused && <div className="purify-pause"><div><span>ひと休み</span><h2>光は、ここで待っている。</h2><p>時間は止まっています。<br />準備ができたら、続きを始めよう。</p><button ref={resumeRef} className="purify-primary" onClick={() => togglePause(false)}>浄化を続ける <span>→</span></button><button className="purify-replay" onClick={() => onExit()}>マップへ戻る</button><small>中断すると、この黒煙への挑戦は最初から。<br />浄化済みの場所は保存されます。</small></div></div>}
  </dialog>
}
