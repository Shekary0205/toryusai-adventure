import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Local review only; uses the real battle and never reads/writes saved progress.
export default function OniPreview() {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<string | null>(null)
  const [compact, setCompact] = useState(false)
  const [checkpoint, setCheckpoint] = useState<1 | 2 | undefined>(undefined)
  return <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#242424' }}>
    <div style={{ minHeight: 44, flexShrink: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, padding: '8px 12px', background: '#eee', color: '#111', fontSize: 12 }}>
      <strong>学友会の鬼 · プレビュー</strong>
      <select aria-label="戦闘の開始位置" value={checkpoint ?? 0} onChange={event => {
        setCheckpoint(event.target.value === '1' ? 1 : event.target.value === '2' ? 2 : undefined)
        setResult(null); setRun(value => value + 1)
      }}><option value="0">登場から</option><option value="1">第1回総会の直前</option><option value="2">第2回総会の直前</option></select>
      <button onClick={() => { setResult(null); setRun(value => value + 1) }}>最初から</button>
      <button onClick={() => setCompact(value => !value)}>{compact ? '画面幅に合わせる' : 'スマホ幅で見る'}</button>
    </div>
    <div style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', width: compact ? 'min(390px, 100%)' : '100%', marginInline: 'auto' }}>
      <App key={run} oniPreview={{ checkpoint, onFinish: won => setResult(won ? '勝利！ スタンプを獲得しました。' : '戦闘を終了しました。') }} />
      {result && <div role="status" style={{ position: 'absolute', inset: 0, zIndex: 100, background: '#171717', color: '#fff', display: 'grid', placeItems: 'center', textAlign: 'center' }}>{result}</div>}
    </div>
  </div>
}

if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<StrictMode><OniPreview /></StrictMode>)
