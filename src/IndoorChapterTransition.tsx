import { useCallback, useEffect, useRef, useState } from 'react'
import ryuryuImg from './assets/ryuryu-hd.png'
import sukettoImg from './assets/suketto-hd.png'
import ellieImg from './assets/ellie-hd.png'
import './indoorJourney.css'

export default function IndoorChapterTransition({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [phase, setPhase] = useState<'ready' | 'opening' | 'fadeOut' | 'fadeIn'>('ready')
  const opening = phase !== 'ready'
  const callbacks = useRef({ onReveal, onDone })
  callbacks.current = { onReveal, onDone }
  const started = useRef(false)
  const completed = useRef(false)
  const finish = useCallback(() => {
    if (completed.current) return
    completed.current = true
    callbacks.current.onDone()
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    dialog.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  useEffect(() => {
    if (phase === 'ready') return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Keep a short dissolve in reduced-motion mode, without the door movement.
    if (phase === 'fadeIn') callbacks.current.onReveal()
    const timeout = window.setTimeout(() => {
      if (phase === 'opening') setPhase('fadeOut')
      else if (phase === 'fadeOut') setPhase('fadeIn')
      else finish()
    }, phase === 'opening' ? (reducedMotion ? 0 : 1800) : reducedMotion ? 200 : phase === 'fadeOut' ? 650 : 850)
    return () => window.clearTimeout(timeout)
  }, [phase, finish])

  const openDoors = () => {
    if (started.current) return
    started.current = true
    setPhase('opening')
  }

  return <dialog ref={dialogRef} tabIndex={-1} className={`indoor-chapter${opening ? ' indoor-chapter--opening' : ''}`} data-phase={phase} aria-label={phase === 'fadeIn' ? '室内マップへ移動中' : undefined} aria-labelledby={phase === 'fadeIn' ? undefined : 'indoor-chapter-title'}
    onCancel={event => event.preventDefault()}>
    <div className="indoor-chapter-doors" aria-hidden="true">
      <div className="indoor-chapter-door indoor-chapter-door--left" />
      <div className="indoor-chapter-door indoor-chapter-door--right" onAnimationEnd={event => {
        if (phase === 'opening' && event.animationName === 'indoor-door-right') setPhase('fadeOut')
      }} />
    </div>
    <div className="indoor-chapter-scene">
      <p className="indoor-chapter-eyebrow">藤龍祭アドベンチャー <span aria-hidden="true">✦</span> 新たな出会い</p>
      <div className="indoor-chapter-ornament" aria-hidden="true">✧ ── ✦ ── ✧</div>
      <h1 id="indoor-chapter-title">ここから、<strong>室内編へ。</strong></h1>
      <p className="indoor-chapter-caption">扉の向こうにも、お祭りはつづく。</p>
      <div className="indoor-chapter-party" aria-label="りゅうりゅうくん、すけっと、エリーちゃんと室内へ">
        <img src={sukettoImg} alt="すけっと" />
        <img src={ryuryuImg} alt="りゅうりゅうくん" />
        <img src={ellieImg} alt="エリーちゃん" />
      </div>
      <p className="indoor-chapter-destination">1号館 1階・エントランス</p>
      <button type="button" onClick={openDoors} disabled={opening} onKeyDown={event => { if (event.repeat) event.preventDefault() }}>
        {opening ? '扉を開いています…' : <>室内へ進む <span aria-hidden="true">→</span></>}
      </button>
    </div>
    {(phase === 'fadeOut' || phase === 'fadeIn') && <div key={phase} className="indoor-chapter-fade" aria-hidden="true" onAnimationEnd={event => {
      if (event.target !== event.currentTarget) return
      if (phase === 'fadeOut') setPhase('fadeIn')
      else finish()
    }} />}
  </dialog>
}
