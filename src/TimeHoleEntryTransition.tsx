import { useEffect, useRef } from 'react'
import './timeHoleEntryTransition.css'

export default function TimeHoleEntryTransition({ onDone }: { onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const root = dialog.current!
    root.showModal()
    root.focus()
    const timer = window.setTimeout(() => done.current(), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1200)
    return () => { window.clearTimeout(timer); root.close() }
  }, [])
  return <dialog ref={dialog} tabIndex={-1} className="time-hole-entry" aria-label="タイムホールへ移動中"
    onCancel={event => event.preventDefault()}>
    <div className="time-hole-entry-vortex" aria-hidden="true"><i /><i /><i /></div>
    <div className="time-hole-entry-dark" aria-hidden="true" />
    <span className="sr-only" role="status">時の回廊へ移動しています</span>
  </dialog>
}
