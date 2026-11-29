import type { CSSProperties } from 'react'
import { DRAGON_WIND_MS } from './dragonBattleRules'
import './dragonWind.css'

const ribbon = (i: number) => `M-300 ${70+i*65}C${300+i*18} ${-150+i*70} ${900-i*22} ${400+i*36} 400 ${410+i*30}S-200 ${240+i*32} 1300 ${900+i*35}`

export default function DragonWindAttack() {
  return <div className="dragon-wind-attack" data-dragon-wind-effect aria-hidden="true" style={{ '--wind-hit': `${DRAGON_WIND_MS.impact}ms`, '--wind-duration': `${DRAGON_WIND_MS.finish}ms` } as CSSProperties}>
    <div className="dragon-wind-pressure" />
    <div className="dragon-wind-streams">
      {/* No drop-shadow (dragonWind.css) over the whole svg, which was re-blurred every frame while the dashes run.
          Only the thick ribbons' glow was visible; two wider, faint strokes under them stand in for it. */}
      <svg viewBox="0 0 1000 900" preserveAspectRatio="none" fill="none" style={{ filter: 'none' }}>
        <g>{[2, 5, 8, 11].flatMap(i => ([[20, .05], [28, .03]] as const).map(([width, opacity]) => <path key={`${i}-${width}`} d={ribbon(i)}
          style={{ '--ribbon-delay': `${i*.035}s`, stroke: '#cbd8c6', strokeOpacity: opacity, strokeWidth: width, strokeDasharray: '80 800' } as CSSProperties}/>))}</g>
        <g>{Array.from({length:12},(_,i)=><path key={i} d={ribbon(i)} style={{'--ribbon-delay':`${i*.035}s`} as CSSProperties}/>) }</g>
      </svg>
    </div>
    <div className="dragon-wind-front"/>
    <div className="dragon-wind-debris">{Array.from({length:48},(_,i)=><i key={i} style={{top:`${(i*37)%100}%`,'--debris-delay':`${.7+i%12*.08}s`,'--debris-y':`${(i%7-3)*40}px`,'--debris-size':`${2+i%5*2}px`} as CSSProperties}/>)}</div>
    <div className="dragon-wind-shock"/>
  </div>
}
