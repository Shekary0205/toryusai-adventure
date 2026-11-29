import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { battleTimingZones } from './battleTiming'
import './battleTiming.css'

export default function BattleTimingZones({ perfect, good, edges, beat }: { perfect: number; good: number; edges: boolean; beat: number }) {
  return <>{(['good', 'perfect'] as const).flatMap(kind => battleTimingZones(kind === 'perfect' ? perfect : good, edges).map((zone, i) =>
    <div key={`${kind}-${edges}-${i}`} data-timing-zone={kind} className={`battle-timing-zone ${edges ? 'battle-timing-zone--edge' : ''}`} style={{ left: `${zone.left}%`, width: `${zone.width}%`, transition: 'width 0.6s ease' }}>
      {kind === 'perfect' && <ZoneFlash beat={beat}>{edges ? 'PERFECT' : 'JUST'}</ZoneFlash>}
    </div>
  ))}</>
}

// The flash rewinds in place on every beat. A span keyed by the beat inserted a node each beat, and the page's
// :has() rules then restyled the whole battle (~900 elements, ~20ms on a slow phone, right after every PERFECT).
function ZoneFlash({ beat, children }: { beat: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    // Seeking alone restarts a finished animation (as BeatReplay in App.tsx).
    ref.current?.getAnimations().forEach(animation => { animation.currentTime = 0 })
  }, [beat])
  return <span ref={ref} style={{ animation: 'beat-zone 0.42s ease-out both' }}>{children}</span>
}
