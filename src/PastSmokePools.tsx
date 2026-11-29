import type { SmokeEntryOrigin } from './SmokeEntryTransition'
import type { CSSProperties } from 'react'
import { PAST_SMOKES, type PastSmokeId } from './pastSmokeRules'
import './pastSmoke.css'

const PATH = 'M240 287 Q415 190 636 301 T912 463 Q1015 480 1116 265'
// Stroke width and opacity of the glow copies, widest first: together they approximate the old 7px drop-shadow.
const PATH_GLOW = [[11, .05], [9, .07], [7, .1], [5, .14], [3, .2]] as const

export default function PastSmokePools({ cleared, onSelect }: { cleared: readonly PastSmokeId[]; onSelect: (id: PastSmokeId, origin: SmokeEntryOrigin) => void }) {
  return <div className="past-smoke-pools">
    <svg className="past-smoke-path" viewBox="0 0 1200 735" preserveAspectRatio="none" aria-hidden="true">
      <path d={PATH} />
      {cleared.length === 3 && <>
        {PATH_GLOW.map(([width, opacity]) => <path key={width} className="past-smoke-path-glow" style={{ '--glow-width': width, '--glow-opacity': opacity } as CSSProperties} d={PATH} />)}
        <path className="past-smoke-path-light" d={PATH} />
      </>}
    </svg>
    {PAST_SMOKES.map(smoke => {
      const done = cleared.includes(smoke.id)
      return <button key={smoke.id} type="button" className="past-smoke-pool" data-cleared={done} data-smoke-id={smoke.id} disabled={done}
        style={{ left: `${smoke.x}%`, top: `${smoke.y}%`, '--purify-color': smoke.color, '--purify-rgb': smoke.rgb } as CSSProperties}
        aria-label={`黒煙溜まり ${smoke.number} ${smoke.location} ${smoke.name} ${done ? '浄化済み' : '浄化に挑戦'}`} onClick={event => {
          const box = event.currentTarget.getBoundingClientRect()
          onSelect(smoke.id, { x: Math.max(0, Math.min(1, (box.left + box.width / 2) / innerWidth)), y: Math.max(0, Math.min(1, (box.top + box.height * .45) / innerHeight)) })
        }}>
        <span className="past-smoke-pool-ring" aria-hidden="true" />
        <span className="past-smoke-plume" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--puff': i, left: `${4 + i * 17 % 53}%`, top: `${15 + i * 13 % 37}%` } as CSSProperties} />)}</span>
        <span className="past-smoke-pool-symbol" data-glyph={done ? undefined : smoke.kanji} aria-hidden="true">{done ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg> : smoke.kanji}</span>
        <span className="past-smoke-pool-label"><small>{done ? '浄化済み' : `黒煙溜まり ${smoke.number}`}</small><strong>{smoke.name}</strong></span>
      </button>
    })}
  </div>
}
