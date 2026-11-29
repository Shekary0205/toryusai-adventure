import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { PARTY_MEMBERS } from './partyMembers'
import { UTSURO_OPENING_LINES } from './utsuroOpeningLines'
import type { UtsuroBattleLine } from './utsuroStoryRules'
import dragon from './assets/gyoretsu-dragon-standing.png'
import './utsuroOpeningDialogue.css'

const SPEAKERS = {
  ryu: { ...PARTY_MEMBERS.ryu, tint: '#9ce5b4' },
  suketto: { ...PARTY_MEMBERS.A10, tint: '#f1b6c3' },
  ellie: { ...PARTY_MEMBERS.C4, tint: '#d8b9ff' },
  oni: { ...PARTY_MEMBERS['PAST-ONI'], tint: '#e5e5e5' },
  dragon: { name: '大行列ドラゴン', img: dragon, tint: '#ffd18e' },
}

export default function UtsuroOpeningDialogue({ screenRef, onDone, lines = UTSURO_OPENING_LINES, title = '決戦の前に', endLabel = '戦闘開始' }: {
  screenRef: RefObject<HTMLDivElement | null>; onDone: () => void
  lines?: readonly UtsuroBattleLine[]; title?: string; endLabel?: string
}) {
  const [step, setStep] = useState(0)
  const [portalTarget, setPortalTarget] = useState<HTMLDivElement | null>(null)
  const advanceRef = useRef<HTMLButtonElement>(null)
  const finished = useRef(false)
  const textId = useId()
  const line = lines[step]
  const speaker = SPEAKERS[line.speaker]
  const last = step === lines.length - 1

  // The containing screen can mount with this dialogue. Its host ref is ready
  // after layout effects, so resolve the tap target after the full commit.
  useEffect(() => { setPortalTarget(screenRef.current) }, [screenRef])
  useEffect(() => { advanceRef.current?.focus({ preventScroll: true }) }, [portalTarget])

  const advance = () => {
    if (finished.current) return
    if (last) { finished.current = true; onDone() }
    else setStep(current => Math.min(current + 1, lines.length - 1))
  }

  return <>
    <div className="utsuro-opening-dialogue" data-speaker={line.speaker} style={{ '--speaker-tint': speaker.tint } as CSSProperties}>
      <img key={line.speaker} className="utsuro-opening-portrait" src={speaker.img} alt={speaker.name} draggable={false} />
      <div className="utsuro-opening-bubble" id={textId} role="status" aria-live="polite" aria-atomic="true">
        <div className="utsuro-opening-speaker">{speaker.name}<span>{title}</span></div>
        <p className="utsuro-opening-text">{line.text}</p>
        <div className="utsuro-opening-hint">画面のどこでもタップで{last ? endLabel : '次へ'} <span>{step + 1} / {lines.length} ▸</span></div>
      </div>
    </div>
    {/* Stay inside the battle's native dialog, above every battle control. */}
    {portalTarget && createPortal(<button ref={advanceRef} type="button" className="utsuro-opening-advance"
      aria-label={last ? `会話を終えて${endLabel}` : '会話を次へ'} aria-describedby={textId}
      onClick={event => { event.stopPropagation(); advance() }}
      onKeyDown={event => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault() }}
    />, portalTarget)}
  </>
}
