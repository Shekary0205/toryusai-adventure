import { useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { advanceHeart, heartPoint, letterBox, letterFits, type MemoryGame, type Point } from './utsuroSecondRules'
import type { UtsuroFinaleSound } from './utsuroFinaleSequence'
import './utsuroSecondBattle.css'
import FestivalMemoryGame from './FestivalMemoryGame'
import { MemoryMonitorReady } from './memoryMonitorContext'

type Props = { kind: MemoryGame; onDone: (success: boolean) => void; onSound?: (sound: UtsuroFinaleSound) => void }

// The letter's pink glow is the shadow of its 110x68 card (shadowBlur 25), painted once off to one side.
let letterGlow: HTMLCanvasElement | null = null
const LETTER_PAD = 44
function letterHalo() {
  if (!letterGlow) {
    letterGlow = document.createElement('canvas'); letterGlow.width = 110 + LETTER_PAD * 2; letterGlow.height = 68 + LETTER_PAD * 2
    const c = letterGlow.getContext('2d')!
    c.shadowColor = '#ffa9d0'; c.shadowBlur = 25; c.shadowOffsetX = 2000; c.fillStyle = '#fff2dc'; c.fillRect(LETTER_PAD - 2000, LETTER_PAD, 110, 68)
  }
  return letterGlow
}
export default function UtsuroMemoryGame({ kind, onDone, onSound }: Props) {
  if (kind === 'shooting' || kind === 'fireworks' || kind === 'shrine') return <FestivalMemoryGame kind={kind} onDone={onDone} onSound={onSound} />
  return <LetterRibbonMemoryGame kind={kind} onDone={onDone} onSound={onSound} />
}

function LetterRibbonMemoryGame({ kind, onDone, onSound }: Props & { kind: 'letter' | 'ribbon' }) {
  const canvas = useRef<HTMLCanvasElement>(null), surface = useRef<HTMLDivElement>(null)
  const current = useRef({ onDone, onSound }); current.current = { onDone, onSound }
  const state = useRef({ time: 0, progress: 0, point: kind === 'letter' ? {x:500,y:585} : heartPoint(0), dragging: false, pointer: -1, result: null as boolean | null, resultTime: 0, started: false })
  const [result, setResult] = useState<boolean | null>(null), [seconds, setSeconds] = useState(kind === 'letter' ? 25 : 45), [progress, setProgress] = useState(0)
  const finished = useRef(false)
  const monitorReady = useContext(MemoryMonitorReady)
  useEffect(() => { if (monitorReady) state.current.started = true }, [monitorReady])
  const settle = (success: boolean) => {
    const s = state.current
    if (s.result !== null || !s.started) return
    s.result = success; s.resultTime = s.time; s.dragging = false; setResult(success)
    current.current.onSound?.(success ? kind === 'letter' ? 'utsuro-shatter' : 'utsuro-awaken' : 'utsuro-break')
  }
  useEffect(() => {
    const node = canvas.current!, ctx = node.getContext('2d')!, reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const ribbon = Array.from({length:97}, (_, i) => ({ x:500+i*2, y:511+i*.8, vx:0, vy:0 }))
    // The backdrop never changes during a game: paint its full-canvas gradient once.
    const backdrop = document.createElement('canvas'); backdrop.width = 1000; backdrop.height = 700
    const paper = backdrop.getContext('2d')!, bg = paper.createRadialGradient(500,300,20,500,300,650)
    bg.addColorStop(0,kind==='letter'?'#623348':'#423263'); bg.addColorStop(1,'#0b0718'); paper.fillStyle = bg; paper.fillRect(0,0,1000,700)
    let raf = 0, last = 0, accumulator = 0, previousVisible = false, lastSeconds = -1
    const draw = (now: number) => {
      const visible = !document.hidden, dt = last && visible && previousVisible ? Math.min(50, now-last) : 0
      last=now; previousVisible=visible
      const s = state.current
      if (s.started) s.time += dt
      if (s.started && s.result === null) {
        const left = Math.max(0, Math.ceil(((kind === 'letter' ? 25000 : 45000)-s.time)/1000))
        if(left!==lastSeconds){lastSeconds=left;setSeconds(left)}
        if(!left) settle(false)
      }
      if (visible && s.result !== null && s.time - s.resultTime >= 1800 && !finished.current) {
        finished.current = true; current.current.onDone(s.result); return
      }
      const box=letterBox(s.time), age=(s.time-s.resultTime)/1000, win=s.result===true
      ctx.clearRect(0,0,1000,700)
      ctx.drawImage(backdrop,0,0)
      ctx.save()
      if(s.result!==null && !reduced.matches && age<.5)ctx.translate(Math.sin(age*85)*12*(1-age*2),Math.cos(age*91)*8*(1-age*2))
      for(let i=0;i<24;i++){ctx.fillStyle='#ecc7f333';ctx.beginPath();ctx.arc((i*137+s.time*.008)%1000, (i*83+Math.sin(s.time*.001+i)*20)%700,2+i%3,0,Math.PI*2);ctx.fill()}
      if(kind==='letter'){
        if(!win){
          ctx.save();ctx.translate(box.x,box.y);ctx.fillStyle='#311524';ctx.fillRect(-145,-66,290,213);ctx.fillStyle='#ad586c';ctx.fillRect(-140,-70,280,200)
          ctx.fillStyle='#eab69d';ctx.fillRect(-154,-82,308,36);ctx.strokeStyle='#efbfa5';ctx.lineWidth=4;ctx.strokeRect(-140,-70,280,200)
          ctx.fillStyle='#170d1b';ctx.fillRect(-100,-22,200,44);ctx.strokeStyle='#ffd1a2';ctx.strokeRect(-100,-22,200,44)
          ctx.textAlign='center';ctx.fillStyle='#ffe1cc';ctx.font='bold 23px serif';ctx.fillText('LOVE LETTER',0,76);ctx.font='34px serif';ctx.fillText('♥',0,118);ctx.restore()
          const p=s.point;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(s.dragging ? Math.sin(s.time*.01)*.08: -.06);ctx.drawImage(letterHalo(),-55-LETTER_PAD,-34-LETTER_PAD);ctx.fillStyle='#fff2dc';ctx.fillRect(-55,-34,110,68);ctx.strokeStyle='#cf7899';ctx.lineWidth=3;ctx.strokeRect(-55,-34,110,68);ctx.beginPath();ctx.moveTo(-55,-34);ctx.lineTo(0,8);ctx.lineTo(55,-34);ctx.stroke();ctx.fillStyle='#c94175';ctx.font='24px serif';ctx.textAlign='center';ctx.fillText('♥',0,24);ctx.restore()
        }else{
          ctx.save();ctx.translate(box.x,box.y)
          for(let i=0;i<36;i++){const a=i*2.399,d=(30+age*(300+i%6*85));ctx.save();ctx.translate(Math.cos(a)*d,Math.sin(a)*d+age*age*85);ctx.rotate(a+age*3);ctx.globalAlpha=Math.max(0,1-age/2.3);ctx.fillStyle=i%3?'#eab597':'#fff1d5';ctx.fillRect(-8,-6,18+i%5*3,12);ctx.restore()}
          if(age<1.2){
            for(let i=0;i<20;i++){const a=i*Math.PI/10;ctx.strokeStyle=`rgba(255,206,146,${Math.max(0,1-age/1.2)*.65})`;ctx.lineWidth=3+i%4;ctx.beginPath();ctx.moveTo(Math.cos(a)*age*140,Math.sin(a)*age*140);ctx.lineTo(Math.cos(a)*(220+age*800),Math.sin(a)*(220+age*800));ctx.stroke()}
          }
          ctx.restore()
        }
      }else{
        ctx.setLineDash([5,16]);ctx.strokeStyle='#f5cfed55';ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<=96;i++){const p=heartPoint(i/96);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke();ctx.setLineDash([])
        // Spring forces and velocity damping let the free satin tail lag behind the hand.
        accumulator+=dt
        while(accumulator>=16){accumulator-=16
          for(let i=0;i<ribbon.length;i++){
            const fraction=i/96, bound=s.progress/32, pinned=fraction<=bound, p=heartPoint(Math.min(fraction,bound)), tail=Math.max(0,fraction-bound)
            const target=pinned?p:{x:s.point.x+tail*270+Math.sin(s.time*.005-i*.14)*tail*65,y:s.point.y+tail*130+Math.cos(s.time*.004-i*.2)*tail*45}
            const n=ribbon[i], prev=ribbon[Math.max(0,i-1)]
            if(reduced.matches){n.x=target.x;n.y=target.y;continue}
            n.vx=(n.vx+(target.x-n.x)*.09)*.74;n.vy=(n.vy+(target.y-n.y)*.09)*.74
            if(!pinned&&i>0){n.vx+=(prev.x-n.x)*.035;n.vy+=(prev.y-n.y)*.035}
            n.x+=n.vx;n.y+=n.vy
          }
        }
        ctx.lineCap='round';ctx.lineJoin='round'
        for(const [width,color] of [[24,'#68264d'],[18,'#d9659c'],[6,'#ffd7e9']] as const){ctx.beginPath();ribbon.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
        const next=heartPoint(Math.min(32,s.progress+1)/32)
        if(s.result===null){ctx.strokeStyle='#ffe6a4';ctx.lineWidth=3;ctx.beginPath();ctx.arc(next.x,next.y,25+Math.sin(s.time*.006)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff1c9';ctx.textAlign='center';ctx.font='bold 18px sans-serif';ctx.fillText('次',next.x,next.y+6)}
        ctx.fillStyle='#fff1c9';ctx.beginPath();ctx.arc(s.point.x,s.point.y,13,0,Math.PI*2);ctx.fill()
        if(win){const p=heartPoint(0);ctx.fillStyle='#ffc9e3';ctx.font='70px serif';ctx.textAlign='center';ctx.fillText('୨୧',p.x,p.y+18)}
      }
      if(s.result!==null){
        const center=kind==='letter'?box:{x:500,y:310}
        for(let i=0;i<3;i++){const radius=Math.max(1,(age-i*.14)*380);ctx.strokeStyle=win?'#ffdbb4':'#b987e7';ctx.globalAlpha=Math.max(0,.8-age/2);ctx.lineWidth=7-i*2;ctx.beginPath();ctx.arc(center.x,center.y,radius,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1
        if(age<.8){const g=ctx.createRadialGradient(center.x,center.y,0,center.x,center.y,Math.max(1,age*900));g.addColorStop(0,win?'#fff0cacc':'#9853b899');g.addColorStop(1,'#ff8ea000');ctx.fillStyle=g;ctx.fillRect(0,0,1000,700)}
      }
      ctx.restore();raf=requestAnimationFrame(draw)
    }
    raf=requestAnimationFrame(draw)
    return()=>{cancelAnimationFrame(raf);backdrop.width=backdrop.height=0}
  }, [kind])
  const move = (point: Point) => {
    const s=state.current;if(!s.started||s.result!==null)return
    s.point={x:Math.max(30,Math.min(970,point.x)),y:Math.max(40,Math.min(650,point.y))}
    if(kind==='ribbon'){s.progress=advanceHeart(s.progress,s.point);setProgress(s.progress);if(s.progress===32)settle(true)}
  }
  const point = (e: PointerEvent): Point => {const r=canvas.current!.getBoundingClientRect();return{x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*700/r.height}}
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const s=state.current;if(!s.started||s.result!==null||s.dragging)return
    if(Math.hypot(point(e).x-s.point.x,point(e).y-s.point.y)>(kind==='letter'?100:85))return
    e.preventDefault();surface.current?.focus();s.dragging=true;s.pointer=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {const s=state.current;if(!s.dragging||s.pointer!==e.pointerId)return;s.dragging=false;if(kind==='letter')settle(letterFits(point(e),letterBox(s.time)))}
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const s=state.current, delta:Record<string,Point>={ArrowLeft:{x:-18,y:0},ArrowRight:{x:18,y:0},ArrowUp:{x:0,y:-18},ArrowDown:{x:0,y:18}}
    if(delta[e.key]){e.preventDefault();move({x:s.point.x+delta[e.key].x,y:s.point.y+delta[e.key].y})}
    if((e.key==='Enter'||e.key===' ')&&kind==='letter'&&s.started&&s.result===null){e.preventDefault();settle(letterFits(s.point,letterBox(s.time)))}
  }
  return <section className="memory-game" data-game={kind} data-result={result===null?'playing':result?'success':'failure'}>
    <header><p>{kind==='letter'?'封筒を光る投函口までドラッグして、指を離そう。':'リボンの先をつかみ、光る輪を順になぞってハートを結ぼう。'}</p></header>
    <div ref={surface} className="memory-playfield" tabIndex={0} role="group" aria-label={kind==='letter'?'封筒。矢印キーで移動し、Enterで投函。':'リボン。矢印キーで先端を動かし、光るガイドを順になぞります。'} onKeyDown={key} onPointerDown={down} onPointerMove={e=>{if(state.current.dragging&&state.current.pointer===e.pointerId)move(point(e))}} onPointerUp={up} onPointerCancel={()=>{state.current.dragging=false}}>
      <canvas ref={canvas} width={1000} height={700} aria-hidden="true" />
    </div>
    <footer aria-live="polite">{result===null?<><b>残り {seconds} 秒</b><span>{kind==='ribbon'?`結び目 ${Math.round(progress/32*100)}%`:'矢印キーで移動・Enterで投函もできます'}</span></>:<><b>{result?kind==='letter'?'投函成功！ 想いが炸裂！':'ハート完成！ 想いが結ばれた！':'記憶の反撃……味方にダメージ！'}</b></>}</footer>
  </section>
}
