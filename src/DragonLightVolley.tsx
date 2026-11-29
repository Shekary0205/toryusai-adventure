import type { CSSProperties } from 'react'
import './dragonLight.css'

export default function DragonLightVolley() {
  return <div className="dragon-light-volley" data-dragon-light-effect aria-hidden="true">
    <div className="dragon-light-charge"><i/><i/></div>
    {Array.from({length:9},(_,i)=><div className="dragon-light-shot" key={i} style={{'--shot-x':`${(i%3-1)*29}vw`,'--shot-delay':`${.75+Math.floor(i/3)*.16}s`,'--shot-angle':`${(i%3-1)*-27}deg`} as CSSProperties}><i/></div>)}
    {[0,1,2].map(i=><div className="dragon-light-hit" key={i} style={{left:`${20+i*30}%`}}><i/><i/><b/></div>)}
    <div className="dragon-light-haze"/>
  </div>
}
