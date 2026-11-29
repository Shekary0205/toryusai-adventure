import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import FestivalEnding from './FestivalEnding'
import type { EndingSound } from './festivalEndingSequence'
import type { GetEndingAudio } from './endingCinematicMusic'
import './utsuroFinale.css'

export function UtsuroBattleDialog({ children, label = '亜空間の決戦' }: { children: ReactNode; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => { dialog.current?.focus({ preventScroll: true }) }, [label])
  return <dialog ref={dialog} tabIndex={-1} className="utsuro-battle-dialog" aria-label={label} onCancel={event => event.preventDefault()}>{children}</dialog>
}

export default function UtsuroFinale({ won, onRetry, onExit, exitLabel, onSound, onComplete, onReturn, soundOn, onToggleSound, getAudio }: {
  won: boolean; onRetry: () => void; onExit: () => void; exitLabel: string; onSound?: (cue: EndingSound) => void
  onComplete?: () => void; onReturn?: () => void; soundOn: boolean; onToggleSound: () => void
  getAudio?: GetEndingAudio
}) {
  const finishedButton = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (!won) finishedButton.current?.focus({ preventScroll: true }) }, [won])
  if (won) return <FestivalEnding onExit={onExit} exitLabel={exitLabel} onComplete={onComplete} onSound={onSound} onReturn={onReturn} soundOn={soundOn} onToggleSound={onToggleSound} getAudio={getAudio} />
  return <div className="utsuro-finale" data-stage="retry" aria-label="再挑戦">
    <div className="utsuro-finale-aurora" aria-hidden="true" />
    <div className="utsuro-retry-message"><span>THE LIGHT REMAINS</span><h2>まだ、灯は消えない。</h2><p>みんなの応援が、もう一度立ち上がる力になる。<br />仲間の体力を回復して、決戦に再挑戦しよう。</p></div>
    <div className="utsuro-finale-actions"><button ref={finishedButton} type="button" onClick={onRetry}>ウツロ戦に再挑戦</button><button type="button" onClick={onExit}>{exitLabel}</button></div>
  </div>
}
