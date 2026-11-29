import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import PotatoSeasoningGame from './PotatoSeasoningGame'
import './index.css'

// DEV-only review surface. The real battle is mounted without touching saves.
export default function PotatoPreview() {
  const [run, setRun] = useState(0)
  const [mode, setMode] = useState('2')
  const [result, setResult] = useState<string | null>(null)
  const [size, setSize] = useState('full')
  const [completions, setCompletions] = useState(0)
  const reset = () => { setResult(null); setCompletions(0); setRun(value => value + 1) }
  return <div style={{ minHeight: '100dvh', background: '#172c23' }}>
    <div style={{ minHeight: 44, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '8px 12px', background: '#f6f0df', color: '#254932', fontSize: 12 }}>
      <strong>もりプロ · 検証用</strong>
      <select aria-label="プレビュー内容" value={mode} onChange={event => { setMode(event.target.value); reset() }}><option value="seasoning">味付けのみ</option><option value="battle">戦闘の最初から</option><option value="1">1回目の直前</option><option value="2">2回目の直前</option><option value="join-map">加入会話 → マップへ</option><option value="join-next">加入会話 → 次のブースへ</option></select>
      <select aria-label="画面サイズ" value={size} onChange={event => setSize(event.target.value)}><option value="full">画面いっぱい</option><option value="phone">スマホ 390×740</option><option value="small">小型 320×568</option><option value="landscape">横向き 844×390</option></select>
      <button onClick={reset}>やり直す</button>
      <span>セーブへの影響なし</span>
    </div>
    <div style={{ height: size === 'phone' ? 740 : size === 'small' ? 568 : size === 'landscape' ? 390 : 'calc(100dvh - 44px)', width: size === 'phone' ? 390 : size === 'small' ? 320 : size === 'landscape' ? 844 : '100%', maxWidth: '100%', position: 'relative', overflow: 'hidden', marginInline: 'auto' }}>
      {mode.startsWith('join-') ? <App key={run} recruitmentPreview={{ nextId: mode === 'join-next' ? 'C1' : undefined }} /> : mode === 'seasoning' ? <PotatoSeasoningGame key={run} onSound={() => {}} onComplete={damage => { setResult(`${damage} ダメージで戦闘に戻りました`); setCompletions(value => value + 1) }} /> : <App key={run} moriPreview={{ checkpoint: mode === '1' ? 1 : mode === '2' ? 2 : undefined, onFinish: won => setResult(won ? '勝利！' : '敗北') }} />}
      {result && <div role="status" style={{ position: 'absolute', inset: 0, zIndex: 100, display: 'grid', placeContent: 'center', background: '#183f2f', color: '#fff5d9', textAlign: 'center', gap: 16 }}><strong>{result}</strong>{mode === 'seasoning' && <span>完了通知 {completions} 回</span>}<button onClick={reset}>もう一度</button></div>}
    </div>
  </div>
}
if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<StrictMode><PotatoPreview /></StrictMode>)
