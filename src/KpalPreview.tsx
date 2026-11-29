// Local review entry only: kpal-activities-preview.html is not a production build entry.
import { useState } from 'react'
import App from './App'
import KpalEvent, { type KpalEventResult } from './KpalEvent'
import { GACHA_REWARDS, applyGachaReward, KPAL_RIDDLES, type GachaAlly } from './kpalGachaRules'
import ryu from './assets/ryuryu-hd.png'
import suketto from './assets/suketto-hd.png'
import './index.css'

const party: (GachaAlly & { img: string })[] = [
  { name: 'りゅうりゅうくん', hp: 30, maxHp: 40, img: ryu },
  { name: 'すけっと', hp: 25, maxHp: 36, img: suketto },
]

export default function KpalPreview() {
  const [id, setId] = useState('strawberry')
  const [mode, setMode] = useState('battle')
  const [returning, setReturning] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<KpalEventResult | null>(null)
  const [end, setEnd] = useState<string | null>(null)
  const [allies, setAllies] = useState(party)
  const [enemy, setEnemy] = useState({hp:160,maxHp:250})
  const reward = GACHA_REWARDS.find(reward => reward.id === id) ?? GACHA_REWARDS[0]
  const reset = () => { setRun(value => value + 1); setResult(null); setEnd(null); setAllies(party); setEnemy({hp:160,maxHp:250}); setReturning(false) }
  return <div style={{height:'100dvh',display:'flex',flexDirection:'column'}}>
    <div style={{ minHeight: 44, flexShrink: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, background: '#fff', color: '#111', padding: 6, fontSize: 12 }}>
      <select aria-label="確認モード" value={mode} onChange={event => { setMode(event.target.value); reset() }}><option value="battle">実際の戦闘</option><option value="event">専用演出</option></select>
      <select aria-label="抽選する効果" value={id} onChange={event => { setId(event.target.value); if (mode === 'event') reset() }}>{GACHA_REWARDS.map(reward => <option key={reward.id} value={reward.id}>{reward.label}</option>)}</select>
      <button onClick={reset}>再生</button>
      <button onClick={() => { reset(); setMode('event'); setId('bus'); setReturning(true); setAllies([{ ...party[0], hp: 0, abducted: true, busHp: 30 }, party[1]]) }}>帰還を確認</button>
    </div>
    <div style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
      {mode === 'battle'
        ? <App key={run} kpalPreview={{ reward, onFinish: won => setEnd(won ? '勝利！' : '敗北…') }} />
        : <KpalEvent key={run} reward={reward} allies={allies} enemy={enemy} target={0} busMode={returning ? 'return' : 'depart'} riddle={reward.id === 'riddle' ? KPAL_RIDDLES[0] : null} result={result}
          onResolve={riddleCorrect => {
            const resolved = applyGachaReward(reward, { allies, enemy, active: 0, gauge: 0, stunned: false }, { target: 0, riddleCorrect })
            setAllies(resolved.allies)
            setEnemy({...enemy,hp:resolved.enemyHp})
            setResult({ ...resolved, text: resolved.returned.length ? '伊香保を満喫した仲間が、離脱前のHPで戦線復帰！' : reward.description })
          }} onDone={reset} onSound={() => {}} />}
      {end && <div role="status" style={{ position: 'absolute', inset: 0, zIndex: 100, background: '#222', color: '#fff', display: 'grid', placeItems: 'center' }}>{end}</div>}
    </div>
  </div>
}

