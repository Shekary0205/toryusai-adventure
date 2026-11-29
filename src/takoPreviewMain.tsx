import { StrictMode, useCallback, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App, { BPM } from './App'
import TakoSprite from './TakoSprite'
import type { TakoAction } from './takoMotion'
import { TAKO_BIND_HP, type TakoPreviewStart } from './pastTakoRules'
import { SUMMON_APPEARANCES } from './gakuyukaiSummons'
import SummonSprite from './SummonSprite'
import './index.css'
import './takoPreview.css'

// 本編と同じコンポーネント・戦闘を使い、保存済みの進行には触れない。
export default function TakoPreview() {
  const [mode, setMode] = useState<'motions' | 'checkpoint' | 'battle' | 'dog' | 'bird' | 'tako' | 'bind' | 'defeat'>('motions')
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<string | null>(null)
  const [actions, setActions] = useState<Partial<Record<'attack' | 'hurt', TakoAction>>>({})
  const [paused, setPaused] = useState(false)
  const [compact, setCompact] = useState(false)
  const start = useRef(performance.now())
  const serial = useRef(0)
  const getBeat = useCallback(() => (performance.now() - start.current) / 1000 * BPM / 60, [])
  const choose = (next: typeof mode) => { setMode(next); setResult(null); setRun(value => value + 1) }
  const play = (kind: 'attack' | 'hurt') => { setPaused(false); setActions(previous => ({ ...previous, [kind]: { kind, id: ++serial.current } })) }
  return <main className={`tako-preview ${mode === 'motions' ? '' : 'tako-preview--battle'}`}>
    <nav className="tako-preview-nav" aria-label="プレビューの種類">
      <strong>学友会のタコ</strong>
      <button aria-pressed={mode === 'motions'} onClick={() => choose('motions')}>モーション一覧</button>
      <button aria-pressed={mode === 'checkpoint'} onClick={() => choose('checkpoint')}>召喚の直前から</button>
      <button aria-pressed={mode === 'battle'} onClick={() => choose('battle')}>戦闘の最初から</button>
      <select aria-label="召喚バトルの確認場面" value={['dog', 'bird', 'tako', 'bind', 'defeat'].includes(mode) ? mode : ''} onChange={event => choose(event.target.value as 'dog' | 'bird' | 'tako' | 'bind' | 'defeat')}>
        <option value="" disabled>場面を選んで確認</option><option value="dog">一の召喚 · 犬</option><option value="bird">二の召喚 · 鳥</option><option value="tako">三の召喚 · 巨大タコ</option><option value="bind">HP半分 · ゲソの妨害直前</option><option value="defeat">撃破直前 · 霧散と瞬き</option>
      </select>
      {mode !== 'motions' && <button aria-pressed={compact} onClick={() => setCompact(value => !value)}>{compact ? '画面幅に合わせる' : 'スマホ幅で見る'}</button>}
    </nav>
    {mode === 'motions' ? <div className="tako-preview-content">
      <header><span>紫祭の仲間 · SUMMON & MOTION PREVIEW</span><h1>犬、鳥、そして巨大なタコ。</h1><p>鬼が呼び出す三体の仲間。最後は、拍を隠す大勝負。</p><small>{BPM} BPM · 色あせた祭りの記憶</small></header>
      <div className="summon-preview-guests">{(['dog', 'bird'] as const).map(kind => <article key={kind}><div className="summon-preview-art"><SummonSprite kind={kind} getBeat={getBeat} /></div><div><span>{kind === 'dog' ? '一の召喚' : '二の召喚'}</span><h2>{SUMMON_APPEARANCES[kind].name}</h2><p>HP 90。撃破すると鬼がふたたび登場。</p><button onClick={() => choose(kind)}>戦ってみる</button></div></article>)}</div>
      <div className="tako-preview-cards">
        <article><div className="tako-preview-art"><TakoSprite getBeat={getBeat} paused={paused} /></div><span>01 · IDLE</span><h2>基本モーション</h2><p>拍に合わせて弾みながら、足先が順々ににょろにょろ。</p><button aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? '基本モーションを再開' : '基本モーションを一時停止'}</button></article>
        <article><div className="tako-preview-art"><TakoSprite getBeat={getBeat} paused={paused} action={actions.attack} /></div><span>02 · ATTACK</span><h2>攻撃モーション</h2><p>ぐっと縮んで、前へぽん！ 勢いよく反撃。</p><button onClick={() => play('attack')}>攻撃を再生</button></article>
        <article><div className="tako-preview-art"><TakoSprite getBeat={getBeat} paused={paused} action={actions.hurt} /></div><span>03 · DAMAGE</span><h2>被弾モーション</h2><p>びくっとのけぞり、揺れをおさえて元の構えへ。</p><button onClick={() => play('hurt')}>被弾を再生</button></article>
      </div>
      <footer>鬼のHP200から犬を召喚。犬・鳥を倒すたびに鬼と再戦し、2回攻撃すると次の仲間へ。正解でも毎回答後にゲソで攻撃。PERFECTで被害を軽減できます。HP{TAKO_BIND_HP}でタコがさらに巨大化し、タイミングバーを隠して攻撃も強化します。撃破時は胴体、右目と口の順に霧散。最後は鬼に2回攻撃して勝利です。</footer>
    </div> : <div className="tako-preview-game" style={{ width: compact ? 'min(390px, 100%)' : '100%', marginInline: 'auto' }}>
      <App key={run} takoPreview={{ checkpoint: (mode === 'checkpoint' ? true : mode === 'battle' ? false : mode) as TakoPreviewStart, onFinish: won => setResult(won ? '勝利！ 犬・鳥・巨大タコとの三連召喚を突破しました。' : '戦闘を終了しました。') }} />
      {result && <div className="tako-preview-result" role="status"><p>{result}</p><button onClick={() => choose(mode)}>もう一度確認する</button></div>}
    </div>}
  </main>
}

if (import.meta.env.DEV) {
  const root = import.meta.hot?.data.previewRoot ?? createRoot(document.getElementById('root')!)
  root.render(<StrictMode><TakoPreview /></StrictMode>)
  import.meta.hot?.dispose(data => { data.previewRoot = root })
}
