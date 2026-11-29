import { useEffect, useRef, type RefObject } from 'react'
import { DRAGON_TAIL_MS } from './dragonBattleRules'
import { perfDpr } from './perf'
import './dragonTail.css'

type Props = { screenRef: RefObject<HTMLDivElement | null>; enemyRef: RefObject<HTMLDivElement | null>; barRef: RefObject<HTMLDivElement | null> }
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// The dust puff drawn once at a ladder of sizes; globalAlpha scales its (unpremultiplied) gradient alpha exactly.
function dustSprites() {
  return [8, 16, 32, 64, 128].map(size => {
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = size
    const g = sprite.getContext('2d')!, r = size / 2, gradient = g.createRadialGradient(r, r, 0, r, r, r)
    gradient.addColorStop(0, 'rgb(135,140,125)'); gradient.addColorStop(1, 'rgba(90,98,84,0)')
    g.fillStyle = gradient; g.fillRect(0, 0, size, size)
    return sprite
  })
}

// CSS `ease` and dragon-tail-impact (dragonTail.css), which shakes the question panel holding the bar.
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
const SHAKE = [[0, 0, 0], [.2, 0, 5], [.45, -3, -3], [.7, 2, 1], [1, 0, 0]] as const
function shake(progress: number) {
  let k = 0
  while (k < SHAKE.length - 2 && progress > SHAKE[k + 1][0]) k++
  const [o0, x0, y0] = SHAKE[k], [o1, x1, y1] = SHAKE[k + 1], e = ease(clamp((progress - o0) / (o1 - o0)))
  return { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e }
}

export default function DragonTailSlam({ screenRef, enemyRef, barRef }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current, screen = screenRef.current
    if (!el || !screen || !enemyRef.current || !barRef.current) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0
    // Layout is read on start, resize and scroll; the panel's impact shake is added from its keyframes.
    let root = { width: 0, height: 0 }, bar = { x: 0, y: 0, width: 0 }
    const panel = barRef.current.closest<HTMLElement>('.battle-question-panel')
    let impactAnimation: Animation | undefined
    const shakeAt = (time: CSSNumberish | null) => typeof time === 'number' ? shake(clamp(time / 450)) : { x: 0, y: 0 }
    const measure = () => {
      const r = screen.getBoundingClientRect(), b = barRef.current?.getBoundingClientRect()
      if (!b) return
      const dpr = perfDpr(1.5)
      if (el.width !== Math.round(r.width * dpr) || el.height !== Math.round(r.height * dpr)) {
        el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      // A measurement taken mid-shake would bake that offset in; remove it.
      const offset = impactAnimation ? shakeAt(impactAnimation.currentTime) : { x: 0, y: 0 }
      root = { width: r.width, height: r.height }
      bar = { x: b.left - r.left - offset.x, y: b.top - r.top + b.height / 2 - offset.y, width: b.width }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    observer.observe(barRef.current)
    const stage = enemyRef.current.closest('.battle-stage')
    if (stage) observer.observe(stage)
    // Capture: scroll doesn't bubble, and the bar can sit in a scrolling .battle-commands (landscape phones).
    screen.addEventListener('scroll', measure, { passive: true, capture: true })
    const dust = dustSprites()
    const render = (now: number) => {
      const ms = now-start, t = ms/1000
      // The panel starts shaking when the bar breaks (data-dragon-bar-gone, set by App after a timer and a commit, so it can land late under jank):
      // look for that animation on each frame once the attribute is there until found; a late find past 450ms just reads as no shake.
      if (!impactAnimation && panel && !reduced && ms >= DRAGON_TAIL_MS.impact - 50 && screen.dataset.dragonBarGone === 'true') impactAnimation = panel.getAnimations().find(animation => (animation as CSSAnimation).animationName === 'dragon-tail-impact')
      const offset = impactAnimation ? shakeAt(impactAnimation.currentTime) : { x: 0, y: 0 }
      ctx.clearRect(0,0,root.width,root.height)
      const bx=bar.x+offset.x, by=bar.y+offset.y, bw=bar.width
      // Keep the thick base beyond the upper-right edge throughout the swing.
      const rx=root.width+160, ry=-160
      const fall=clamp((ms-650)/(DRAGON_TAIL_MS.impact-650))**3
      const retreat=clamp((ms-1350)/650)
      const strikeX=bx+bw*.52
      const reach=fall*(1-retreat*retreat*(3-2*retreat))
      const tx=(root.width+100)*(1-reach)+strikeX*reach
      const ty=-100*(1-reach)+by*reach
      // Tapered, curved tail; its tip reaches the bar on the shared impact clock.
      if(ms<2000) {
        ctx.globalAlpha=reduced?.45:1
        const points=Array.from({length:49},(_,i)=>{
          const u=i/48, bend=Math.sin(u*Math.PI)
          return {x:rx+(tx-rx)*u+bend*(reduced?25:95)*(1-fall*.65), y:ry+(ty-ry)*u-bend*35, w:(1-u)*Math.min(65,root.width*.12)+3}
        })
        const outline=(inset=0)=>{
          ctx.beginPath()
          for(let side=0;side<2;side++)for(let j=0;j<points.length;j++) {
            const i=side?points.length-1-j:j, p=points[i], before=points[Math.max(0,i-1)], after=points[Math.min(points.length-1,i+1)]
            const angle=Math.atan2(after.y-before.y,after.x-before.x)+Math.PI/2
            const w=Math.max(1,p.w-inset)*(side?-1:1)
            const x=p.x+Math.cos(angle)*w,y=p.y+Math.sin(angle)*w
            if(side===0&&j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
          }
          ctx.closePath()
        }
        outline()
        const g=ctx.createLinearGradient(rx-25,ry,tx+30,ty)
        g.addColorStop(0,'#5e9e99');g.addColorStop(.38,'#afd7ad');g.addColorStop(.65,'#d1edb3');g.addColorStop(1,'#7fb5a2')
        // The tail body is the outer layer, so it keeps its soft shadow.
        ctx.fillStyle=g;ctx.strokeStyle='#253c3e';ctx.lineWidth=2;ctx.shadowColor='#b8efbf55';ctx.shadowBlur=15;ctx.fill();ctx.stroke();ctx.shadowBlur=0
        ctx.save();outline(2);ctx.clip()
        ctx.strokeStyle='#547d735e';ctx.lineWidth=1
        for(let i=2;i<points.length-1;i+=2){const p=points[i];ctx.beginPath();ctx.ellipse(p.x,p.y,p.w*.8,6,i*.1,0,Math.PI);ctx.stroke()}
        ctx.restore()
        ctx.strokeStyle='#e1f4c8';ctx.lineWidth=2;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x-p.w*.4,p.y):ctx.moveTo(p.x-p.w*.4,p.y));ctx.stroke()
        if(!reduced && fall>.15 && fall<1) {
          ctx.globalAlpha=.25;ctx.strokeStyle='#dbefd0';ctx.lineWidth=4
          for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(tx+35+i*18,ty-95);ctx.quadraticCurveTo(tx+60+i*18,ty-40,tx+20+i*18,ty);ctx.stroke()}
        }
        ctx.globalAlpha=1
      }
      if(ms>=DRAGON_TAIL_MS.impact) {
        const age=(ms-DRAGON_TAIL_MS.impact)/1000
        // Every chunk starts on the former bar; gravity gives way to drifting ash.
        for(let i=0;i<90;i++) {
          const u=i/89, direction=(u-.5)*2, seed=Math.sin(i*73.13)
          const life=1-clamp((age-.45)/1.65), distance=reduced?.15:1
          const x=bx+bw*u+direction*age*(30+i%7*8)*distance
          const y=by+((i%2?-1:1)*(25+i%6*15)*age+age*age*18)*distance
          const size=(3+i%5)*life
          ctx.save();ctx.translate(x,y);ctx.rotate(age*seed*4);ctx.globalAlpha=life
          ctx.fillStyle=['#161817','#42463f','#747a6d','#a1a596'][i%4]
          ctx.beginPath();ctx.moveTo(-size,-size*.6);ctx.lineTo(size*.6,-size);ctx.lineTo(size,size*.5);ctx.lineTo(-size*.5,size);ctx.closePath();ctx.fill();ctx.restore()
        }
        for(let i=0;i<22;i++) {
          const x=bx+bw*i/21+Math.sin(i*9+t)*age*12,y=by-age*(reduced?8:25+i%4*10)
          const radius=10+age*23, opacity=clamp(age*5)*(1-clamp((age-.7)/1.4))*.22
          if(opacity<=0)continue
          ctx.globalAlpha=opacity
          ctx.drawImage(dust.find(s=>s.width>=radius*2*perfDpr(1.5))??dust[dust.length-1],x-radius,y-radius,radius*2,radius*2)
        }
        ctx.globalAlpha=1
        if(age<.5&&!reduced){ctx.globalAlpha=(1-age*2)*.6;ctx.strokeStyle='#e0e6c9';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(strikeX,by,20+age*bw*.9,8+age*45,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
      }
      if(ms<DRAGON_TAIL_MS.finish)raf=requestAnimationFrame(render)
    }
    raf=requestAnimationFrame(render)
    // Unmounted (already detached): release the backing store now rather than at GC.
    return()=>{cancelAnimationFrame(raf);observer.disconnect();screen.removeEventListener('scroll',measure,{capture:true});if(!el.isConnected)el.width=el.height=0}
  },[screenRef,enemyRef,barRef])
  return <canvas className="dragon-tail-canvas" ref={canvas} data-dragon-tail-effect aria-hidden="true" />
}
