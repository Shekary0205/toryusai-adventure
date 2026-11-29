import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { STAR_BEAT_MS, RING_APPROACH_MS, RING_GOOD_MS, judgeRing, ringPattern, type StarLiveResult, type RingJudgement } from './starLiveRules'
import RhythmRing from './RhythmRing'
import './starLive.css'

type Stage = 'ready' | 'playing' | 'result'
interface Run {
  index: number; successes: number; perfects: number; damage: number; defeated: boolean
  verdicts: (RingJudgement | null)[]; nextAt: number; cue: number
}
const LABEL = { perfect: 'PERFECT!', good: '回避成功！', miss: '音波が命中！' }

// Both portals belong to the existing battlefield. No scene replacement or guest character.
export default function StarLiveChallenge({ round, getBeat, enemyRef, commandRef, paused, onHit, onComplete, onSound }: {
  round: number; getBeat: () => number
  enemyRef: RefObject<HTMLDivElement | null>; commandRef: RefObject<HTMLDivElement | null>
  paused: boolean
  onHit: (damage: number) => { damage: number; defeated: boolean }
  onComplete: (result: StarLiveResult) => void
  onSound: (sound: 'hit' | 'miss' | 'finish' | 'cue') => void
}) {
  const total = round === 1 ? 4 : 6
  const [stage, setStage] = useState<Stage>('ready')
  const stageRef = useRef<Stage>('ready')
  const [hidden, setHidden] = useState(() => document.hidden)
  const [time, setTime] = useState(0)
  const [, setVersion] = useState(0)
  const action = useRef<HTMLButtonElement>(null)
  const completed = useRef(false)
  const wasPaused = useRef(paused)
  const clock = useRef({ value: 0, epoch: performance.now(), running: !paused && !document.hidden })
  const run = useRef<Run>({ index: 0, successes: 0, perfects: 0, damage: 0, defeated: false, verdicts: Array(total).fill(null), nextAt: 0, cue: -1 })
  const pattern = useRef(ringPattern(round))
  const callbacks = useRef({ getBeat, onHit, onComplete, onSound, paused })
  useLayoutEffect(() => { callbacks.current = { getBeat, onHit, onComplete, onSound, paused } })
  const sample = () => clock.current.value + (clock.current.running ? performance.now() - clock.current.epoch : 0)
  const refresh = () => setVersion(value => value + 1)
  const changeStage = (next: Stage) => {
    clock.current = { value: 0, epoch: performance.now(), running: !callbacks.current.paused && !document.hidden }
    stageRef.current = next
    setTime(0)
    setStage(next)
  }
  const freeze = () => { clock.current = { value: sample(), epoch: performance.now(), running: !callbacks.current.paused && !document.hidden } }
  useLayoutEffect(() => {
    freeze()
    if (wasPaused.current && !paused) action.current?.focus({ preventScroll: true })
    wasPaused.current = paused
  }, [paused])
  const resolve = (verdict: RingJudgement, now: number) => {
    const game = run.current
    if (completed.current || game.verdicts[game.index] !== null || stageRef.current !== 'playing' || callbacks.current.paused || document.hidden) return
    // Commit synchronously, before calling the parent, to prevent repeat taps and timeouts doubling a hit.
    game.verdicts[game.index] = verdict
    game.successes += Number(verdict !== 'miss')
    game.perfects += Number(verdict === 'perfect')
    if (verdict === 'miss') {
      const hit = callbacks.current.onHit(round === 1 ? 7 : 8)
      game.damage += hit.damage
      game.defeated = hit.defeated
    }
    callbacks.current.onSound(verdict === 'miss' ? 'miss' : 'hit')
    game.nextAt = Math.max(now + 470, pattern.current[game.index] + 470)
    refresh()
  }
  const ringTap = () => {
    if (completed.current || stageRef.current !== 'playing' || callbacks.current.paused || document.hidden) return
    const now = sample(), offset = now - pattern.current[run.current.index]
    if (offset < -RING_APPROACH_MS) return
    resolve(judgeRing(offset), now)
  }
  const finish = () => {
    if (completed.current || stageRef.current !== 'result' || callbacks.current.paused || document.hidden) return
    completed.current = true
    const { successes, perfects, damage, defeated } = run.current
    callbacks.current.onComplete({ successes, perfects, damage, defeated, total })
  }
  const liveActions = useRef({ resolve, changeStage, finish })
  useLayoutEffect(() => { liveActions.current = { resolve, changeStage, finish } })
  useEffect(() => {
    action.current?.focus({ preventScroll: true })
    let frame = 0, lastPaint = -100
    const tick = () => {
      const now = sample(), game = run.current
      if (!callbacks.current.paused && !document.hidden) {
        if (stageRef.current === 'ready' && now >= 1100) {
          const beat = callbacks.current.getBeat()
          pattern.current = ringPattern(round, STAR_BEAT_MS, (Math.ceil(beat) - beat) * STAR_BEAT_MS)
          liveActions.current.changeStage('playing')
        } else if (stageRef.current === 'playing') {
          if (game.verdicts[game.index] === null) {
            const due = pattern.current[game.index]
            if (now >= due - RING_APPROACH_MS && game.cue !== game.index) { game.cue = game.index; callbacks.current.onSound('cue') }
            if (now > due + RING_GOOD_MS) liveActions.current.resolve('miss', now)
          } else if (now >= game.nextAt) {
            if (game.index === total - 1 || game.defeated) {
              callbacks.current.onSound(game.defeated ? 'miss' : 'finish')
              liveActions.current.changeStage('result')
            } else { game.index += 1; refresh() }
          }
        } else if (stageRef.current === 'result' && now >= 1250) liveActions.current.finish()
      }
      const displayTime = sample()
      if (Math.abs(displayTime - lastPaint) >= 16) { lastPaint = displayTime; setTime(displayTime) }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const visibility = () => { freeze(); setHidden(document.hidden) }
    document.addEventListener('visibilitychange', visibility)
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility) }
  }, [round, total])

  const game = run.current, verdict = game.verdicts[game.index]
  const remaining = pattern.current[game.index] - time
  const active = stage === 'playing' && remaining <= RING_APPROACH_MS && !verdict
  const keyDown = (event: KeyboardEvent) => {
    if (event.code !== 'Space' && event.code !== 'Enter') return
    event.preventDefault()
    if (event.repeat) return
    if (stageRef.current === 'result') finish()
    else ringTap()
  }
  const caption = stage === 'ready' ? '光の輪が来る！' : stage === 'result' ? `${game.successes} / ${total} 回避成功` : verdict ? LABEL[verdict] : active ? '重なったら 回避！' : '次の輪に備えて'
  return <>
    {enemyRef.current && createPortal(<div className="star-ring-stage" data-stage={stage} data-paused={paused || hidden} data-verdict={verdict ?? ''} data-active={active}>
      <RhythmRing active={active} remainingMs={remaining} burstKey={verdict && stage === 'playing' ? game.index : undefined} />
      <button className="star-ring-tap" type="button" aria-label="光の輪に合わせて回避" aria-disabled={!active || paused || hidden} onKeyDown={keyDown}
        onPointerDown={event => { if (event.button === 0) { event.preventDefault(); action.current?.focus({ preventScroll: true }); ringTap() } }}
        onClick={event => { if (event.detail === 0) ringTap() }}/>
      <span className="star-ring-label" aria-hidden="true">{verdict ? LABEL[verdict] : stage === 'ready' ? 'RING WAVE' : `${game.index + 1} / ${total}`}</span>
    </div>, enemyRef.current)}
    {commandRef.current && createPortal(<div className="star-inline-commands" data-stage={stage} data-verdict={verdict ?? ''} onKeyDown={keyDown}>
      <button ref={action} className="star-dodge-action" type="button" aria-disabled={stage !== 'result' && !active || paused || hidden}
        onPointerDown={event => { if (event.button === 0) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); if (stageRef.current === 'result') finish(); else ringTap() } }}
        onClick={event => { if (event.detail === 0) { if (stageRef.current === 'result') finish(); else ringTap() } }}>
        <span>{stage === 'result' ? '完了' : `${game.index + 1} / ${total}`}</span><strong>{caption}</strong><small>SPACE / TAP</small>
      </button>
      <div className="star-inline-status" role="status" aria-live="polite" aria-atomic="true">
        <span>{stage === 'result' ? `被ダメージ ${game.damage} · 必殺 +${game.successes * 5}` : verdict ? verdict === 'miss' ? '次の輪に集中！' : '音波をかわした！' : '敵を包む光の輪が、金色の輪に重なった瞬間！'}</span>
        <span className="star-ring-progress" aria-label={`${total}発中${game.verdicts.filter(Boolean).length}発終了`}>{game.verdicts.map((value, i) => <i key={i} data-value={value ?? (i === game.index ? 'active' : 'pending')}/>)}</span>
      </div>
    </div>, commandRef.current)}
  </>
}
