import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import standingDragon from './assets/gyoretsu-dragon-standing.png'
import { DRAGON_MEMORIES, DRAGON_SCENE_MS, type DragonStoryScene as Scene, type DragonStoryState } from './dragonStoryRules'
import type { DragonStorySound } from './dragonStoryAudio'
import './dragonStory.css'
import './dragonDefeat.css'
import DragonRuins from './DragonRuins'
import FxCanvas from './BattleFxCanvas'
import { perfCount } from './perf'

const COPY: Record<Exclude<Scene, 'letter'>, { eyebrow: string; title: string; line: string }> = {
  arrival: { eyebrow: '紫祭の大龍', title: '大行列ドラゴン', line: '「止まれ。この先へは、通さぬ。」' },
  resolve: { eyebrow: 'VICTORY', title: '撃破！', line: '大行列ドラゴンを倒した！' },
}

const CUES: Record<Scene, readonly (readonly [number, DragonStorySound])[]> = {
  arrival: [[350, 'dragon-step']],
  resolve: [[250, 'dragon-roar'], [550, 'dragon-step'], [950, 'dragon-wall'], [1600, 'dragon-resolve']],
  letter: [[650, 'dragon-paper']],
}

function FestivalGate() {
  return <svg className="ds-gate" viewBox="0 0 1000 650" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <path d="M0 575H1000M0 605H1000M0 646H1000M120 650L410 500M880 650L590 500M310 650L460 500M690 650L540 500" />
    <path d="M193 548V175H262V548M738 548V175H807V548M179 173H822V139H179ZM144 130L500 40L856 130ZM302 141V163M698 141V163" />
    <path d="M197 234H803M192 251H808M208 533H251M749 533H792M203 270H252V517H203ZM748 270H797V517H748Z" />
    <path d="M450 151H550V224H450Z" /><text x="500" y="198" textAnchor="middle">紫祭</text>
    <path d="M0 338Q90 390 191 330M810 330Q900 390 1000 338M58 356V404M116 358V420M886 358V420M944 356V404" />
    {[58, 116, 886, 944].map((x, i) => <g key={x}><rect x={x - 13} y={i % 2 ? 415 : 400} width="26" height="39" rx="10" /><path d={`M${x} ${i % 2 ? 454 : 439}v12`} /></g>)}
  </svg>
}

export function DragonMemorySeal({ index, active = true }: { index: number; active?: boolean }) {
  const memory = DRAGON_MEMORIES[index]
  return <span className="ds-seal" data-active={active} style={{ '--seal-color': memory.color } as CSSProperties}>
    <span className="ds-seal-ring" /><b>{memory.symbol}</b><small>{memory.short}</small>
  </span>
}

// Static for a given count, so the battle stage's per-beat render skips it.
const Particles = memo(function Particles({ count = 24 }: { count?: number }) {
  return <div className="ds-particles" aria-hidden="true">{Array.from({ length: count }, (_, i) => <i key={i} style={{
    '--x': `${(i * 37 + 9) % 100}%`, '--y': `${(i * 23 + 4) % 100}%`,
    '--delay': `${-(i % 8) * .7}s`, '--duration': `${5 + i % 5}s`, '--drift': `${(i % 2 ? -1 : 1) * (20 + i % 4 * 13)}px`,
  } as CSSProperties} />)}</div>
})

/** Only occupies the enemy's stage. It never measures or changes the rhythm bar. */
export function DragonStoryStage({ state, paused, beat, beatSeconds }: {
  state: DragonStoryState; paused: boolean; beat: number; beatSeconds: number
}) {
  const warm = state.completed >= 3
  return <div className="ds-battle-scenery" data-warm={warm} data-paused={paused} aria-hidden="true">
    <div className="ds-dawn" /><DragonRuins beat={beat} beatSeconds={beatSeconds} /><Particles count={perfCount(16)} />
    {warm && <div className="ds-battle-memories">{DRAGON_MEMORIES.map((memory, i) => <DragonMemorySeal key={memory.id} index={i} />)}</div>}
  </div>
}

const TRAIL = ['M70 370C30 240 430 390 300 135', 'M80 380C10 170 470 320 300 125']

export function DragonAnswerTrail() {
  // The glow is two wider, faint copies of the strokes underneath, drawn with the same dash animation.
  return <div className="ds-answer-flight" aria-hidden="true">
      <svg viewBox="0 0 600 400" preserveAspectRatio="none">
        {['wide', 'near'].map(glow => <g key={glow} className={`ds-answer-glow ds-answer-glow--${glow}`}>{TRAIL.map(d => <path key={d} d={d} />)}</g>)}
        <g>{TRAIL.map(d => <path key={d} d={d} />)}</g>
      </svg>
      <span className="ds-trail-book">縁</span>
      <span className="ds-answer-spark" />
  </div>
}

export default function DragonStoryScene({ scene, onDone, onSound, onMusic, muted, onToggleMute, exiting = false }: {
  exiting?: boolean; scene: Scene; onDone: () => void; onSound: (sound: DragonStorySound) => void
  onMusic: (volume: number, duration: number) => void; muted: boolean; onToggleMute: () => void
}) {
  const callbacks = useRef({ onDone, onSound, onMusic })
  callbacks.current = { onDone, onSound, onMusic }
  const root = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const completed = useRef(false)
  const [hidden, setHidden] = useState(() => document.hidden)
  const [letter, setLetter] = useState<'sealed' | 'open' | 'saving'>('sealed')
  const button = useRef<HTMLButtonElement>(null)
  const auto = scene !== 'letter'
  const finish = () => {
    if (completed.current) return
    completed.current = true
    callbacks.current.onDone()
  }
  useEffect(() => {
    if (scene !== 'arrival') return
    const image = new Image(); image.src = standingDragon; image.decode().catch(() => {})
  }, [scene])
  useEffect(() => {
    // Apply the mix again when sound is enabled partway through a scene.
    callbacks.current.onMusic(scene === 'letter' ? .4 : scene === 'resolve' ? .65 : .55, 400)
  }, [scene, muted])
  useEffect(() => {
    root.current?.focus({ preventScroll: true })
    let frame = 0, previous = 0, elapsed = 0, cue = 0
    const visibility = () => { previous = 0; setHidden(document.hidden) }
    document.addEventListener('visibilitychange', visibility)
    const update = (time: number) => {
      if (!document.hidden) {
        if (previous) elapsed += Math.min(80, time - previous)
        while (cue < CUES[scene].length && elapsed >= CUES[scene][cue][0]) {
          callbacks.current.onSound(CUES[scene][cue++][1])
        }
        // On the bar itself: a custom property set on the scene root restyled all ~600 of its elements every frame.
        progress.current?.style.setProperty('--scene-progress', `${Math.min(1, elapsed / DRAGON_SCENE_MS[scene])}`)
        if (elapsed >= DRAGON_SCENE_MS[scene]) { finish(); return }
      }
      previous = time
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
      callbacks.current.onMusic(1, 600)
    }
  }, [scene])

  useEffect(() => {
    if (scene === 'letter' && letter !== 'saving') button.current?.focus({ preventScroll: true })
    if (letter !== 'saving') return
    // The keepsake finishes only after the reader explicitly puts it in the book.
    let frame = 0, previous = 0, elapsed = 0
    const update = (time: number) => {
      if (!document.hidden && previous) elapsed += Math.min(80, time - previous)
      previous = document.hidden ? 0 : time
      if (elapsed >= 2300) finish()
      else frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [letter, scene])

  const copy = scene !== 'letter' ? COPY[scene] : null
  const title = copy?.title ?? (letter === 'sealed' ? '未来への手紙' : letter === 'open' ? '未来のあなたへ' : '願いを、未来へ。')
  const warm = scene === 'letter'

  return <div ref={root} className="dragon-story-scene" data-exiting={exiting} inert={exiting} data-scene={scene} data-warm={warm} data-paused={hidden} data-letter={letter}
    role="dialog" aria-modal="true" aria-labelledby="ds-title" tabIndex={-1}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const controls = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      if (!controls.length) { event.preventDefault(); return }
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root.current)) { event.preventDefault(); first.focus() }
    }}>
    <div className="ds-world" aria-hidden="true"><div className="ds-dawn" />{scene === 'resolve' ? <DragonRuins /> : <FestivalGate />}<div className="ds-world-grain" /><Particles count={perfCount(24)} /></div>
    <header className="ds-header"><span>紫祭 <i /> 二〇〇二年</span><div>
      <button className="ds-sound" onClick={onToggleMute} aria-label={muted ? 'BGMをオンにする' : 'BGMをオフにする'}>{muted ? '音 OFF' : '音 ON'}</button>
      {auto && <button className="ds-skip" onClick={finish}>演出をスキップ <span aria-hidden="true">›</span></button>}
    </div></header>

    <div className="ds-stage">
      {scene !== 'resolve' && <div className="ds-orbit" aria-hidden="true"><i /><i /><i /><span>縁</span></div>}
      {scene !== 'letter' && <div className="ds-dragon-presence" aria-hidden="true"><div className="ds-dragon-aura" /><img className="ds-dragon" src={standingDragon} alt="" draggable={false} /><div className="ds-dragon-shadow" /></div>}
      {scene === 'resolve' && <div className="dragon-defeat-burst" aria-hidden="true">
        {/* The glow and both rings are canvases (BattleFxCanvas.tsx): the rings grow to 2.4x, about 40MB of tiles on a phone. */}
        <div className="dragon-defeat-slash"/><FxCanvas art="defeat-core" className="dragon-defeat-core"/>
        <FxCanvas art="defeat-ring" className="dragon-defeat-ring"/><FxCanvas art="defeat-ring-thin" className="dragon-defeat-ring dragon-defeat-ring--second"/>
        {Array.from({length:36},(_,i)=><i key={i} className="dragon-defeat-fragment" style={{
          '--fragment-x': `${Math.cos(i*2.399)* (140+i%6*36)}px`,
          '--fragment-y': `${Math.sin(i*2.399)* (120+i%5*45)}px`,
          '--fragment-delay': `${.7+i%4*.07}s`, '--fragment-angle': `${i*47}deg`,
        } as CSSProperties}/>)}
        <FxCanvas art="defeat-dust" className="dragon-defeat-dust"/>
      </div>}

      {scene === 'letter' && <div className="ds-keepsake">
        {letter === 'sealed' ? <div className="ds-envelope" aria-hidden="true"><div className="ds-envelope-flap" /><span>未来の祭りを訪れるみなさんへ</span><b>縁</b><i /></div>
          : <article className="ds-letter-paper" aria-label="大行列ドラゴンからの手紙">
            <div className="ds-letter-rule" aria-hidden="true" /><span className="ds-letter-date">紫祭より、未来へ</span>
            <h2>未来の祭りを訪れる<br />みなさんへ。</h2>
            <p>たくさん笑って、帰ってほしい。<br />それが、わしの願いです。</p>
            <p>出展団体を支える喜び。<br />仲間と音を合わせる力。<br />誰かへ思いを伝える気持ち。</p>
            <p>ここで生まれた出会いを、<br />どうか、あなたたちの未来へ。</p>
            <footer>大行列ドラゴン<span aria-hidden="true">龍</span></footer>
          </article>}
        {letter === 'saving' && <div className="ds-keepsake-book" aria-hidden="true"><div /><span>藤龍祭<br /><b>出会いの記録</b></span><i>縁</i></div>}
      </div>}
    </div>

    <div className="ds-copy">
      <div className="ds-eyebrow"><i />{copy?.eyebrow ?? '祭りを未来へつなぐ願い'}<i /></div>
      <h1 id="ds-title">{title}</h1>
      <p>{copy?.line ?? (letter === 'sealed' ? '託されたのは、一通の手紙と、ひとつの願い。' : letter === 'saving' ? 'スタンプ帳に、新しい願いが刻まれた。' : 'この出会いを、スタンプ帳に残そう。')}</p>
      {scene === 'letter' && <button ref={button} type="button" className="ds-letter-action" disabled={letter === 'saving'} onClick={() => {
        if (letter === 'sealed') { setLetter('open'); callbacks.current.onSound('dragon-paper') }
        else if (letter === 'open') { setLetter('saving'); callbacks.current.onSound('dragon-resolve') }
      }}>{letter === 'sealed' ? '手紙をひらく' : letter === 'open' ? '手紙をスタンプ帳へ' : '願いを受け取った'}<span aria-hidden="true">{letter === 'saving' ? '✦' : '→'}</span></button>}
    </div>
    <footer className="ds-footer"><span>{scene === 'letter' ? '出会いは、時を越える。' : '藤龍祭 — 出会いの記録'}</span>{auto && <div ref={progress} className="ds-scene-progress" aria-hidden="true"><i /></div>}<span className="ds-footer-mark" aria-hidden="true">龍</span></footer>
  </div>
}
