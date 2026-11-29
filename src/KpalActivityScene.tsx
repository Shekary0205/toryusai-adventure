import type { CSSProperties } from 'react'
import KpalEventArt from './KpalEventArt'

const MENDAKO_COLORS = ['#fa9db6', '#b4a2ec', '#ffc984', '#89d7d8', '#aad99a', '#e9a7e3', '#8cbce9']

export default function KpalActivityScene({ scene, characterSrc }: { scene: string; characterSrc?: string }) {
  if (scene === 'mendako') return <>
    <div className="ke-sea-light"/>
    {[0,1,2,3,4,5,6].map(i => <i key={i} className="ke-sea-bubble" style={{'--i':i} as CSSProperties}/>)}
    <div className="ke-mendako-school">{Array.from({length:24}, (_,i) => <div key={i} className="ke-mendako-drop" style={{
      '--x':`${2 + (i * 37) % 78}%`, '--y':`${35 + (i * 17) % 46}%`, '--tilt':`${(i % 7 - 3) * 9}deg`, '--delay':`${(i % 8) * .075}s`, '--size':`${65 + (i % 4) * 14}px`, zIndex: i % 4,
    } as CSSProperties}><KpalEventArt kind="mendako" color={MENDAKO_COLORS[i % MENDAKO_COLORS.length]}/></div>)}</div>
    <div className="ke-mendako-impact"/>
    <span className="ke-onoma">めんだこ注意報！</span>
  </>
  if (scene === 'zazen') return <>
    <div className="ke-zen-glow"/>
    <KpalEventArt kind="zazen-garden" className="ke-zen-garden"/>
    <span className="ke-zen-calligraphy">心を、ととのえる。</span>
    {Array.from({length:9}, (_,i)=><span key={i} className="ke-zen-mote" style={{'--i':i, '--x':`${12 + i * 9.5}%`, '--travel':`${(4 - i) * 16}px`} as CSSProperties}/>)}
    <span className="ke-onoma">りぃーん……</span>
  </>
  if (scene === 'crane') return <>
    <div className="ke-arcade-rays"/>
    <div className="ke-crane-status"><span className="ke-crane-step ke-crane-step--grab">LOCK ON</span><span className="ke-crane-step ke-crane-step--lift">CATCH!</span><span className="ke-crane-step ke-crane-step--drop">あっ……！</span></div>
    <KpalEventArt kind="crane" characterSrc={characterSrc} className="ke-crane-machine"/>
    <KpalEventArt kind="crane-lights" className="ke-crane-machine ke-crane-lights"/>
    <div className="ke-crane-impact"/>
    <span className="ke-onoma">つかまった〜！</span>
  </>
  return null
}
