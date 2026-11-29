import type { CSSProperties } from 'react'
import utsuro from './assets/utsuro-standing.png'
import ryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import ellie from './assets/ellie-hd.png'
import './utsuroBattle.css'
import UtsuroVoidBackground from './UtsuroVoidBackground'
import type { UtsuroAction } from './utsuroBattleMotion'

export function UtsuroBattleIntro() {
  return <div className="utsuro-intro" role="status" aria-label="ラストバトル。忘却の影、ウツロとの決戦開始">
    <div className="utsuro-intro-void" />
    <div className="utsuro-intro-slash" /><div className="utsuro-intro-slash utsuro-intro-slash--reverse" />
    <div className="utsuro-intro-seal" aria-hidden="true"><i /><i /><i /></div>
    <div className="utsuro-intro-rays" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--angle': `${i * 15}deg`, '--delay': `${1.1 + i % 4 * .06}s` } as CSSProperties} />)}</div>
    <div className="utsuro-intro-frame" />
    <div className="utsuro-intro-enemy"><img src={utsuro} alt="" /></div>
    <div className="utsuro-intro-name"><span>忘却の影</span><strong>ウツロ</strong><small>UTSURO</small></div>
    <div className="utsuro-intro-title"><span>FINAL CHAPTER</span><strong>LAST BATTLE</strong><p>記憶を、つなげ。</p></div>
    <div className="utsuro-intro-party" aria-hidden="true">{[ryu, suketto, ellie].map((src, i) => <div key={src} style={{ '--i': i } as CSSProperties}><img src={src} alt="" /></div>)}</div>
    <div className="utsuro-intro-horizon" />
  </div>
}

export default function UtsuroBattlePresentation({ hp, maxHp, paused, hit, action, secondForm = false }: {
  secondForm?: boolean; hp: number; maxHp: number; paused: boolean; hit?: { id: number; kind: 'enemy' | 'ally' }; action?: UtsuroAction
}) {
  return <>
    <div className="utsuro-scenery" data-paused={paused} aria-hidden="true">
      {!secondForm && <UtsuroVoidBackground paused={paused} hpRatio={hp / maxHp} action={action ?? (hit ? { id: hit.id, kind: hit.kind === 'enemy' ? 'hurt' : 'attack' } : undefined)} />}
      <div className="utsuro-stage-edge"><span>{secondForm ? 'WORLD // CORRUPTED' : 'MEMORIES REMAIN'}</span><i /><span>{secondForm ? '崩壊領域' : '亜空間'}</span></div>
    </div>
    {hp <= maxHp * .5 && <div className="utsuro-battle-whisper" aria-live="polite">{hp <= 0 ? secondForm ? '忘却の核が、ほどけていく。' : '忘却の影が、崩れる。' : hp <= maxHp * .25 ? 'あと少し。みんなの想いを、この一撃に。' : '忘却が揺らぐ。つながった記憶は、消えない。'}</div>}
    {hit && <div key={`${hit.kind}-${hit.id}`} className="utsuro-strike" data-kind={hit.kind} aria-hidden="true"><i /><i /><i /><div /></div>}
  </>
}
