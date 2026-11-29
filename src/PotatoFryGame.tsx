import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import sukettoImg from './assets/suketto-hd.png'
import fryerShadow from './assets/potato-shadows/fryer.webp'
import basketShadow from './assets/potato-shadows/basket.webp'
import bagShadow from './assets/potato-shadows/bag.webp'
import bagFloorShadow from './assets/potato-shadows/bag-floor.webp'
import bagFriesShadow from './assets/potato-shadows/bag-fries.webp'
import { perfCount } from './perf'
import { FRY_DURATIONS, FRY_GRADES, FRY_ROUNDS, FRY_PERFECT_BONUS, createFryZones, fryTotal, judgeFry, type FryGrade } from './potatoFryRules'
import './potatoFry.css'

type FryPhase = 'cutin' | 'invite' | 'dropping' | 'frying' | 'graded' | 'serving'
export type FrySound = 'fry-drop' | 'fry-tick' | 'fry-perfect' | 'fry-good' | 'fry-soft' | 'fry-serve' | 'season-pour' | 'season-shake'
interface Props {
  onComplete: (damage: number) => void
  onSound: (sound: FrySound) => void
}

function Paw({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><ellipse cx="11" cy="13" rx="4" ry="5" transform="rotate(-25 11 13)"/><ellipse cx="20" cy="9" rx="4" ry="5"/><ellipse cx="29" cy="13" rx="4" ry="5" transform="rotate(25 29 13)"/><path d="M11 26c0-6 5-10 9-10s9 4 9 10c0 8-6 4-9 4s-9 4-9-4Z"/></svg>
}

// Vector artwork stays crisp on phones; the actual fries change colour with the cooking clock.
// The drop shadow is pre-rendered (tools/make_potato_shadows.py) instead of a CSS filter redrawn with every bubble.
function Fryer({ lifted, potatoRef }: { lifted: boolean; potatoRef: (element: SVGLinearGradientElement | null) => void }) {
  const [bubbles] = useState(() => perfCount(24))
  return <svg className="fry-illustration" viewBox="0 0 620 385" aria-hidden="true">
    <defs>
      <linearGradient id="fry-steel" x2="0.3" y2="1"><stop stopColor="#bed3c6"/><stop offset=".25" stopColor="#e5eee4"/><stop offset="1" stopColor="#699285"/></linearGradient>
      <linearGradient id="fry-front" x2="0" y2="1"><stop stopColor="#527c69"/><stop offset="1" stopColor="#254c3d"/></linearGradient>
      <radialGradient id="fry-oil"><stop stopColor="#ffcc54"/><stop offset=".8" stopColor="#dd8c22"/><stop offset="1" stopColor="#875317"/></radialGradient>
      <linearGradient ref={potatoRef} id="fry-potato" x2="1" y2=".3"><stop className="fry-potato-light"/><stop offset=".7" className="fry-potato-color"/><stop offset="1" stopColor="#b87121"/></linearGradient>
      <pattern id="fry-mesh" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H16V12" fill="none" stroke="#f8e5b1" strokeWidth="1.4" opacity=".6"/></pattern>
    </defs>
    <image href={fryerShadow} x="-60" y="20" width="740" height="470" preserveAspectRatio="none"/>
    {/* The basket's shadow rides with the basket (same class), behind the body: only the part outside the fryer shows. */}
    <g className={`fry-basket ${lifted ? 'fry-basket--lifted' : ''}`}><image href={basketShadow} x="60" y="-30" width="610" height="420" preserveAspectRatio="none"/></g>
    <ellipse cx="300" cy="350" rx="220" ry="19" fill="#071e16" opacity=".3"/>
    <path d="M91 181L120 312Q300 366 480 312L509 181Z" fill="url(#fry-front)" stroke="#b0cab2" strokeWidth="3"/>
    <path d="M120 312V330L153 336L155 322M445 322L447 336L480 330V312" fill="#17392c"/>
    <ellipse cx="300" cy="181" rx="209" ry="79" fill="url(#fry-steel)" stroke="#ebecce" strokeWidth="4"/>
    <ellipse cx="300" cy="182" rx="187" ry="60" fill="#4e3e23"/>
    <ellipse cx="300" cy="188" rx="179" ry="51" fill="url(#fry-oil)"/>
    <g className="fry-oil-ripples" fill="none" stroke="#ffe7a0" strokeWidth="2"><ellipse cx="300" cy="188" rx="156" ry="41"/><ellipse cx="300" cy="188" rx="127" ry="31"/></g>
    <g className={`fry-basket ${lifted ? 'fry-basket--lifted' : ''}`}>
      <path d="M413 157L505 88L542 98L458 173" fill="none" stroke="#c3d4c7" strokeWidth="10" strokeLinejoin="round"/>
      <path d="M500 91L546 63Q558 59 565 69Q570 78 560 84L524 111Z" fill="#284e3d" stroke="#a5bc8d" strokeWidth="3"/>
      <path d="M160 166L185 223Q300 259 415 223L440 166" fill="#a47b2e" fillOpacity=".32" stroke="#f2dfb0" strokeWidth="4"/>
      <path d="M160 166L185 223Q300 259 415 223L440 166Q300 210 160 166" fill="url(#fry-mesh)"/>
      {Array.from({ length: 19 }, (_, i) => <g key={i} transform={`translate(${188 + i % 7 * 30} ${141 + Math.floor(i / 7) * 21}) rotate(${(i * 23 % 65) - 32} 8 28)`}>
        <rect width="16" height={55 + i % 3 * 7} rx="4" fill="url(#fry-potato)" stroke="#c18636" strokeWidth="1"/>
        <path d="M4 7V40" stroke="#fff2b1" strokeWidth="2" opacity=".6"/>
      </g>)}
      <ellipse cx="300" cy="166" rx="140" ry="43" fill="none" stroke="#eee4bd" strokeWidth="4"/>
      <path d="M172 187Q300 239 430 187" fill="none" stroke="#d5c49a" strokeWidth="2"/>
      {lifted && [210, 265, 325, 383].map((x, i) => <circle key={x} className="fry-oil-drip" cx={x} cy="228" r="3" fill="#ffd36b" style={{ animationDelay: `${i * .16}s` }}/>) }
    </g>
    <g className="fry-bubbles">{Array.from({ length: bubbles }, (_, i) => <circle key={i} cx={146 + i * 43 % 310} cy={166 + i * 17 % 52} r={2 + i % 4} fill="#ffefb3" fillOpacity=".6" stroke="#fff5d1" style={{ animationDelay: `${i * -.13}s`, animationDuration: `${.7 + i % 4 * .2}s` }}/>)}</g>
    <g className="fry-steam" fill="none" stroke="#fff5d9" strokeWidth="5" strokeLinecap="round">{[225, 290, 355].map((x, i) => <path key={x} d={`M${x} 125q-17-18 0-38t0-38`} style={{ animationDelay: `${i * -.7}s` }}/>)}</g>
    <rect x="240" y="280" width="121" height="39" rx="9" fill="#143e30" stroke="#89a787"/>
    <circle cx="262" cy="299" r="5" fill="#b8e98c" className="fry-power-light"/>
    <text x="312" y="305" textAnchor="middle" fill="#e4ecc7" fontSize="14" fontFamily="monospace" letterSpacing="3">180°C</text>
    <path d="M150 260L180 267M150 270L180 277M150 280L180 287M419 267L449 260M419 277L449 270M419 287L449 280" stroke="#8aa68b" strokeWidth="3" strokeLinecap="round"/>
  </svg>
}

function FriesCarton({ index, grade }: { index: number; grade?: FryGrade }) {
  return <div className={`fry-carton ${grade ? 'fry-carton--filled' : ''}`} data-grade={grade}>
    <div className="fry-carton-sticks" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--stick-i': i } as CSSProperties}/>)}</div>
    <div className="fry-carton-paper"><Paw/><span>{String(index + 1).padStart(2, '0')}</span></div>
    <span className="fry-carton-caption">{grade ? grade === 'perfect' ? '★★★' : grade === 'good' ? '★★' : '★' : 'これから'}</span>
  </div>
}

export default function PotatoFryGame({ onComplete, onSound }: Props) {
  const [phase, setPhase] = useState<FryPhase>('cutin')
  const [grades, setGrades] = useState<FryGrade[]>([])
  const [zones] = useState(() => createFryZones())
  const [round, setRound] = useState(0)
  const [heat, setHeat] = useState<'pale' | 'golden' | 'dark'>('pale')
  const [paused, setPaused] = useState(false)
  const meterRef = useRef<HTMLDivElement>(null)
  const potatoRef = useRef<SVGLinearGradientElement | null>(null)
  // The fries' colour lives on their gradient, which remounts with the basket; keep the last tone for the new one.
  const tone = useRef({ hue: '47', light: '79%' })
  const paintPotato = useCallback((element: SVGLinearGradientElement | null) => {
    potatoRef.current = element
    element?.style.setProperty('--potato-hue', tone.current.hue)
    element?.style.setProperty('--potato-light', tone.current.light)
  }, [])
  const [heatTrails] = useState(() => perfCount(10))
  const buttonRef = useRef<HTMLButtonElement>(null)
  const progressRef = useRef(0)
  const gradesRef = useRef<FryGrade[]>([])
  const phaseRef = useRef<FryPhase>('cutin')
  const pausedRef = useRef(false)
  const callbacks = useRef({ onSound, onComplete })
  callbacks.current = { onSound, onComplete }
  const zone = zones[round]
  const lastGrade = grades[grades.length - 1]
  const total = fryTotal(grades)
  const chain = grades.reduce((count, grade) => grade === 'perfect' || grade === 'good' ? count + 1 : 0, 0)

  const changePhase = useCallback((next: FryPhase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  const startBatch = useCallback(() => {
    setRound(Math.min(gradesRef.current.length, FRY_ROUNDS - 1))
    progressRef.current = 0
    meterRef.current?.style.setProperty('--cook', '0')
    tone.current = { hue: '47', light: '79%' }
    paintPotato(potatoRef.current)
    setHeat('pale')
    changePhase('dropping')
    callbacks.current.onSound('fry-drop')
  }, [changePhase, paintPotato])

  const finishRound = useCallback((progress: number) => {
    if (phaseRef.current !== 'frying') return
    const grade = judgeFry(progress, zone)
    changePhase('graded')
    gradesRef.current = [...gradesRef.current, grade]
    setGrades(gradesRef.current)
    callbacks.current.onSound(grade === 'perfect' ? 'fry-perfect' : grade === 'good' ? 'fry-good' : 'fry-soft')
  }, [changePhase, zone])

  useEffect(() => { buttonRef.current?.focus({ preventScroll: true }) }, [phase, paused])
  // The seasoning bag follows this challenge; fetch its shadows during the fryer.
  useEffect(() => { for (const src of [bagShadow, bagFloorShadow, bagFriesShadow]) new Image().src = src }, [])

  useEffect(() => {
    if (phase !== 'cutin') return
    callbacks.current.onSound('fry-serve')
    const timer = window.setTimeout(() => changePhase('invite'), 1750)
    return () => clearTimeout(timer)
  }, [phase, changePhase])

  useEffect(() => {
    if (paused) return
    let timer: ReturnType<typeof setTimeout> | undefined
    if (phase === 'dropping') timer = setTimeout(() => changePhase('frying'), 480)
    if (phase === 'graded') timer = setTimeout(() => {
      if (gradesRef.current.length < FRY_ROUNDS) startBatch()
      else changePhase('serving')
    }, 1150)
    return () => clearTimeout(timer)
  }, [phase, paused, changePhase, startBatch])

  useEffect(() => {
    if (phase !== 'frying') return
    let raf = 0
    let previous = performance.now()
    let elapsed = 0
    let lastSizzle = 0
    const loop = (now: number) => {
      if (!document.hidden && !pausedRef.current) elapsed += Math.min(now - previous, 80)
      previous = now
      const progress = Math.min(100, elapsed / FRY_DURATIONS[round] * 100)
      progressRef.current = progress
      // Only the meter and the fries' gradient read these, so the rest of the scene skips the style pass.
      meterRef.current?.style.setProperty('--cook', String(progress))
      const browning = progress < zone.start ? progress / zone.start * 60
        : progress <= zone.end ? 60 + (progress - zone.start) / (zone.end - zone.start) * 24
          : 84 + (progress - zone.end) / (100 - zone.end) * 16
      tone.current = { hue: String(47 - browning * .23), light: `${79 - browning * .4}%` }
      paintPotato(potatoRef.current)
      setHeat(progress < zone.start ? 'pale' : progress <= zone.end ? 'golden' : 'dark')
      if (!pausedRef.current && !document.hidden && elapsed - lastSizzle > 140) {
        callbacks.current.onSound('fry-tick')
        lastSizzle = elapsed
      }
      if (progress >= 100) finishRound(100)
      else raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, round, zone, finishRound, paintPotato])

  useEffect(() => {
    const hide = () => {
      if (document.hidden && ['frying', 'dropping', 'graded'].includes(phaseRef.current)) {
        pausedRef.current = true
        setPaused(true)
      }
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])

  useEffect(() => {
    if (phase !== 'serving') return
    callbacks.current.onSound('fry-serve')
    const timer = window.setTimeout(() => callbacks.current.onComplete(total.damage), 1700)
    return () => clearTimeout(timer)
  }, [phase, total.damage])

  const action = useCallback(() => {
    if (pausedRef.current) { pausedRef.current = false; setPaused(false); return }
    if (phaseRef.current === 'frying') finishRound(progressRef.current)
    else if (phaseRef.current === 'invite') startBatch()
  }, [finishRound, startBatch])

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.target instanceof Element && event.target.closest('[data-fry-secondary]')) return
      event.preventDefault()
      if (!event.repeat) action()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [action])

  const currentNumber = phase === 'graded' ? grades.length : round + 1
  const buttonText = paused ? 'つづきから再開' : phase === 'invite' ? '3連続！ポテトを揚げる' : phase === 'cutin' ? '助っ人奥義、発動！'
    : phase === 'dropping' ? '投入！' : phase === 'frying' ? '引き上げる！' : phase === 'graded' ? grades.length < FRY_ROUNDS ? '次のポテト、いくよ！' : '揚げたてパワー、全開！' : 'ポテトラッシュ！！'

  return <div className="potato-game" data-phase={phase} data-heat={heat} data-paused={paused} data-grade={lastGrade} role="region" aria-label="戦闘中のポテトラッシュ">
    <div className="fry-field-glow" aria-hidden="true"/>
    <div className="fry-rush-heading"><span>CHALLENGE 1 / 2 · ポテトチャレンジ</span><h2>揚げたて<span>ポテトラッシュ</span></h2></div>
    <div className="fry-rush-status"><span>ROUND <b>{currentNumber}</b> / 3</span><span className="fry-power">POWER <b>{total.damage}</b></span></div>
    <div className="fry-stock" aria-label={`ポテト ${grades.length}回完成、蓄積ダメージ ${total.damage}`}>
      {Array.from({ length: FRY_ROUNDS }, (_, i) => <FriesCarton key={i} index={i} grade={grades[i]}/>)}
    </div>
    <div className="fry-arena" aria-hidden="true">
      <div className="fry-floor-ring"/><div className="fry-floor-ring fry-floor-ring--outer"/>
      <div className="fry-fryer-body" key={`basket-${grades.length}`}><Fryer lifted={phase === 'graded' || phase === 'serving'} potatoRef={paintPotato}/></div>
      {(phase === 'dropping' || phase === 'frying') && <div className="fry-heat-trails">{Array.from({ length: heatTrails }, (_, i) => <i key={i} style={{ '--i': i * 10 / heatTrails } as CSSProperties}/>)}</div>}
      {phase === 'dropping' && <div className="fry-onoma fry-onoma--drop" key={round}>ジュワッ！</div>}
      {phase === 'frying' && <div className="fry-live-call">{heat === 'golden' ? '今だ！' : heat === 'dark' ? '引き上げて！' : 'ジュワジュワ…'}</div>}
      {phase === 'graded' && <div key={`burst-${grades.length}`} className="fry-hit-burst">
        <div className="fry-impact-ring"/><div className="fry-impact-ring fry-impact-ring--echo"/>
        {Array.from({ length: lastGrade === 'perfect' ? 20 : 12 }, (_, i) => <span className="fry-flying-potato" key={i} style={{ '--i': i, '--angle': `${i * 137.5}deg`, '--distance': `${120 + i % 4 * 38}px` } as CSSProperties}><i/></span>)}
        <div className="fry-hit-flare"/>
      </div>}
      {phase === 'serving' && <div className="fry-finisher-orbit">{Array.from({ length: 24 }, (_, i) => <span key={i} style={{ '--i': i, '--angle': `${i * 15}deg` } as CSSProperties}><i/></span>)}</div>}
    </div>
    {phase === 'graded' && <div key={`judge-${grades.length}`} className="fry-judgement" role="status"><span>{lastGrade === 'perfect' ? 'サクッ！！' : FRY_GRADES[lastGrade].label}</span><strong>{FRY_GRADES[lastGrade].english}</strong><b>+{FRY_GRADES[lastGrade].damage}<small> POWER</small></b>{chain > 1 && <em>{chain} CHAIN!</em>}</div>}
    <div className="fry-controls">
      <button ref={buttonRef} type="button" className="fry-action" onClick={action} disabled={!paused && !['invite', 'frying'].includes(phase)}><Paw/><span>{buttonText}</span><b aria-hidden="true">↑</b></button>
      <div className="fry-meter-heading"><span>揚げぐあい</span><b>{paused ? '一時停止中' : '金色で成功 / 白い芯でPERFECT'}</b></div>
      <div ref={meterRef} className="fry-meter" role="img" aria-label="金色の帯で引き上げると成功。白い芯で大成功。成功の帯は毎回移動します。">
        <div className="fry-meter-fill"/><div className="fry-golden-zone" style={{ left: `${zone.start}%`, width: `${zone.end - zone.start}%` }}/><div className="fry-perfect-zone" style={{ left: `${zone.perfectStart}%`, width: `${zone.perfectEnd - zone.perfectStart}%` }}/><div className="fry-meter-track"><div className="fry-meter-needle"><Paw/></div></div>
      </div>
      <div className="fry-meter-labels"><span>まだ早い</span><span style={{ left: `${(zone.start + zone.end) / 2}%` }}>✦ きつね色</span><span>揚げすぎ</span></div>
      <p className="fry-control-help">タップ / Space で引き上げる · 3回のパワーをまとめて放つ！</p>
    </div>
    {phase === 'cutin' && <div className="fry-cutin" aria-label="すけっとの助っ人奥義、ポテトラッシュ！"><div className="fry-cutin-lines"/><div className="fry-cutin-band"><img src={sukettoImg} alt="手を差し伸べるすけっと"/><div><span>揚げたて、いくよ！</span><b>助っ人奥義</b><strong>ポテトラッシュ！</strong></div></div><div className="fry-cutin-fries" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties}/>)}</div></div>}
    {phase === 'serving' && <div className="fry-finisher" role="status"><span>やさしさを、力に！</span><strong>ポテトラッシュ！！</strong><b>{total.damage}<small> DAMAGE</small></b><em>{total.bonus ? `ALL PERFECT! +${FRY_PERFECT_BONUS} BONUS` : 'できたてパワー、発射！'}</em></div>}
  </div>
}
