import { memo, useId, useLayoutEffect, useRef, type CSSProperties } from 'react'
import FxCanvas, { FxImage } from './BattleFxCanvas'
import { perfCount } from './perf'
import smokeImageUrl from './assets/dragon-fx/smoke.webp'
import beamImageUrl from './assets/dragon-fx/beam.svg'
import './dragonRuins.css'

function Fracture({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  const seam = 'M0 0l3 11 -2 7 5 9 -1 6 4 12 -3 8 2 10 -4 13 3 8 -1 13 4 9 -2 14';
  return <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} strokeLinejoin="round" strokeLinecap="round">
    <path d={seam} stroke="#b3a38a" strokeOpacity=".32" strokeWidth="1.8" transform="translate(1 .5)"/>
    <path d={seam} stroke="#090c10" strokeWidth="1.4"/>
    <path d="M6 27l8 5 3 8 7 3M9 45l-8 7 -4 2 -3 9M4 76l9 5 2 6 5 4M6 103l-6 6 -2 11" stroke="#0c1013" strokeWidth=".7"/>
    <path d="M3 19l3 5 -1 9 -2 -6ZM8 60l-2 9 3 5 1 -7Z" fill="#080b0e"/>
  </g>
}

// The sway turns a box holding the fitted svg; animating a <g> inside it repainted the svg every frame. Chrome never runs a
// transform animation of an <svg> element itself on the compositor when the page is zoomed (any phone's pixel ratio), so the
// sway is on a <div>. The roots never swayed, so they sit in a still svg of the same frame on top.
function DeadTree({ side, distant = false }: { side: 'left' | 'right'; distant?: boolean }) {
  return <div className={`dragon-dead-tree dragon-dead-tree--${side} ${distant ? 'dragon-dead-tree--distant' : ''}`}>
    <div className="dragon-dead-tree-sway"><svg viewBox="0 0 180 360" fill="none" preserveAspectRatio="xMidYMax meet">
      <path d="M66 352L77 313 79 265 72 225 80 186 76 153 87 117 81 84 92 52 95 13 99 53 90 87 96 119 88 155 93 189 85 227 93 265 89 313 105 352 88 345 84 333 80 348Z" fill="#151718" stroke="#746a563f" strokeWidth="1"/>
      <g stroke="#1c1d1d" strokeLinecap="round" strokeLinejoin="round">
        <path d="M83 242L53 213 43 183 19 163M85 191L121 166 139 126 157 112M87 134L61 112 49 77 26 52M88 92L117 67 127 32" strokeWidth="5"/>
        <path d="M52 210L24 204 7 182M42 180L50 157 41 137M122 163L150 155 172 136M136 133L126 111 129 85M60 109L33 102 12 83M49 77L56 51 50 29M116 68L146 63 163 42" strokeWidth="2.5"/>
        <path d="M24 204L12 215M24 166L22 143 13 130M49 158L66 147M149 155L164 164 178 159M126 111L109 102 103 85M32 102L30 85M56 51L71 40 72 24M145 63L147 45M127 33L120 18M92 53L77 37 70 10" strokeWidth="1"/>
      </g>
      <path d="M82 315L85 269 78 225 85 186M81 156L90 119 85 87M84 192L121 168 137 131M76 231L53 209 45 184" stroke="#92816b" strokeOpacity=".25" strokeWidth="1"/>
      <path d="M87 269l-3 18 2 9M79 219l5 8 -1 13M86 165l-2 12M89 126l-5 12" stroke="#030608" strokeWidth="2"/>
    </svg></div>
    <svg viewBox="0 0 180 360" fill="none" preserveAspectRatio="xMidYMax meet">
      <path d="M66 352l-26 4 29 -1 11 -7M101 351l20 5 21 -2M82 350l-6 10" stroke="#202322" strokeWidth="3"/>
    </svg>
  </div>
}

const GRASS = Array.from({ length: 9 }, (_, i) => ({ x: 6 + i * 12, length: 100 + (i * 47) % 190, bend: 8 + i % 3 * 8 }))

// Each strand is its own small svg, cropped from the shared 160 x 320 frame, in a <span> whose sway is a plain (composited) transform.
function HangingGrass({ side }: { side: 'left' | 'right' }) {
  return <div className={`dragon-hanging-grass dragon-hanging-grass--${side}`}>
    {GRASS.map(({ x, length, bend }, i) => <span key={i} className="dragon-grass-strand"
      style={{ '--grass-delay': `${-i * .63}s`, '--grass-x': `${x - 30}`, '--grass-h': `${length + 56}` } as CSSProperties}><svg viewBox={`${x - 30} -12 64 ${length + 56}`} fill="none">
      <path d={`M${x} -8C${x-12} 45 ${x+bend} ${length*.45} ${x+4} ${length}C${x+10} ${length*.55} ${x-17} 47 ${x-3} -8Z`} fill={i%2 ? '#554d3b' : '#38382e'}/>
      <path d={`M${x-1} 0Q${x-10} ${length*.35} ${x+6} ${length*.73}`} stroke="#b49a6860" strokeWidth=".65"/>
      {[.24,.43,.65].map((u,j) => {const y=length*u, direction=(i+j)%2 ? 1 : -1;return <g key={j}>
        <path d={`M${x+2} ${y}q${direction*26} 5 ${direction*17} 39q${direction*2} -24 ${-direction*17} -39Z`} fill={j%2 ? '#60513b' : '#494532'} stroke="#9d875233" strokeWidth=".6"/>
        <path d={`M${x+2} ${y}q${direction*14} 11 ${direction*17} 34`} stroke="#151c19" strokeWidth=".6"/>
      </g>})}
    </svg></span>)}
  </div>
}

// Everything but the beat-driven beams and dust: a beat re-renders the ruins without rebuilding these.
const RuinsBack = memo(function RuinsBack({ id }: { id: string }) {
  return <>
    <DeadTree side="left" distant/><DeadTree side="right" distant/>
    <svg className="dragon-ruins-architecture" viewBox="0 0 1000 650" preserveAspectRatio="xMidYMax slice" fill="none">
      <defs>
        <linearGradient id={`${id}-stone`} x2=".8" y2="1"><stop stopColor="#4b4942"/><stop offset="1" stopColor="#15171a"/></linearGradient>
        <linearGradient id={`${id}-floor`} x2="0" y2="1"><stop stopColor="#3c3932"/><stop offset="1" stopColor="#0e1115"/></linearGradient>
      </defs>
      <path d="M0 520V180L50 154 77 178 82 102 119 89 144 128 174 113 180 520M1000 520V140L956 168 921 98 890 117 857 74 827 131 816 520" fill="#15181c" stroke="#767064" strokeOpacity=".25"/>
      <path d="M0 529L460 465H560L1000 529V650H0Z" fill={`url(#${id}-floor)`}/>
      {[170,275,725,830].map((x,i)=><g key={x}>
        <path d={`M${x-28} 529V${140+i%2*85}l18 -13 12 20 14 -27 17 11 8 -5V529Z`} fill={`url(#${id}-stone)`} stroke="#777366" strokeOpacity=".45"/>
        <path d={`M${x-37} 520h86v20h-86ZM${x-22} 290h54m-54 77h54m-54 77h54`} stroke="#090c10" strokeWidth="1.4"/>
        <clipPath id={`${id}-pillar-${i}`}><rect x={x-27} y={155+i%2*85} width="65" height={370-i%2*85}/></clipPath>
        <g clipPath={`url(#${id}-pillar-${i})`}><Fracture x={x-9} y={215+i%2*39} flip={i%2===1}/><Fracture x={x+17} y={390-i%2*15}/></g>
        <path d={`M${x-22} 323h16m10 99h18M${x+28} 223v252`} stroke="#b3a589" strokeOpacity=".2"/>
      </g>)}
      <path d="M152 161L498 39 852 159 791 177 704 150 660 144 643 121 611 126 508 91 384 135 362 130 336 153 224 190Z" fill={`url(#${id}-stone)`} stroke="#807969" strokeOpacity=".5"/>
      <path d="M203 214H438L427 230 441 239 411 258H199ZM564 214H809V258H608L590 243 604 234Z" fill="#3b3a34" stroke="#92856c" strokeOpacity=".35"/>
      <clipPath id={`${id}-lintel`}><path d="M152 161L498 39 852 159 791 177 704 150 660 144 643 121 611 126 508 91 384 135 362 130 336 153 224 190Z"/></clipPath>
      <g clipPath={`url(#${id}-lintel)`}><Fracture x={328} y={109}/><Fracture x={699} y={108} flip/><Fracture x={501} y={36}/></g>
      <path d="M0 283Q115 343 266 277M736 278Q894 338 1000 256M94 309l-6 66M902 304l11 92" stroke="#090b0e" strokeWidth="3"/>
      <path d="M88 357l28 2 -9 46 -13 -9 -11 8ZM896 375l29 -4 4 31 -11 -9 -12 17Z" fill="#51443a" stroke="#88735b" strokeOpacity=".4"/>
      {[0,1,2,3,4,5,6,7,8].map(i=><path key={i} d={`M${i*150-100} 650L${440+i*15} 467`} stroke="#797061" strokeOpacity=".22"/>)}
      <path d="M0 555H1000M0 599H1000M145 570l95 12 18 -9 31 29 -8 16 85 32M758 535l-36 27 16 24 -29 18 -19 46" stroke="#090b0e" strokeWidth="3"/>
      {Array.from({length:32},(_,i)=>{const x=(i*137+11)%1000,y=520+(i*29)%120,w=9+i%6*5;return <g key={i}><path d={`M${x} ${y}l${w*.3} -${w*.6} ${w*.6} -3 ${w*.45} ${w*.55} -${w*.2} ${w*.4}Z`} fill={i%2?'#34332f':'#202323'} stroke="#827968" strokeOpacity=".3"/><path d={`M${x+w*.3} ${y-w*.6}l${w*.35} ${w*.35} ${w*.7} ${w*.2}`} stroke="#070a0d"/></g>})}
    </svg>
    <DeadTree side="left"/><DeadTree side="right"/>
  </>
})
// The smoke image is 159 x 142 and pre-blurred, but as a background of a box that grows to 1.5x it was rasterised at that
// scale x the screen's pixel ratio (about 10-20MB of tiles per puff, eight per ruins, two ruins during the intro). A canvas
// holds it as one small texture (FxImage); the puff's own animation is unchanged.
const RuinsFront = memo(function RuinsFront({ soot }: { soot: number }) {
  return <>
    <div className="dragon-black-smoke">{Array.from({length:8},(_,i)=><i key={i} style={{'--smoke-x':`${(i*31+3)%100}%`,'--smoke-delay':`${-i*2.7}s`,'--smoke-speed':`${16+i%3*4}s`} as CSSProperties}><FxImage src={smokeImageUrl} width={160} height={400}/></i>)}</div>
    <div className="dragon-soot">{Array.from({length:soot},(_,i)=><i key={i} style={{left:`${i*47%100}%`,top:`${i*29%100}%`,animationDelay:`-${i*.8}s`} as CSSProperties}/>)}</div>
    <FxCanvas art="ruin-vignette" className="dragon-ruin-vignette"/>
    <HangingGrass side="left"/><HangingGrass side="right"/>
  </>
})

export default function DragonRuins({ beat = 0, beatSeconds = .43 }: { beat?: number; beatSeconds?: number }) {
  const id = useId().replace(/:/g, '')
  const root = useRef<HTMLDivElement>(null)
  // Replay the beat pulses on the same elements; remounting them re-rasterised both beams and a stage-wide glow every beat.
  useLayoutEffect(() => {
    root.current?.querySelectorAll<HTMLElement>('.dragon-ruin-beams b, .dragon-ruin-beat-dust').forEach(pulse => pulse.getAnimations().forEach(animation => { animation.currentTime = 0 }))
  }, [beat])
  return <div ref={root} className="dragon-ruins" aria-hidden="true" style={{ '--ruin-beat': `${beatSeconds}s` } as CSSProperties}>
    <RuinsBack id={id}/>
    {/* Each beam is the soft wedge image in a small canvas (FxImage); a screen-tall background was rasterised at full size. */}
    <div className="dragon-ruin-beams" data-beat={beat % 4}>{[0,1].map(i=><i key={i} style={{ '--beam-angle': `${(i === 0 ? 1 : -1) * (beat % 4 < 2 ? 16 : 32)}deg` } as CSSProperties}><b><FxImage src={beamImageUrl} width={128} height={512}/></b></i>)}</div>
    <FxCanvas art="ruin-dust" className="dragon-ruin-beat-dust"/>
    <RuinsFront soot={perfCount(20)}/>
  </div>
}
