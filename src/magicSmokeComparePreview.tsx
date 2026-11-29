import { useEffect, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import MagicFinaleEffects from './MagicFinaleEffects'
import './index.css'
import './magicShow.css'
import './magicFinale.css'

// Development-only: the magic show's dark smoke, CSS blur (left) beside pre-blurred images (right),
// frozen at the same moment so the two can be compared frame for frame.
// Frames per second over the last second, for trying both kinds on a phone in Low Power Mode.
function FpsMeter() {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    let raf = 0, frames: number[] = []
    const tick = (now: number) => { frames.push(now); frames = frames.filter(t => now - t < 1000); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    const id = setInterval(() => setFps(frames.length), 250)
    return () => { cancelAnimationFrame(raf); clearInterval(id) }
  }, [])
  return <strong style={{ color: '#ffe5a4', font: '600 20px sans-serif' }}>{fps} fps</strong>
}

function Compare() {
  const [run, setRun] = useState(0)
  const [time, setTime] = useState<number | null>(1200)
  const [talk, setTalk] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const animations = root.current?.getAnimations({ subtree: true }) ?? []
      animations.forEach(animation => {
        if (time === null) animation.play()
        else { animation.pause(); animation.currentTime = time }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [time, run])
  const stage = (baked: boolean) => <figure style={{ margin: 0 }}>
    <figcaption style={{ color: '#f4e3c1', font: '13px sans-serif', margin: '0 0 6px' }}>{baked ? '試作: ぼかし済み画像' : '現在: CSS のぼかし'}</figcaption>
    <section className="magic-show" data-danger="true" data-dialogue={talk} style={{ position: 'relative', width: 360, height: 460 }}><div className="magic-show-inner" style={{ padding: 0 }}>
      <div className="magic-theater" style={{ width: 360, height: 460, flex: 'none', background: 'radial-gradient(ellipse at 50% 40%, #4d2248, #110c20 74%)' }}>
        <MagicFinaleEffects key={run} mode="smoke" erupting baked={baked} />
      </div>
    </div></section>
  </figure>
  // ?only=css|baked&copies=N shows one kind, stacked N times, to measure frame cost.
  const params = new URLSearchParams(location.search), only = params.get('only'), copies = Number(params.get('copies') ?? 1)
  if (only) return <div ref={root} style={{ position: 'relative', width: 360, height: 460, margin: '16px auto' }}>
    {Array.from({ length: copies }, (_, i) => <div key={i} style={{ position: 'absolute', inset: 0 }}><div className="magic-theater" style={{ width: 360, height: 460, background: i ? 'none' : undefined }}><MagicFinaleEffects key={run} mode="smoke" erupting baked={only === 'baked'} /></div></div>)}
    <div style={{ position: 'absolute', top: 470, left: 0, display: 'flex', gap: 14, alignItems: 'center', color: '#f4e3c1', font: '14px sans-serif' }}>
      <button id="replay" onClick={() => { setRun(r => r + 1); setTime(null) }}>噴出から再生</button><span>{only === 'baked' ? '試作: ぼかし済み画像' : '現在: CSS のぼかし'}</span><FpsMeter />
    </div>
  </div>
  return <div style={{ minHeight: '100vh', background: '#0b0918', padding: 16, display: 'grid', gap: 12, justifyContent: 'center' }}>
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#f4e3c1', font: '13px sans-serif', flexWrap: 'wrap' }}>
      <button onClick={() => { setRun(r => r + 1); setTime(null) }}>噴出から再生</button>
      <label><input type="checkbox" checked={talk} onChange={e => setTalk(e.target.checked)} /> 会話中</label>
      <label>時刻で停止 <input type="range" min={0} max={6000} step={50} value={time ?? 0} onChange={e => setTime(Number(e.target.value))} /> {time === null ? '再生中' : `${time}ms`}</label>
    </div>
    <div ref={root} style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>{stage(false)}{stage(true)}</div>
  </div>
}

if (import.meta.env.DEV) ReactDOM.createRoot(document.getElementById('root')!).render(<Compare />)
