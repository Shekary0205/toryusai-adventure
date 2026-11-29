import { useId, type CSSProperties } from 'react'
import { GACHA_REWARDS, type GachaPhase, type GachaReward } from './kpalGachaRules'
import './kpalGacha.css'

const CAPSULES = [
  [93, 105, -24, 0], [147, 100, 25, 2], [193, 112, -12, 3],
  [73, 143, 18, 4], [122, 140, -30, 1], [170, 144, 22, 0], [211, 153, -35, 2],
  [92, 179, 34, 3], [143, 179, -10, 4], [191, 184, 30, 1],
]

export default function KpalGacha({ phase, reward, drawNumber, disabled, onSpin }: {
  phase: GachaPhase; reward: GachaReward | null; drawNumber: number; disabled: boolean; onSpin: () => void
}) {
  const id = useId().replace(/:/g, '')
  return <div className="kpal-machine-scene" data-phase={phase} style={{ '--capsule-color': reward?.color ?? '#fb7185' } as CSSProperties}>
    <div className="kpal-machine-heading"><span>KPAL · ACTIVITY CAPSULE</span><h2>今回の<span>ガチャタイム</span></h2></div>
    <div className="kpal-machine-halo" aria-hidden="true" />
    <button type="button" className="kpal-machine" onClick={onSpin} disabled={disabled} aria-label="ガチャのハンドルを回す">
      <svg viewBox="0 0 280 350" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fda4af"/><stop offset=".45" stopColor="#dc4777"/><stop offset="1" stopColor="#862851"/></linearGradient>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#d7fcff" stopOpacity=".55"/><stop offset="1" stopColor="#6475af" stopOpacity=".4"/></linearGradient>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff5c4"/><stop offset=".55" stopColor="#efc878"/><stop offset="1" stopColor="#b8833e"/></linearGradient>
          <clipPath id={`${id}-globe`}><path d="M57 79 Q140 37 223 79 L235 164 Q238 196 213 207 H67 Q42 196 45 164Z"/></clipPath>
        </defs>
        <ellipse cx="140" cy="334" rx="110" ry="13" fill="#08071e" opacity=".5"/>
        <path d="M64 196 H216 L235 308 Q236 323 219 326 H61 Q44 323 45 308Z" fill={`url(#${id}-body)`} stroke="#ffb4cc" strokeWidth="2"/>
        <path d="M59 209 L50 304 Q50 315 63 316 H215" fill="none" stroke="#ffe5e2" strokeWidth="3" opacity=".3"/>
        <path d="M57 79 Q140 37 223 79 L235 164 Q238 196 213 207 H67 Q42 196 45 164Z" fill={`url(#${id}-glass)`} stroke="#d8f3ff" strokeWidth="3"/>
        <g clipPath={`url(#${id}-globe)`}>
          {CAPSULES.map(([x, y, angle, color], index) => <g key={index} transform={`translate(${x} ${y})`}>
            <g className="kpal-inner-capsule" style={{ '--capsule-index': index } as CSSProperties}><g transform={`rotate(${angle})`}>
              <circle r="23" fill="#ecf0ff"/>
              <path d="M-23 0 A23 23 0 0 1 23 0Z" fill={GACHA_REWARDS[color].color}/>
              <path d="M-23 0 H23" stroke="#4b3153" strokeOpacity=".4" strokeWidth="2"/>
              <ellipse cx="-7" cy="-12" rx="7" ry="3" fill="white" opacity=".65"/>
              <path d="M-18 7 Q-8 23 11 15" fill="none" stroke="#b5b6d0" strokeWidth="3" opacity=".6"/>
            </g></g>
          </g>)}
          <path d="M65 96 Q54 138 61 167" fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" opacity=".55"/>
          <path d="M218 113 L223 145" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".3"/>
        </g>
        <path d="M55 79 Q140 42 225 79 L221 60 Q140 16 59 60Z" fill={`url(#${id}-body)`} stroke="#ffb4cc" strokeWidth="2"/>
        <rect x="97" y="35" width="86" height="34" rx="12" fill="#ffefcb" stroke="#d3a665" strokeWidth="2"/>
        <text x="140" y="59" textAnchor="middle" fill="#892e56" fontSize="23" fontWeight="900" letterSpacing="3">KPAL</text>
        <rect x="50" y="199" width="180" height="15" rx="7.5" fill={`url(#${id}-gold)`}/>
        <circle cx="103" cy="254" r="32" fill="#762944" stroke="#f5c786" strokeWidth="4"/>
        <circle cx="103" cy="254" r="24" fill={`url(#${id}-gold)`}/>
        <g className="kpal-handle"><rect x="76" y="247" width="54" height="14" rx="7" fill="#fff0cd" stroke="#b57846" strokeWidth="2"/><circle cx="103" cy="254" r="5" fill="#ce995a"/></g>
        <path d="M81 221 Q105 208 123 225 M116 217 L123 225 L125 215" fill="none" stroke="#fff3d5" strokeWidth="2" strokeLinecap="round"/>
        <rect x="153" y="230" width="40" height="11" rx="5" fill="#792846" stroke="#fbb4c6"/>
        <text x="172" y="265" textAnchor="middle" fill="#ffe5da" fontSize="11" fontWeight="800">LUCKY!</text>
        <rect x="106" y="289" width="70" height="29" rx="12" fill="#462238" stroke="#f7bcbd" strokeWidth="3"/>
        <path d="M115 297 H167" stroke="#26172a" strokeWidth="5" strokeLinecap="round"/>
        <rect x="39" y="322" width="202" height="12" rx="6" fill={`url(#${id}-gold)`}/>
      </svg>
      {phase === 'idle' && <span className="kpal-tap-hint">タップでまわす <b>↻</b></span>}
    </button>
    <div className="kpal-capsule-space" key={drawNumber} aria-hidden="true">
      {(phase === 'dropping' || phase === 'reveal') && <div className="kpal-prize-capsule"><i className="kpal-capsule-top"/><i className="kpal-capsule-bottom"/>{phase === 'reveal' && <span className="kpal-prize-icon">{reward?.icon}</span>}</div>}
      {phase === 'reveal' && Array.from({ length: 8 }, (_, i) => <i className="kpal-confetti" key={i} style={{ '--i': i, '--angle': `${i * 137.5}deg`, '--distance': `${65 + (i % 3) * 24}px` } as CSSProperties}/>)}
    </div>
    <div className="kpal-machine-call" aria-hidden="true">{phase === 'spinning' ? 'ガラガラ…' : phase === 'dropping' ? 'コロン！' : phase === 'reveal' ? 'パカッ！' : '何が出るかは、お楽しみ。'}</div>
  </div>
}
