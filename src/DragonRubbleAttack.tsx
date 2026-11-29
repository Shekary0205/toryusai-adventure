import { useEffect, useRef, type RefObject } from 'react'
import { DRAGON_RUBBLE_MS } from './dragonBattleRules'
import { perfDpr } from './perf'
import './dragonRubble.css'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
// CSS `ease` and the vertical part of dragon-rubble-impact (dragonRubble.css), which shakes the panel holding the question.
const bezier = (p1: number, p2: number, t: number) => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t
function ease(x: number) {
  let t = x
  for (let i = 0; i < 8; i++) {
    const error = bezier(.25, .25, t) - x
    if (Math.abs(error) < 1e-5) break
    t = clamp(t - error / (3 * (1 - t) * (1 - t) * .25 + 3 * t * t * .75))
  }
  return bezier(.1, 1, t)
}
const SHAKE_Y = [[0, 0], [.2, 7], [.45, -3], [.7, 2], [1, 0]] as const
function shakeY(time: CSSNumberish | null | undefined) {
  if (typeof time !== 'number') return 0
  const progress = clamp((time - 1800) / 600)
  let k = 0
  while (k < SHAKE_Y.length - 2 && progress > SHAKE_Y[k + 1][0]) k++
  const [o0, y0] = SHAKE_Y[k], [o1, y1] = SHAKE_Y[k + 1]
  return y0 + (y1 - y0) * ease(clamp((progress - o0) / (o1 - o0)))
}

export function DragonRubblePile() {
  return <svg className="dragon-rubble-pile" data-dragon-rubble-pile viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#121513" strokeWidth="2" strokeLinejoin="round">
      <path d="M69 60L75 26 96 17 117 29 134 60Z" fill="#56564d"/>
      <path d="M75 26L101 34 117 29M101 34L106 60" fill="none" stroke="#aaa18a" strokeWidth="1"/>
      <path d="M112 60L120 43 143 35 163 49 168 60Z" fill="#3c413d"/>
      <path d="M344 0L349 23 377 35 398 22 410 0Z" fill="#55554b"/>
      <path d="M350 2L368 17 377 35M368 17L396 20" fill="none" stroke="#a79d88" strokeWidth="1"/>
      <path d="M400 0L405 14 426 20 437 0Z" fill="#363c38"/>
    </g>
    <path d="M67 54l-8 6h13M173 55l8 5h-10M333 3l-5 8 12 1M440 7l9 -5 -3 13" fill="#8f8b79"/>
  </svg>
}

export default function DragonRubbleAttack({ screenRef, questionRef }: { screenRef: RefObject<HTMLDivElement|null>; questionRef: RefObject<HTMLDivElement|null> }) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current, screen=screenRef.current, question=questionRef.current
    if(!canvas||!screen||!question)return
    const ctx=canvas.getContext('2d');if(!ctx)return
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const start=performance.now();let raf=0
    // Layout is read on start, resize and scroll; the panel's impact shake is added from its keyframes.
    const impact=question.closest<HTMLElement>('.battle-question-panel')?.getAnimations().find(animation=>(animation as CSSAnimation).animationName==='dragon-rubble-impact')
    const r={width:0,height:0};let rest=0
    const measure=()=>{
      const box=screen.getBoundingClientRect(), q=question.getBoundingClientRect(), dpr=perfDpr(1.5)
      if(canvas.width!==Math.round(box.width*dpr)||canvas.height!==Math.round(box.height*dpr)){canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
      r.width=box.width;r.height=box.height;rest=q.top-box.top+q.height*.6-shakeY(impact?.currentTime)
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(screen);observer.observe(question)
    const stage=screen.querySelector('.battle-stage');if(stage)observer.observe(stage)
    // Capture: scroll doesn't bubble, and the question can sit in a scrolling .battle-commands (landscape phones).
    screen.addEventListener('scroll',measure,{passive:true,capture:true})
    // The dust puff drawn once at a ladder of sizes; globalAlpha scales its (unpremultiplied) gradient alpha exactly.
    const dust=[16,32,64,128,256].map(size=>{const sprite=document.createElement('canvas');sprite.width=sprite.height=size;const g=sprite.getContext('2d')!,c=size/2,gradient=g.createRadialGradient(c,c,0,c,c,c);gradient.addColorStop(0,'rgb(159,148,121)');gradient.addColorStop(1,'rgba(80,80,70,0)');g.fillStyle=gradient;g.fillRect(0,0,size,size);return sprite})
    const draw=(now:number)=>{
      const t=now-start
      ctx.clearRect(0,0,r.width,r.height)
      const target=rest+shakeY(impact?.currentTime)
      for(let i=0;i<(reduced?12:45);i++){
        const delay=550+i%9*70, age=(t-delay)/1000
        if(age<0)continue
        const progress=Math.min(1,age/((DRAGON_RUBBLE_MS.impact-delay)/1000)), after=Math.max(0,(t-DRAGON_RUBBLE_MS.impact)/1000)
        const x=r.width*((i*37%97)/100)+Math.sin(i*17)*after*50
        const y=reduced?target: -60+(target+60)*progress*progress+after*after*80
        const size=8+i%7*4, alpha=Math.max(0,1-after/1.5)
        ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(reduced?i:age*(i%2?2:-2))
        ctx.beginPath();ctx.moveTo(-size,-size*.3);ctx.lineTo(-size*.4,-size*.7);ctx.lineTo(size*.8,-size*.5);ctx.lineTo(size,size*.5);ctx.lineTo(-size*.2,size*.7);ctx.closePath()
        ctx.fillStyle=['#4c5049','#68675a','#343b37'][i%3];ctx.fill();ctx.strokeStyle='#101514';ctx.lineWidth=2;ctx.stroke()
        ctx.beginPath();ctx.moveTo(-size,-size*.3);ctx.lineTo(size*.2,0);ctx.lineTo(size*.8,-size*.5);ctx.strokeStyle='#b7ac8c88';ctx.lineWidth=1;ctx.stroke();ctx.restore()
      }
      if(t>1100){const a=(t-1100)/1000;for(let i=0;i<9;i++){const x=r.width*i/8,y=target-30-a*22,radius=45+a*35,alpha=Math.min(.18,a*.2)*Math.max(0,1-(a-1)/1.8);if(alpha<=0)continue;ctx.globalAlpha=alpha;ctx.drawImage(dust.find(s=>s.width>=radius*2*perfDpr(1.5))??dust[dust.length-1],x-radius,y-radius,radius*2,radius*2)}ctx.globalAlpha=1}
      if(t<DRAGON_RUBBLE_MS.finish)raf=requestAnimationFrame(draw)
    };raf=requestAnimationFrame(draw)
    // Unmounted (already detached): release the backing store now rather than at GC.
    return()=>{cancelAnimationFrame(raf);observer.disconnect();screen.removeEventListener('scroll',measure,{capture:true});if(!canvas.isConnected)canvas.width=canvas.height=0}
  },[screenRef,questionRef])
  return <div className="dragon-rubble-attack" data-dragon-rubble-effect aria-hidden="true"><div className="dragon-building-sweep"/><canvas ref={ref}/></div>
}
