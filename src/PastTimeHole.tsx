import type { CSSProperties } from 'react'
import './pastTimeHole.css'

export default function PastTimeHole({ onEnter }: { onEnter: () => void }) {
  return <button type="button" onClick={onEnter} className="past-time-hole" aria-label="タイムホールに入る">
    <div className="past-time-hole-shadow"/>
    <div className="past-time-hole-body">
      <div className="past-time-hole-halo"/>
      <div className="past-time-hole-vortex"/>
      <div className="past-time-hole-core"/>
      <div className="past-time-hole-ring"/><div className="past-time-hole-ring past-time-hole-ring--outer"/>
      {Array.from({length:12},(_,i)=><i key={i} className="past-time-hole-mote" style={{'--hole-angle':`${i*30}deg`,'--hole-delay':`${-i*.31}s`} as CSSProperties}/>)}
    </div>
  </button>
}
