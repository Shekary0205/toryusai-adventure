import { useLayoutEffect, useRef, type RefObject } from 'react'
import DialogueWindow from './DialogueWindow'
import utsuro from './assets/utsuro-standing.png'
import ryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import { UTSURO_ENTRANCE_SECONDS, UTSURO_LINE_COUNT, utsuroLineAt } from './timeHolePartyDialogue'
import type { TimeHoleGame } from './timeHoleRules'

const speakers = {
  ryu: { name: 'りゅうりゅうくん', image: ryu, color: '#8fe3ae' },
  suketto: { name: 'すけっと', image: suketto, color: '#f0a5a5' },
  ellie: { name: 'エリーちゃん', image: ellie, color: '#efb4ed' },
  utsuro: { name: 'ウツロ', image: utsuro, color: '#c4b9dd' },
}
export default function TimeHoleUtsuroEncounter({ game, clock, reduced, onAdvance }: { game: TimeHoleGame; clock: RefObject<TimeHoleGame>; reduced: boolean; onAdvance: () => void }) {
  const time = game.storyTime, entered = time >= UTSURO_ENTRANCE_SECONDS
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const aura = root.current!.querySelector<HTMLElement>('.time-utsuro-aura')!
    const figure = root.current!.querySelector<HTMLElement>('.time-flight-utsuro')!
    const waves = [...root.current!.querySelectorAll<HTMLElement>('.time-utsuro-waves i')]
    let frame = 0
    const paint = () => {
      // Read the live game clock, not the HUD snapshot (which updates every 80ms).
      // Only composited visual styles change here; React keeps its inexpensive HUD rate.
      const time = clock.current.storyTime
      aura.style.opacity = String(Math.min(.75, time * .45))
      figure.style.opacity = String(Math.min(1, time / 1.4))
      figure.style.transform = `translate(${reduced ? 0 : Math.max(0, 1 - time / 3) * 180}px,${reduced ? 0 : Math.sin(time * 1.6) * 9}px) scale(${reduced ? 1 : .7 + Math.min(1, time / 3) * .3})`
      waves.forEach((wave, index) => {
        const delay = index * .55, p = Math.max(0, Math.min(1, (time - delay) / 2.7))
        wave.style.transform = `translate(-50%,-50%) scale(${reduced ? 2 : .15 + p * 12})`
        wave.style.opacity = String(time > delay ? Math.sin(p * Math.PI) * .85 : 0)
      })
      if (!entered && time < UTSURO_ENTRANCE_SECONDS) frame = requestAnimationFrame(paint)
    }
    paint()
    return () => cancelAnimationFrame(frame)
  }, [clock, entered, reduced])
  const line = utsuroLineAt(game.utsuroLine), speaker = speakers[line.speaker]
  return <div ref={root} className="time-utsuro-scene" data-dialogue={entered && !game.utsuroReady} data-paused={game.phase === 'paused'}>
    <div className="time-utsuro-aura" style={{ opacity: 0 }} />
    {!entered && <div className="time-utsuro-waves" aria-hidden="true">
      {[0, .55, 1.1].map(delay => <i key={delay} style={{ opacity: 0 }} />)}
    </div>}
    <div className="time-flight-utsuro" style={{ opacity: 0 }}>
      <span>忘却の影</span><strong>ウツロ</strong><img src={utsuro} alt="記憶を奪う忘却の影、ウツロ" />
    </div>
    <div className="time-utsuro-memories" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ left: `${8 + i * 6.5}%`, top: `${40 + i % 4 * 10}%`, animationDelay: `${-i * .43}s` }}>{['祭', '縁', '想', '憶'][i % 4]}</span>)}</div>
    {entered && !game.utsuroReady && <div className="time-utsuro-dialogue-layer">
      <button className="time-utsuro-advance" type="button" onClick={onAdvance} disabled={game.phase !== 'playing'} aria-label={game.utsuroLine === UTSURO_LINE_COUNT - 1 ? '会話を終えてウツロと対峙する' : '会話を進める'} />
      <section className="time-utsuro-dialogue" data-enemy={line.speaker === 'utsuro'} aria-label="ウツロとの会話">
        <img src={speaker.image} alt="" aria-hidden="true" />
        <div className="time-utsuro-speech" aria-live="polite" aria-atomic="true">
          <DialogueWindow speaker={speaker.name} text={line.text} speakerColor={speaker.color} footer={game.utsuroLine === UTSURO_LINE_COUNT - 1 ? '戦闘へ ▼' : '画面をタップで次へ ▼'} />
        </div>
      </section>
    </div>}
    {game.utsuroReady && <div className="time-utsuro-ready" role="status"><span>忘却の影</span><strong>ウツロ</strong><p>守るべき記憶が、ここにある。</p></div>}
  </div>
}
