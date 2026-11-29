import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { TimeHoleGame } from './timeHoleRules'
import { SUBSPACE_CHAPTERS, SUBSPACE_COMMITTEE_ENTRANCES, SUBSPACE_DURATION, SUBSPACE_LINES, SUBSPACE_START, subspaceFrame, type SubspaceSpeaker } from './subspaceSequence'
import drawSubspace from './subspaceRenderer'
import createSubspaceAudio from './subspaceAudio'
import ShisaiEnvelope from './ShisaiEnvelope'
import { PAST_COMMITTEE_CHARACTERS } from './pastCommitteeCharacters'
import SubspaceMemories, { MEMORY_PORTRAITS } from './SubspaceMemories'
import { memoryShotFrame } from './subspaceMemorySequence'
import type { SubspaceDialogueDirector } from './subspaceDialogueDirector'
import { perfDpr, subscribePerf } from './perf'
import ryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import dragon from './assets/gyoretsu-dragon-standing.png'
// この先の第一形態戦に勝利してから、utsuro-true-form.png のバグ化した最終形態へ変貌する。
// 亜空間への移行・戦闘前の対峙では、まだ第一形態を使う。
import utsuroFirstForm from './assets/utsuro-standing.png'
import './subspaceCinematic.css'

const committee = [
  { ...PAST_COMMITTEE_CHARACTERS['PAST-HQ']!, role: '本部', id: 'headquarters' },
  { ...PAST_COMMITTEE_CHARACTERS['PAST-INTERNAL']!, role: '内部部門', id: 'internal' },
  { ...PAST_COMMITTEE_CHARACTERS['PAST-EXTERNAL']!, role: '外部部門', id: 'external' },
  { ...PAST_COMMITTEE_CHARACTERS['PAST-PUBLICITY']!, role: '広報部門', id: 'publicity' },
]
const party = [
  { id: 'suketto', name: 'すけっと', image: suketto, color: '#f5abb3' },
  { id: 'ryu', name: 'りゅうりゅうくん', image: ryu, color: '#a6e0b0' },
  { id: 'ellie', name: 'エリーちゃん', image: ellie, color: '#e6b3ee' },
]
const names: Record<SubspaceSpeaker, string> = {
  narrator: '', ryu: 'りゅうりゅうくん', suketto: 'すけっと', ellie: 'エリーちゃん',
  headquarters: '紫祭実行委員会・本部', internal: '紫祭実行委員会・内部部門', external: '紫祭実行委員会・外部部門', publicity: '紫祭実行委員会・広報部門',
  committee: '紫祭実行委員会の声', all: 'りゅうりゅうくん・すけっと・エリーちゃん',
}

const easeIn = (value: number) => { const p = Math.max(0, Math.min(1, value)); return p * p * (3 - 2 * p) }
// Everything SubspaceLetter draws from the time, for both motion settings.
const letterView = (time: number) => [time >= 29, easeIn((time - 31) / 1.3), easeIn((time - 29) / 1.5), easeIn((time - 29.65) / 1.35), time >= 30, time >= 30.65].join('|')

// The flap and paper need full animation frames, independently of the slower HUD.
function SubspaceLetter({ clock, reduced }: { clock: RefObject<TimeHoleGame>; reduced: boolean }) {
  const [time, setTime] = useState((clock.current.fallTime ?? SUBSPACE_START) - SUBSPACE_START)
  useLayoutEffect(() => {
    let raf = 0, shown = ''
    // Frames re-render only when a drawn value changes; the sealed letter holds still until 29s.
    const update = () => {
      const next = (clock.current.fallTime ?? SUBSPACE_START) - SUBSPACE_START, view = letterView(next)
      if (view !== shown) { shown = view; setTime(next) }
      raf = requestAnimationFrame(update)
    }
    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [clock])
  const opening = easeIn((time - 29) / 1.5), release = easeIn((time - 29.65) / 1.35)
  const envelopeOpening = reduced ? Number(time >= 30) : opening, envelopeRelease = reduced ? Number(time >= 30.65) : release
  // While only the exit fade moves, the envelope keeps its rendered SVG.
  const envelope = useMemo(() => <ShisaiEnvelope opening={envelopeOpening} release={envelopeRelease} />, [envelopeOpening, envelopeRelease])
  return <div className="subspace-call" data-opening={time >= 29} style={{ '--letter-exit': easeIn((time - 31) / 1.3), '--letter-opening': opening } as CSSProperties} aria-hidden="true">
    <span className="subspace-call-origin">2002 ─ 紫祭からの手紙</span>
    {envelope}
    {time < 29 && <p>――聞こえるか。</p>}
  </div>
}

export default function SubspaceCinematic({ game, clock, director, audio, soundOn, reduced, onPause, onSound, onContinue, onSkip, onReplay, onExit, exitLabel, battleFollows = false }: {
  battleFollows?: boolean
  director?: RefObject<SubspaceDialogueDirector>
  onContinue?: () => void
  game: TimeHoleGame; clock: RefObject<TimeHoleGame>; audio: RefObject<AudioContext | null>; soundOn: boolean; reduced: boolean
  onPause: () => void; onSound: () => void; onSkip: () => void; onReplay: () => void; onExit: () => void; exitLabel: string
}) {
  const frame = subspaceFrame((game.fallTime ?? SUBSPACE_START) - SUBSPACE_START)
  const cue = director?.current.current
  const lineIndex = Math.min(SUBSPACE_LINES.length - 1, cue?.line ?? frame.line)
  const line = SUBSPACE_LINES[lineIndex], paused = game.phase === 'paused'
  const awaitingInput = !!cue?.awaitingInput && !paused
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const enabled = useRef(soundOn), motion = useRef(reduced)
  enabled.current = soundOn; motion.current = reduced
  useLayoutEffect(() => {
    const element = canvas.current!, ctx = element.getContext('2d')!, node = root.current!
    const actors = [...node.querySelectorAll<HTMLElement>('.subspace-party-member')]
    // The glow is set on the still portrait inside each moving member, so it is rasterised once per value.
    const portraits = actors.map(actor => actor.querySelector('img')!)
    const dragonElement = node.querySelector<HTMLElement>('.subspace-dragon')!
    const enemy = node.querySelector<HTMLElement>('.subspace-enemy')!
    // Only the progress bar reads --film-progress, so it is set there instead of on the whole film.
    const progress = node.querySelector<HTMLElement>('.subspace-progress')!
    // Styles are written only when they change. Inline styles React also sets are compared with the DOM.
    const written = new Map<HTMLElement, Record<string, string>>()
    const put = (el: HTMLElement, name: 'transform' | 'opacity' | 'filter', value: string) => {
      const last = written.get(el) ?? {}
      if (last[name] === value) return
      last[name] = value; written.set(el, last); el.style[name] = value
    }
    const setVar = (el: HTMLElement, name: string, value: string) => { if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value) }
    let width = 0, height = 0, ratio = 1, raf = 0, lastTime = -1, lastAmbient = -1, lastReduced = false
    let soundtrack: ReturnType<typeof createSubspaceAudio> | null = null
    const resize = () => {
      const rect = element.getBoundingClientRect(); width = rect.width; height = rect.height
      ratio = perfDpr(1.5)
      element.width = Math.round(width * ratio); element.height = Math.round(height * ratio); lastTime = -1
    }
    const observer = new ResizeObserver(resize); observer.observe(element); resize()
    const unsubscribe = subscribePerf(resize)
    const draw = () => {
      const live = clock.current, state = subspaceFrame((live.fallTime ?? SUBSPACE_START) - SUBSPACE_START)
      const t = state.time, quiet = motion.current, ambient = quiet ? 0 : director?.current.current.ambient ?? t
      if (audio.current && !soundtrack) soundtrack = createSubspaceAudio(audio.current)
      soundtrack?.update(t, enabled.current && live.phase === 'playing' && !document.hidden && !state.ended)
      if (width && height && (lastTime !== t || lastAmbient !== ambient || lastReduced !== quiet)) {
        lastTime = t; lastAmbient = ambient; lastReduced = quiet
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0); drawSubspace(ctx, width, height, t, quiet, ambient)
        setVar(progress, '--film-progress', `${t / SUBSPACE_DURATION * 100}%`)
        // The clock waits at 44 with all four members visible. Only a tap
        // releases it, starting this dissolve into the booth recollections.
        setVar(node, '--support-opacity', String(1 - easeIn(t - 44)))
        setVar(node, '--rise-title-opacity', String(1 - easeIn(t - 74)))
        if (state.phase === 'support') node.querySelectorAll<HTMLElement>('.subspace-committee figure').forEach((person, i) => {
          setVar(person, '--arrival', String(easeIn((t - SUBSPACE_COMMITTEE_ENTRANCES[i]) / 1.8)))
        })
        if (state.phase === 'memories') node.querySelectorAll<HTMLElement>('[data-memory-shot]').forEach(shot => {
          const pose = memoryShotFrame(Number(shot.dataset.memoryShot), t)
          setVar(shot, '--memory-opacity', String(pose.opacity))
          setVar(shot, '--memory-enter', String(pose.enter))
          setVar(shot, '--memory-leave', String(pose.leave))
          setVar(shot, '--memory-progress', String(pose.progress))
        })
        const rise = Math.max(0, Math.min(1, (t - 63) / 3)), confrontation = easeIn((t - 75) / 3)
        setVar(node, '--confront', String(confrontation))
        actors.forEach((actor, i) => {
          // Falling/unconscious acting is drawn from the dedicated flipbook on
          // the canvas. Upright portraits return only when the party gets up.
          const stand = Math.max(0, Math.min(1, (t - 63 - i * .17) / .85))
          const settle = 1 - Math.pow(1 - stand, 3)
          const y = quiet ? 0 : (1 - settle) * 48
          const scale = .9 + settle * .2 - confrontation * .28
          const opacity = t < 63 ? 0 : stand
          put(actor, 'transform', `translateY(${y}px) scale(${scale}, ${scale * (.86 + settle * .14)})`)
          put(actor, 'opacity', String(opacity))
          put(portraits[i], 'filter', `drop-shadow(0 0 ${rise * 20}px #efbf6377)`)
        })
        put(dragonElement, 'opacity', String(t >= 63 ? .26 + rise * .3 - confrontation * .18 : 0))
        put(dragonElement, 'transform', `translateY(${quiet ? 0 : Math.sin(ambient * .6) * 7}px) scale(${.9 + rise * .14})`)
        put(enemy, 'opacity', String(confrontation))
        put(enemy, 'transform', `translateY(${(1 - confrontation) * -45 + (quiet ? 0 : Math.sin(ambient * .8) * 5)}px) scale(${1.14 - confrontation * .14})`)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); observer.disconnect(); unsubscribe(); soundtrack?.dispose() }
  }, [audio, clock, director])

  useEffect(() => {
    root.current?.focus({ preventScroll: true })
    // Warm the later cuts while the opening is already playing.
    for (const src of [...committee.map(person => person.image), utsuroFirstForm]) {
      const img = new Image(); img.src = src; void img.decode().catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (frame.phase !== 'support') return
    // Only the four featured recollections are decoded before their first cut.
    for (const src of MEMORY_PORTRAITS) {
      const img = new Image(); img.src = src; void img.decode().catch(() => {})
    }
  }, [frame.phase])
  useEffect(() => { if (frame.ended && !battleFollows) root.current?.querySelector<HTMLButtonElement>('[data-replay]')?.focus({ preventScroll: true }) }, [frame.ended, battleFollows])

  return <section ref={root} tabIndex={-1} className="subspace-film" data-phase={frame.phase} data-paused={paused} data-ended={frame.ended} data-reduced={reduced} data-cue={lineIndex} data-awaiting-input={awaitingInput} aria-label="亜空間への移行演出"
    onClick={event => {
      if (event.target instanceof Element && event.target.closest('button, a, input')) return
      if (clock.current.phase === 'playing' && director?.current.current.awaitingInput) onContinue?.()
    }}
    onKeyDown={event => {
      if (!awaitingInput || event.target instanceof HTMLButtonElement || ![' ', 'Enter'].includes(event.key)) return
      event.preventDefault(); event.stopPropagation()
      if (!event.repeat) onContinue?.()
    }}>
    <canvas ref={canvas} className="subspace-atmosphere" aria-hidden="true" />
    <div className="subspace-grain" aria-hidden="true" />
    <div className="subspace-letterbox" aria-hidden="true" />
    <header className="subspace-header">
      <div className="subspace-chapter"><span>終章</span><i /><span>{SUBSPACE_CHAPTERS[frame.chapter].label}</span></div>
      <div className="subspace-controls">
        <button type="button" onClick={onSound} aria-pressed={soundOn} aria-label={soundOn ? '演出の音をオフにする' : '演出の音をオンにする'}>{soundOn ? '♪' : '♩'}<span>{soundOn ? '音 ON' : '音 OFF'}</span></button>
        {!frame.ended && <button type="button" onClick={onPause} aria-label={paused ? '演出を再開' : '演出を一時停止'}>{paused ? '▶' : 'Ⅱ'}<span>{paused ? '再開' : '停止'}</span></button>}
        {!frame.ended && <button type="button" onClick={onSkip} className="subspace-skip">スキップ <span aria-hidden="true">»</span></button>}
      </div>
    </header>

    <div className="subspace-stage" aria-hidden="true">
      <div className="subspace-dragon"><img src={dragon} alt="" /></div>
      <div className="subspace-party">{party.map(member => <div key={member.id} className="subspace-party-member" data-member={member.id} style={{ '--member-color': member.color } as CSSProperties}><img src={member.image} alt="" /></div>)}</div>
      <div className="subspace-enemy"><img src={utsuroFirstForm} alt="" /></div>
    </div>

    {frame.phase === 'fall' && <div className="subspace-falling-type" aria-hidden="true"><span>時が、砕ける。</span><i /></div>}
    {frame.phase === 'void' && frame.time < 12 && <div className="subspace-place"><span>時さえ届かない場所</span><h2>亜空間</h2><small>THE HOLLOW BETWEEN TIMES</small></div>}
    {frame.time >= 23 && frame.time < 32.3 && <SubspaceLetter clock={clock} reduced={reduced} />}
    {frame.phase === 'support' && <div className="subspace-support">
      <div className="subspace-committee">{committee.map((person, i) => <figure key={person.id} data-speaking={line.speaker === person.id} style={{ '--arrival': easeIn((frame.time - SUBSPACE_COMMITTEE_ENTRANCES[i]) / 1.8) } as CSSProperties}><div className="subspace-committee-person"><img src={person.image} alt={person.name} /><figcaption>{person.role}</figcaption></div></figure>)}</div>
    </div>}
    {frame.time > 44 && frame.time < 45 && <div className="subspace-memory-overture" style={{ opacity: 1 - easeIn((frame.time - 44.5) / .5) }} aria-hidden="true">
      <div className="subspace-memory-overture-light" />
    </div>}
    {frame.phase === 'memories' && <SubspaceMemories time={frame.time} />}
    {frame.phase === 'rise' && <div className="subspace-rise-title"><span>つないだ想いが、力になる。</span><h2>もう一度、<br className="subspace-mobile-break" />立ち上がれ。</h2></div>}
    {(frame.phase === 'confront' || frame.phase === 'ready') && <div className="subspace-boss-title" data-ready={frame.phase === 'ready'}>
      <span className="subspace-final-kicker">BEYOND THE VOID</span><p>忘却の影</p><h2>ウツロ</h2><div className="subspace-title-rule" /><strong>{frame.phase === 'ready' ? 'この記憶は、消させない。' : '無の果てに、立ちはだかる。'}</strong>
    </div>}

    {!frame.ended && <div className="subspace-caption" data-narrator={line.speaker === 'narrator'} data-hope={frame.time >= 23}>
      <div key={lineIndex} className="subspace-caption-line" aria-live="polite" aria-atomic="true"><span>{names[line.speaker]}</span><p>{line.text}</p></div>
      {awaitingInput && <button type="button" className="subspace-next" onClick={onContinue} aria-label="ブースの仲間の思い出へ進む"><span>次へ</span><b aria-hidden="true">›</b></button>}
    </div>}
    {frame.ended && <div className="subspace-ending"><p>決戦の幕が、上がる。</p>{!battleFollows && <div><button type="button" data-replay onClick={onReplay}>演出をもう一度</button><button type="button" onClick={onExit}>{exitLabel} <span aria-hidden="true">↗</span></button></div>}</div>}
    {paused && <div className="subspace-paused"><span>時を、ひと休み。</span><button type="button" onClick={onPause}>演出をつづける <span aria-hidden="true">▶</span></button></div>}
    <footer className="subspace-footer"><span>{String(frame.chapter + 1).padStart(2, '0')} / 08</span><span>{frame.ended ? 'つないだ記憶と、ともに。' : paused ? '一時停止中' : awaitingInput ? '画面をタップして進む' : '自動再生中'}</span><span>紫祭 × 藤龍祭</span></footer>
    <div className="subspace-progress" aria-hidden="true"><i /></div>
  </section>
}
