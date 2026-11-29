import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { PARTY_MEMBERS } from './partyMembers'
import utsuro from './assets/utsuro-standing.png'
import dragon from './assets/ryuryu-wisteria-tree-dragon.png'
import book from './assets/ryuryu-stamp-book-hands.png'
import bookBack from './assets/ryuryu-stamp-book-back.png'
import host from './assets/enemies/magic.png'
import guestCat from './assets/enemies/cat.png'
import guestLantern from './assets/enemies/a1.png'
import guestDragon from './assets/gyoretsu-dragon-bust.png'
import drawEndingEffects from './festivalEndingRenderer'
import type { EndingArtwork } from './festivalAwakeningRenderer'
import EndingCinematicMusic, { type GetEndingAudio } from './endingCinematicMusic'
import awakeningMusic from './assets/audio/ryuryu-awakening-cinematic.m4a'
import { createEndingClock, ENDING_DIALOGUE, ENDING_LEGEND, ENDING_SCENES, ENDING_TIMING, nextEndingScene, type EndingScene, type EndingSound } from './festivalEndingSequence'
import { perfDpr, subscribePerf } from './perf'
import './festivalEnding.css'

const SPEAKERS = {
  ryu: { name: 'りゅうりゅうくん', img: PARTY_MEMBERS.ryu.img },
  suketto: { name: 'すけっと', img: PARTY_MEMBERS.A10.img },
  ellie: { name: 'エリーちゃん', img: PARTY_MEMBERS.C4.img },
  host: { name: 'マジック倶楽部', img: host },
  audience: { name: '会場のみんな', img: guestCat },
}
// The two cinematic shots repaint at full rate; dialogue, stage, legend and closing scenes only carry slow ambience (30fps).
const PAINT_INTERVAL = { cinema: 1000 / 60, ambient: 1000 / 30, reduced: 100 }
// Each bowing wrapper takes its portrait's proportions, so the row shrinks exactly as when the images were the flex items.
const keepAspect = (image: HTMLImageElement | null) => { if (image?.naturalWidth) image.parentElement!.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}` }
const TITLES: Record<EndingScene, string> = { warning: '残された影', rampage: '忘却の暴走', promise: 'スタンプ帳の約束', awakening: '藤の龍、覚醒', seal: '想いの封印', farewell: '未来への帰り道', return: '現実へ', applause: 'マジックショー', reunion: 'ただいま、藤龍祭', legend: 'スタンプ帳に記された由来', end: '冒険の思い出' }

export default function FestivalEnding({ onExit, exitLabel, onComplete, onSound, onReturn, soundOn, onToggleSound, previewScene, getAudio }: {
  onExit: () => void; exitLabel: string; onComplete?: () => void; onSound?: (sound: EndingSound) => void
  onReturn?: () => void; soundOn: boolean; onToggleSound: () => void
  previewScene?: 'awakening'
  getAudio?: GetEndingAudio
}) {
  const [scene, setScene] = useState<EndingScene>(import.meta.env.DEV && previewScene ? previewScene : 'warning')
  const [line, setLine] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [ready, setReady] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [caption, setCaption] = useState<readonly [number, string, string] | undefined>()
  const artwork = useRef<EndingArtwork | undefined>(undefined)
  const music = useRef<EndingCinematicMusic | null>(null)
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), progress = useRef<HTMLDivElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null), endTitle = useRef<HTMLHeadingElement>(null)
  const completed = useRef(false), returned = useRef(false), advancing = useRef(false)
  const active = ready && !paused && !hidden
  const callbacks = useRef({ onSound, onReturn, onComplete, active, reduced, soundOn, getAudio })
  callbacks.current = { onSound, onReturn, onComplete, active, reduced, soundOn, getAudio }
  const lines = ENDING_DIALOGUE[scene], currentLine = lines?.[line], speaker = currentLine && SPEAKERS[currentLine.speaker]
  const timed = !!ENDING_TIMING[scene]
  const stage = ['return', 'applause', 'reunion', 'end'].includes(scene)
  const next = () => {
    if (!ready || paused || hidden || advancing.current) return
    if (lines && line < lines.length - 1) { setLine(value => value + 1); return }
    advancing.current = true
    setScene(value => nextEndingScene(value)); setLine(0)
  }
  const nextRef = useRef(next); nextRef.current = next

  useEffect(() => {
    const player = new EndingCinematicMusic(awakeningMusic, () => callbacks.current.getAudio?.() ?? null)
    music.current = player
    return () => { player.dispose(); if (music.current === player) music.current = null }
  }, [])

  useEffect(() => {
    if (!active || !soundOn || scene !== 'awakening' && scene !== 'seal') music.current?.stop()
  }, [active, soundOn, scene])

  useEffect(() => {
    let disposed = false
    // Decode only art this finale shows; the canvas keeps entries 0-2 and 4. Unseen party members stay undecoded.
    Promise.all([dragon, PARTY_MEMBERS.ryu.img, book, bookBack, utsuro, host, PARTY_MEMBERS.A10.img, PARTY_MEMBERS.C4.img, guestCat, guestLantern].map(async src => {
      const image = new Image(); image.src = src
      await image.decode().catch(() => {})
      return image
    })).then(([dragonImage, ryuImage, bookImage, , utsuroImage]) => {
      if (disposed) return
      artwork.current = { dragon: dragonImage, ryu: ryuImage, book: bookImage, utsuro: utsuroImage }; setReady(true)
    })
    const visibility = () => setHidden(document.hidden)
    const media = matchMedia('(prefers-reduced-motion: reduce)'), motion = () => setReduced(media.matches)
    document.addEventListener('visibilitychange', visibility); media.addEventListener('change', motion)
    return () => { disposed = true; document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', motion) }
  }, [])

  useEffect(() => {
    advancing.current = false
    setCaption(ENDING_TIMING[scene]?.captions[0])
    if (!ready) return
    if (scene === 'end') {
      endTitle.current?.focus({ preventScroll: true })
      if (!completed.current) { completed.current = true; callbacks.current.onComplete?.() }
    } else nextButton.current?.focus({ preventScroll: true })
    if (scene === 'applause' && !returned.current) { returned.current = true; callbacks.current.onReturn?.() }
  }, [scene, ready])

  useEffect(() => {
    const node = canvas.current!, element = root.current!, ctx = node.getContext('2d')
    const clock = createEndingClock(scene)
    const interval = scene === 'awakening' || scene === 'seal' ? PAINT_INTERVAL.cinema : PAINT_INTERVAL.ambient
    let raf = 0, width = 1, height = 1, dpr = 1, lastPaint = -100, lastCaption = -1, dirty = true, lastReduced = callbacks.current.reduced, lastFrame = -1, frameGap = 1000 / 60
    const resize = () => {
      const box = element.getBoundingClientRect(); width = box.width; height = box.height; dpr = perfDpr(1.5)
      node.width = Math.round(width * dpr); node.height = Math.round(height * dpr)
      dirty = true
    }
    const observer = new ResizeObserver(resize); observer.observe(element); resize()
    const unsubscribe = subscribePerf(resize)
    const frame = (now: number) => {
      // The display's frame period: it snaps down to the shortest gap and creeps up slowly, so a dropped frame barely moves it.
      if (lastFrame >= 0 && now - lastFrame >= 4) frameGap = Math.min(now - lastFrame, frameGap + (Math.min(now - lastFrame, 100) - frameGap) * .05)
      lastFrame = now
      const enabled = callbacks.current.active && !document.hidden
      const f = clock.step(now, enabled)
      music.current?.sync(scene, f.elapsed, enabled && callbacks.current.soundOn)
      if (lastReduced !== callbacks.current.reduced) { lastReduced = callbacks.current.reduced; dirty = true }
      // Paint every n-th display frame, with n chosen so the rate never falls below the target (75Hz paints 37.5fps, 144Hz 36fps) and stays evenly spaced.
      const wait = callbacks.current.reduced ? PAINT_INTERVAL.reduced : interval, every = Math.max(1, Math.floor(wait / frameGap + .05))
      if (dirty || enabled && now - lastPaint >= (every - .5) * frameGap) {
        if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawEndingEffects(ctx, width, height, scene, f.elapsed, callbacks.current.reduced, artwork.current) }
        if (progress.current) progress.current.style.transform = `scaleX(${f.progress})`
        lastPaint = now; dirty = false
      }
      if (f.caption && f.caption[0] !== lastCaption) { lastCaption = f.caption[0]; setCaption(f.caption) }
      f.sounds.forEach(sound => callbacks.current.onSound?.(sound))
      if (f.complete) { nextRef.current(); return }
      raf = requestAnimationFrame(frame)
    }
    // Reset the last-active sample immediately, even if RAF is suspended in a hidden tab.
    const visibility = () => { clock.step(performance.now(), false); if (document.hidden) music.current?.stop() }
    document.addEventListener('visibilitychange', visibility)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); observer.disconnect(); unsubscribe(); document.removeEventListener('visibilitychange', visibility) }
  }, [scene])

  return <div ref={root} className="festival-ending" data-scene={scene} data-paused={!active} data-reduced={reduced} aria-label="藤龍祭のエンディング">
    {!ready && <div className="ending-loading" role="status">思い出の光を集めています…</div>}
    <div className="ending-world" aria-hidden="true">
      <div key={`sky-${['awakening', 'seal', 'farewell'].includes(scene) ? 'binding' : scene}`} className="ending-nebula" /><div className="ending-horizon" />
      {['warning', 'rampage', 'promise'].includes(scene) && <div key={scene} className="ending-space-actors">
        <div className="ending-void"><i /><img src={utsuro} alt="" /></div>
        {scene === 'promise' && <>
          <div className="ending-book"><img src={book} alt="" /><span>出会いが、力になる。</span></div>
          <div className="ending-small-ryu"><img src={PARTY_MEMBERS.ryu.img} alt="" /></div>
        </>}
      </div>}
      {/* The zoom wrapper carries the return's fade and pull-back on the compositor; the blur stays on the theatre itself. */}
      {stage && <div key={scene} className="ending-theatre-zoom"><div className="ending-theatre">
        <div className="ending-stage-back"><i /><i /><i /></div>
        <div className="ending-stage-sign"><span>藤龍祭 · 204教室</span><strong>地球版 魔法学園</strong><small>MAGIC SHOW</small></div>
        <div className="ending-curtain ending-curtain--left" /><div className="ending-curtain ending-curtain--right" />
        <div className="ending-stage-floor" />
        <img className="ending-magician" src={host} alt="" />
        <div className="ending-friends">{(['A10', 'ryu', 'C4'] as const).map((id, i) => <span key={id} style={{ '--i': i } as CSSProperties}><img ref={keepAspect} src={PARTY_MEMBERS[id].img} alt="" onLoad={event => keepAspect(event.currentTarget)} /></span>)}</div>
        <div className="ending-audience">{[guestLantern, guestCat, guestDragon, guestCat, guestLantern].map((src, i) => <div key={i} style={{ '--i': i } as CSSProperties}><img src={src} alt="" /><i /><i /></div>)}</div>
        <div className="ending-cheers"><span>すごい！</span><span>ブラボー！</span><span>感動した！</span></div>
      </div></div>}
      {scene === 'return' && <div className="ending-return-veil" />}
    </div>
    <canvas className="ending-effects" ref={canvas} aria-hidden="true" />
    <div className="ending-vignette" aria-hidden="true" />
    {['awakening', 'seal'].includes(scene) && <div className="ending-cinema-frame" aria-hidden="true" />}
    <header className="ending-header"><div><span>藤龍祭 出展紹介アドベンチャー</span><strong>終章 <i /> {TITLES[scene]}</strong></div>
      <div className="ending-controls"><button type="button" onClick={onToggleSound} aria-label={soundOn ? '音を消す' : '音を出す'} aria-pressed={soundOn}>{soundOn ? '♪ ON' : '♪ OFF'}</button>
        {scene !== 'end' && <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? '演出を再開' : '演出を一時停止'}>{paused ? '▶ 再開' : 'Ⅱ 停止'}</button>}</div>
    </header>
    {paused && <div className="ending-pause" role="status">一時停止中<button type="button" onClick={() => setPaused(false)}>続きを見る</button></div>}
    {timed && caption && <div className="ending-caption" role="status" aria-live="polite" aria-atomic="true" key={`${scene}-${caption[0]}`}><span>{String(ENDING_SCENES.indexOf(scene) + 1).padStart(2, '0')} / FINALE</span><h2>{caption[1]}</h2><p>{caption[2]}</p></div>}
    {currentLine && speaker && <section className="ending-dialogue" aria-label={TITLES[scene]}>
      <img src={speaker.img} alt="" /><div role="status" aria-live="polite" aria-atomic="true"><span>{speaker.name}</span><p key={`${scene}-${line}`}>{currentLine.text}</p></div>
      <button ref={nextButton} type="button" disabled={!active} onClick={next} onKeyDown={event => { if (event.repeat) event.preventDefault() }} aria-label={line === lines!.length - 1 ? '会話を終えて次の場面へ' : '会話を次へ'}><small>{line + 1} / {lines!.length}</small>次へ <b>→</b></button>
    </section>}
    {timed && <footer className="ending-playback"><div className="ending-progress"><div ref={progress} /></div><button ref={nextButton} type="button" onClick={next} disabled={!active}>この場面を送る <span>›</span></button></footer>}
    {scene === 'legend' && <section className="ending-legend" aria-labelledby="ending-legend-title">
      <figure className="ending-legend-art">
        <img src={bookBack} alt="りゅうりゅうくんの両手に包まれたスタンプ帳の裏面。藤の木のような龍の挿絵と、藤龍祭の由来が記されている。" />
        <figcaption>スタンプ帳の裏面に、残されていた物語。</figcaption>
      </figure>
      <div className="ending-legend-copy">
        <span className="ending-card-eyebrow">あの日の冒険は、祭りの名に。</span>
        <h2 id="ending-legend-title">{ENDING_LEGEND.title}</h2>
        <div className="ending-legend-inscription">{ENDING_LEGEND.paragraphs.map(text => <p key={text}>{text}</p>)}</div>
        <button ref={nextButton} type="button" className="ending-exit" disabled={!active} onClick={next} onKeyDown={event => { if (event.repeat) event.preventDefault() }}>物語を閉じる<span aria-hidden="true">→</span></button>
      </div>
    </section>}
    {scene === 'end' && <section className="ending-card">
      <span className="ending-card-eyebrow">冒険の記憶を、未来へ。</span><h1 ref={endTitle} tabIndex={-1}>祭りは、<br /><em>想いでつながる。</em></h1>
      <div className="ending-card-rule">✦</div><p>藤の龍はウツロを封じ、<br />みんなの笑顔が、藤龍祭に戻りました。</p>
      <p className="ending-thanks">一緒に冒険してくれて、ありがとう。</p><span className="ending-fin">おしまい</span>
      <button type="button" className="ending-exit" onClick={onExit}>{exitLabel}<span aria-hidden="true">→</span></button>
    </section>}
  </div>
}
