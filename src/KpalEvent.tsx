import { useEffect, useRef, useState, type CSSProperties } from 'react'
import KpalEventArt from './KpalEventArt'
import KpalActivityScene from './KpalActivityScene'
import type { BusTrip, GachaEnemy, GachaReward, GachaSound, KpalRiddle } from './kpalGachaRules'
import monsterImg from './assets/kaeru-katatsumuri.png'
import ellieImg from './assets/ellie-hd.png'
import './kpalEvent.css'

export type KpalEventResult = { text: string; damage: number; taken: number[]; restored: number[]; enemyRestored: number; returned: number[]; defeated: boolean }
export default function KpalEvent({ reward, allies, enemy, target, busMode = 'depart', riddle, result, onResolve, onDone, onSound }: {
  reward: GachaReward; allies: { name: string; img?: string; hp: number; abducted?: boolean }[]; target: number;
  busMode?: BusTrip['mode']; enemy: GachaEnemy;
  riddle: KpalRiddle | null; result: KpalEventResult | null;
  onResolve: (correct?: boolean) => void; onDone: () => void; onSound: (sound: GachaSound) => void
}) {
  const [ready, setReady] = useState(false)
  const [prompt, setPrompt] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const locked = useRef(false)
  const callbacks = useRef({ onResolve, onSound }); callbacks.current = { onResolve, onSound }
  const root = useRef<HTMLDivElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const isRiddle = reward.id === 'riddle'
  const returning = reward.id === 'bus' && busMode === 'return'
  const dangerous = ['snail', 'mochi', 'mendako', 'crane'].includes(reward.id) || reward.id === 'bus' && busMode === 'depart'
  const healsEnemy = reward.id === 'zazen'
  const title = returning ? '伊香保から、おかえり！' : reward.label
  const resultTitle = !result ? isRiddle ? '答えを選んで謎を解こう' : 'カプセルから、とびだす体験。'
    : result.damage ? `${result.damage} DAMAGE!` : result.defeated ? 'パーティ全員が戦闘不能…'
      : returning ? 'おかえり！ 戦線復帰！' : reward.id === 'camera' ? '次のクイズは反撃なし！'
        : reward.id === 'zazen' ? '心しずかに、HP回復。'
        : dangerous ? reward.id === 'bus' ? '伊香保満喫中・・' : 'ハプニング発生！' : 'カプセルの力、発動！'
  useEffect(() => {
    if (isRiddle) {
      timers.current.push(setTimeout(() => setPrompt(true), 750))
    } else {
      const delay = reward.id === 'crane' ? 3000 : reward.id === 'zazen' ? 1900 : reward.id === 'mendako' ? 1700
        : reward.id === 'camera' ? 1100 : reward.id === 'bus' || reward.id === 'key' ? 1700 : 1250
      if (reward.id === 'crane') timers.current.push(setTimeout(() => callbacks.current.onSound('kpal-crane'), 80))
      timers.current.push(setTimeout(() => {
        const sound: GachaSound = reward.id === 'mendako' ? 'kpal-mendako' : reward.id === 'zazen' ? 'kpal-zazen' : reward.id === 'camera' ? 'kpal-camera' : reward.id === 'bus' ? 'kpal-bus' : reward.id === 'key' ? 'kpal-key' : reward.id === 'mochi' ? 'kpal-mochi' : dangerous ? 'kpal-impact' : 'gacha-jackpot'
        callbacks.current.onSound(sound)
        callbacks.current.onResolve()
      }, delay))
      timers.current.push(setTimeout(() => setReady(true), reward.id === 'crane' ? 4200 : 3600))
    }
    return () => { timers.current.forEach(clearTimeout); timers.current = [] }
  }, [reward.id, isRiddle, dangerous])
  useEffect(() => {
    if (ready) root.current?.querySelector<HTMLButtonElement>('.ke-next')?.focus({ preventScroll: true })
    else if (prompt) root.current?.querySelector<HTMLButtonElement>('.ke-riddle-choice')?.focus({ preventScroll: true })
    else root.current?.focus({ preventScroll: true })
  }, [ready, prompt])
  const answer = (choice: string) => {
    if (!riddle || locked.current) return
    locked.current = true
    setChosen(choice)
    const correct = choice === riddle.answer
    callbacks.current.onSound(correct ? 'gacha-jackpot' : 'kpal-impact')
    callbacks.current.onResolve(correct)
    timers.current.push(setTimeout(() => setReady(true), 1200))
  }
  return <div ref={root} tabIndex={-1} className="kpal-event" data-scene={reward.scene} data-reward={reward.id} data-bus-mode={busMode} data-ready={ready} data-impact={!!result} role="dialog" aria-modal="true" aria-labelledby="ke-title" style={{ '--event-color': reward.color } as CSSProperties}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const buttons = [...(root.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
      if (!buttons.length) { event.preventDefault(); return }
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
      if (event.shiftKey && index <= 0) { event.preventDefault(); buttons[buttons.length - 1].focus() }
      else if (!event.shiftKey && (index < 0 || index === buttons.length - 1)) { event.preventDefault(); buttons[0].focus() }
    }}>
    <div className="ke-grain" aria-hidden="true"/><div className="ke-light" aria-hidden="true"/>
    <div className="ke-topline"><span>KPAL ACTIVITY CAPSULE</span><b>{reward.id === 'zazen' ? '◯ QUIET TIME' : dangerous ? '！ HAPPENING' : isRiddle ? '? MYSTERY' : '✦ LUCKY EVENT'}</b></div>
    <header className="ke-heading"><span>{reward.id === 'mendako' ? '空から、深海のなかまたち…!?' : reward.id === 'zazen' ? 'ひと息ついて、心も体も。' : reward.id === 'crane' ? '狙われているのは、ぬいぐるみ…？' : reward.id === 'snail' ? 'どこから来たの、この生き物…!?' : reward.id === 'bus' ? returning ? '伊香保温泉から、仲間が戻ってきた！' : busMode === 'pass' ? 'お留守番も、大切なお仕事。' : 'まもなく伊香保へ出発いたします。' : reward.id === 'mochi' ? 'みんなで、せーのっ！' : reward.id === 'key' ? 'いつもの部屋が、回復スポットに。' : reward.id === 'camera' ? 'はい、チーズ！' : isRiddle ? 'ひらめきが、勝利への鍵。' : 'とびきりフレッシュな力を！'}</span><h2 id="ke-title">{title}</h2></header>
    <div className="ke-stage" aria-hidden={isRiddle ? undefined : true}>
      <div className="ke-orbit"/><div className="ke-orbit ke-orbit--outer"/>
      <KpalActivityScene scene={reward.scene} characterSrc={allies[target]?.img}/>
      {reward.scene === 'fruit' && <><div className="ke-fruit-rays"/>{Array.from({length:8},(_,i)=><div key={i} className="ke-fruit-satellite" style={{'--i':i,'--angle':`${i*45}deg`} as CSSProperties}><KpalEventArt kind={reward.id}/></div>)}<KpalEventArt kind={reward.id} className="ke-fruit-main"/><div className="ke-fruit-splash"/><span className="ke-onoma">{reward.id === 'orange' ? 'リフレッシュ！' : reward.id === 'grape' ? 'パワー充電！' : 'シュパッ！'}</span></>}
      {reward.scene === 'snail' && <><div className="ke-warning-tape">CAUTION · KAERU KATATSUMURI · CAUTION</div><div className="ke-monster-aura"/><div className="ke-monster"><img src={monsterImg} alt=""/></div><div className="ke-monster-shadow"/><div className="ke-impact-ring"/>{Array.from({length:12},(_,i)=><i key={i} className="ke-slime" style={{'--i':i} as CSSProperties}/>)}<span className="ke-onoma">怪物襲来！</span></>}
      {reward.scene === 'camera' && <><div className="ke-viewfinder"><i/><i/><i/><i/><span>FOCUS · ELLIE</span></div><div className="ke-photo"><img src={ellieImg} alt=""/><span>KPAL MEMORIES</span></div><KpalEventArt kind="camera" className="ke-camera"/><div className="ke-flash"/>{[0,1,2].map(i=><span key={i} className="ke-stun-star" style={{'--i':i} as CSSProperties}>✦</span>)}<span className="ke-onoma">パシャッ！</span></>}
      {reward.scene === 'bus' && <><div className="ke-road"/><div className="ke-bus-sign">KPAL バスツアー <b>{returning ? '伊香保から帰着！' : busMode === 'pass' ? '通過します' : '伊香保へ出発！'}</b></div><div className="ke-passenger">{allies[target]?.img && <img src={allies[target].img} alt=""/>}</div><div className="ke-bus"><KpalEventArt kind="bus"/>{allies[target]?.img && <img className="ke-bus-window" src={allies[target].img} alt=""/>}</div><div className="ke-bus-dust">{[0,1,2,3,4].map(i=><i key={i} style={{'--i':i} as CSSProperties}/>)}</div><span className="ke-onoma">{returning ? 'ただいま〜！' : busMode === 'pass' ? 'また今度！' : 'ま、待って〜！'}</span></>}
      {reward.scene === 'key' && <><div className="ke-door-light"/><div className="ke-door-frame"><div className="ke-door-plaque">KPAL室</div><div className="ke-door"><span className="ke-door-label">KPAL</span><span className="ke-door-handle"/></div><div className="ke-door-party">{allies.filter(a=>!a.abducted && a.hp>0).map(a=><img key={a.name} src={a.img} alt=""/>)}</div></div><KpalEventArt kind="key" className="ke-key"/>{Array.from({length:10},(_,i)=><span key={i} className="ke-heal-mote" style={{'--i':i} as CSSProperties}>✦</span>)}<span className="ke-onoma">おかえり！</span></>}
      {reward.scene === 'mochi' && <><div className="ke-mochi-floor"/><KpalEventArt kind="mochi" className="ke-mochi"/><div className="ke-impact-ring"/>{Array.from({length:9},(_,i)=><i className="ke-mochi-splat" key={i} style={{'--i':i,'--angle':`${i*40}deg`} as CSSProperties}/>)}<span className="ke-onoma">ぺったーん！！</span></>}
      {isRiddle && riddle && <div className="ke-riddle" data-answered={chosen !== null}>
        <span className="ke-riddle-seal" aria-hidden="true">?</span><span className="ke-riddle-eyebrow">なぞなぞチャレンジ</span><h3>{riddle.question}</h3>
        <p className="ke-riddle-stakes">正解 → エリーちゃんに30ダメージ<br/>不正解 → 手番の仲間に12ダメージ</p>
        <div className="ke-riddle-choices">{riddle.choices.map((choice,index)=><button type="button" key={choice} className="ke-riddle-choice" data-correct={chosen !== null && choice === riddle.answer} data-wrong={chosen === choice && choice !== riddle.answer} disabled={!prompt || chosen !== null} onClick={()=>answer(choice)}><small>{String(index+1).padStart(2,'0')}</small>{choice}{chosen !== null && choice === riddle.answer && <b> ✓</b>}</button>)}</div>
        {chosen && <p className="ke-riddle-explanation"><b>{chosen === riddle.answer ? '正解！' : `正解は「${riddle.answer}」`}</b>{riddle.explanation}</p>}
      </div>}
    </div>
    <footer className="ke-footer">
      {healsEnemy && <div className="ke-enemy-recovery" data-healed={!!result?.enemyRestored}><img src={ellieImg} alt=""/><span>エリーちゃん<small>HP {enemy.hp} / {enemy.maxHp}</small></span><b>{result ? result.enemyRestored ? `＋${result.enemyRestored} HP` : 'HP満タン' : '回復の予感…'}</b></div>}
      <div className="ke-party" aria-label="仲間への効果">{allies.map((ally,index)=><div key={ally.name} data-hurt={!!result?.taken[index]} data-healed={!!result?.restored[index]} data-abducted={ally.abducted}><span className="ke-party-portrait"><img src={ally.img} alt=""/>{ally.abducted && <i aria-hidden="true">×</i>}</span><span>{ally.name}</span><b>{ally.abducted ? '伊香保満喫中・・' : result?.returned?.includes(index) ? `復帰！ HP ${ally.hp}` : result?.taken[index] ? `−${result.taken[index]} HP` : result?.restored[index] ? `＋${result.restored[index]} HP` : `HP ${ally.hp}`}</b></div>)}</div>
      <div className="ke-result" role="status" aria-live="polite"><strong>{resultTitle}</strong><p>{result?.text ?? (returning ? '伊香保を満喫した仲間が、離脱前のHPで戻ってくる！' : reward.description)}</p></div>
      <button type="button" className="ke-next" disabled={!ready} onClick={onDone}>{ready ? '次へ進む' : isRiddle && !chosen ? '答えを選ぼう' : '戦闘中'}<span aria-hidden="true">→</span></button>
    </footer>
  </div>
}
