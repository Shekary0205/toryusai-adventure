import type { RefObject } from 'react'
import { RING_APPROACH_MS, RING_GOOD_MS, ringRadius } from './starLiveRules'
import './rhythmRing.css'

// Shared with the external department's ring wave. The fixed radius and timing
// windows are identical in both encounters.
export default function RhythmRing({ active, remainingMs = RING_APPROACH_MS, burstKey, approachRef }: {
  active: boolean
  remainingMs?: number
  burstKey?: string | number
  approachRef?: RefObject<SVGCircleElement | null>
}) {
  return <svg viewBox="0 0 320 320" className="star-ring-svg" aria-hidden="true">
    <circle cx="160" cy="160" r="143" className="star-ring-orbit" />
    <circle cx="160" cy="160" r="62" className="star-ring-target-glow" />
    <circle cx="160" cy="160" r="62" className="star-ring-target-halo" /><circle cx="160" cy="160" r="62" className="star-ring-target-halo" />
    <circle cx="160" cy="160" r="62" className="star-ring-target" />
    {[0, 90, 180, 270].map(angle => <path key={angle} d="M160 85V93" transform={`rotate(${angle} 160 160)`} stroke="#ffe1a4" strokeWidth="2" />)}
    {/* Glows are wider, fainter rings underneath (no drop-shadow filter). A caller writing r through approachRef must also move these. */}
    {active && [0, 1].map(i => <circle key={i} cx="160" cy="160" r={ringRadius(remainingMs)} className={`star-ring-approach-glow star-ring-approach-glow--${i}`} data-close={Math.abs(remainingMs) <= RING_GOOD_MS} />)}
    {active && <circle ref={approachRef} cx="160" cy="160" r={ringRadius(remainingMs)} className="star-ring-approach" data-close={Math.abs(remainingMs) <= RING_GOOD_MS} />}
    {burstKey !== undefined && <circle key={burstKey} cx="160" cy="160" r="62" className="star-ring-burst" />}
  </svg>
}
