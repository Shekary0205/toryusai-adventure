import { useEffect, useRef, type CSSProperties } from 'react'
import headquartersImg from './assets/shisai-headquarters-member.png'
import internalImg from './assets/shisai-internal-member.png'
import { smokeImage, smokeUrl } from './magicSmokeArt'

// Each pre-blurred image is painted once into its own canvas. A canvas is one fixed-size texture, so Chrome on Android
// neither rasterizes it at the animation's largest scale (3.2x the screen) nor counts it against its 256MB tile budget;
// as tiled ::before backgrounds the eruption needed several times that budget and parts of it went undrawn.
function SmokeArt({ name }: { name: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let image: HTMLImageElement | null = null, live = true
    const paint = () => {
      if (!image?.naturalWidth) return
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight
      canvas.getContext('2d')?.drawImage(image, 0, 0)
    }
    // Chrome repaints after a lost context; Safari has no such event, so the art is also repainted when the page returns.
    const visible = () => { if (!document.hidden) paint() }
    void smokeImage(smokeUrl(name)).then(loaded => { if (live) { image = loaded; paint() } })
    canvas.addEventListener('contextrestored', paint); document.addEventListener('visibilitychange', visible)
    return () => {
      live = false; canvas.removeEventListener('contextrestored', paint); document.removeEventListener('visibilitychange', visible)
      if (!canvas.isConnected) canvas.width = canvas.height = 0
    }
  }, [name])
  return <canvas ref={ref} className="magic-smoke-art" width={1} height={1} />
}
const TENDRILS = [
  { d: 'M-40 460C160 450 40 250 200 320S300 160 220 160', width: 45, delay: '0s' },
  { d: 'M650 500C370 380 590 220 390 290S460 70 340 100', width: 32, delay: '-2s' },
  { d: 'M40 520C70 360 370 480 300 270S140 240 300 140', width: 20, delay: '-4s' },
]
// [extra width, color], outermost first: a purple halo fading into the dark core.
const TENDRIL_LAYERS = [[44, '#8260840d'], [34, '#82608412'], [25, '#5a3f6018'], [17, '#0a071124'], [10, '#0a071133'], [4, '#0a071147'], [-4, '#0a071166']] as const

const memories = [
  { name: '紫祭の本部メンバー', img: headquartersImg },
  { name: '内部部門の実行委員', img: internalImg },
]

export default function MagicFinaleEffects({ mode, strength = 0, retreat = false, erupting = false, baked = false }: {
  mode: 'memories' | 'success' | 'smoke' | 'ward'; strength?: number; retreat?: boolean; erupting?: boolean; baked?: boolean
}) {
  const drift = useRef<HTMLDivElement>(null), strands = useRef<SVGGElement>(null)
  // The strands repaint every frame, so under the retreat's growing scale Chrome re-rasterized them at up to 1.65x the screen
  // on every frame. They keep their stage-sized layer instead and copy the clouds' spread (magicFinale.css) into their own paint.
  useEffect(() => {
    if (mode !== 'smoke' || !retreat) return
    let raf = 0
    const follow = () => {
      if (!drift.current || !strands.current) return
      strands.current.style.transform = getComputedStyle(drift.current).transform
      if (drift.current.getAnimations().some(animation => animation.playState !== 'finished')) raf = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(raf)
  }, [mode, retreat])
  // Reduced motion hides the bursts and the ring (magicFinale.css), so their art is not painted at all.
  const eruptionArt = mode === 'smoke' && erupting && baked && !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (mode === 'smoke') return <div className="magic-dark-smoke" data-retreat={retreat} data-held={strength >= 2} data-erupting={erupting} data-baked={baked || undefined} aria-hidden="true">
    {erupting && <div className="magic-smoke-eruption">
      <div className="magic-smoke-shockwave">{eruptionArt && <SmokeArt name="shockwave" />}</div><div className="magic-smoke-blackout" />
      {Array.from({ length: 24 }, (_, i) => {
        const angle = i * 137.5 * Math.PI / 180
        return <i key={i} className="magic-smoke-burst" style={{
          '--burst-x': `${Math.cos(angle) * (190 + i % 4 * 80)}px`,
          '--burst-y': `${Math.sin(angle) * (130 + i % 5 * 65)}px`,
          '--burst-size': `${115 + i % 4 * 35}px`,
          '--burst-delay': `${180 + i * 42}ms`,
          '--burst-turn': `${i % 2 ? 65 : -65}deg`,
        } as CSSProperties}>{eruptionArt && <SmokeArt name={`burst-${115 + i % 4 * 35}`} />}</i>
      })}
    </div>}
    <div className="magic-smoke-drift" ref={drift}>
      <div className="magic-smoke-bank magic-smoke-bank-left">{baked && <SmokeArt name="bank" />}</div><div className="magic-smoke-bank magic-smoke-bank-right">{baked && <SmokeArt name="bank" />}</div>
      {Array.from({ length: 14 }, (_, i) => <i key={i} className="magic-smoke-cloud" style={{ '--smoke-x': `${(i * 31) % 100}%`, '--smoke-y': `${45 + i % 4 * 13}%`, '--smoke-size': `${120 + i % 4 * 45}px`, '--smoke-delay': `${i * -370}ms`, '--smoke-drift': `${(i % 2 ? 1 : -1) * (45 + i % 3 * 25)}px` } as CSSProperties}>{baked && <SmokeArt name={`cloud-${120 + i % 4 * 45}`} />}</i>)}
    </div>
    {/* Each strand is a stack of widening faint strokes that fades out like a blur, so no filter runs per frame. */}
    <svg viewBox="0 0 600 500" preserveAspectRatio="none"><g ref={strands}>{TENDRILS.map(({ d, width, delay }) => TENDRIL_LAYERS.map(([grow, stroke]) =>
      <path key={`${d}-${grow}`} d={d} stroke={stroke} strokeWidth={width + grow} style={{ animationDelay: delay }} />))}</g></svg>
  </div>
  if (mode === 'success') return <div className="magic-memory-success" aria-hidden="true">
    <div className="magic-memory-rays" />
    <svg className="magic-memory-festival" viewBox="0 0 600 230" fill="none">
      <path d="M20 25Q300 100 580 25" stroke="#ffe5a4" strokeWidth="2" />
      {[70, 160, 250, 350, 440, 530].map((x, i) => <g key={x} transform={`translate(${x} ${30 + Math.sin(i / 5 * Math.PI) * 30})`}>
        <path d="M0 0V14" stroke="#ffe5a4" /><rect x="-9" y="14" width="18" height="25" rx="6" fill="#ffc875" /><path d="M-6 19H6M-6 33H6" stroke="#fff2c6" />
      </g>)}
      {[40, 240, 440].map(x => <g key={x} transform={`translate(${x} 120)`}>
        <path d="M0 28L15 0H105L120 28Z" fill="#c99165" stroke="#ffe5a4" /><path d="M10 28V100H110V28M10 70H110M35 0L30 28M60 0V28M85 0L90 28" stroke="#ffe5a4" strokeWidth="3" /><path d="M12 73H108V98H12Z" fill="#efc88a" fillOpacity=".3" />
      </g>)}
    </svg>
    <div className="magic-memory-guests">{memories.map(person => <img key={person.name} src={person.img} alt="" />)}</div>
    {Array.from({ length: 12 }, (_, i) => <i className="magic-memory-glimmer" key={i} style={{ '--glimmer-x': `${8 + i * 37 % 86}%`, '--glimmer-y': `${12 + i * 23 % 68}%`, '--glimmer-delay': `${i * -190}ms` } as CSSProperties}>✦</i>)}
    <div className="magic-memory-success-copy"><strong>あの日のお祭りが、蘇る。</strong><span>舞台いっぱいの光に、客席から大きな拍手！</span></div>
  </div>
  if (mode === 'ward') return <div className="magic-cooperation" data-complete={strength >= 6} aria-hidden="true">
    <div className="magic-ward-halo" /><div className="magic-ward-dome" />
    <svg viewBox="0 0 600 500" preserveAspectRatio="none">{[['ryu', 'M40 480 Q90 240 300 200'], ['suketto', 'M170 500 Q340 300 300 200'], ['ellie', 'M570 480 Q550 200 300 200']].map(([who, d]) => <g key={who} className={`magic-team-${who}`}>
      <path className="magic-team-beam magic-team-beam-glow" d={d} /><path className="magic-team-beam" d={d} /></g>)}<ellipse cx="300" cy="240" rx="215" ry="195"/></svg>
    <div className="magic-ward-motes">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--ward-angle': `${i * 30}deg`, '--ward-delay': `${i * -130}ms` } as CSSProperties}>✦</i>)}</div>
    {strength >= 6 && <strong className="magic-ward-complete">みんなの光が、ひとつに。</strong>}
  </div>
  return <div className="magic-memory-overture" aria-hidden="true">
    <div className="magic-memory-ring" /><div className="magic-memory-ring magic-memory-ring-outer" />
    <div className="magic-memory-rays" />
    <div className="magic-memory-book"><div className="magic-memory-page" /><div className="magic-memory-cover"><small>2002</small><strong>大学祭</strong><span>あの日の思い出</span><i>✦</i></div></div>
    <div className="magic-memory-pictures">{memories.map((person, i) => <div key={person.name} style={{ '--memory-i': i, '--memory-x': `${(i * 2 - 1) * 115}px`, '--memory-rotation': `${(i * 2 - 1) * 18}deg` } as CSSProperties}><img src={person.img} alt="" /><small>祭りの記憶</small></div>)}</div>
    <div className="magic-memory-title"><small>GRAND FINALE · ACT 03</small><strong>過去の思い出を、<br />今、この舞台へ。</strong><span>時を越えて、思い出よ、蘇れ。</span></div>
  </div>
}
