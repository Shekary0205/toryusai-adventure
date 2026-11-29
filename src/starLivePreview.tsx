import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Preview exactly the same encounter as the map, including the existing battle HUD.
export default function StarLivePreview() {
  const [end, setEnd] = useState('')
  return <main style={{ position: 'fixed', inset: 0, background: '#141122' }}>
    {!end && <App departmentPreview={{ kind: 'external', onFinish: won => setEnd(won ? '勝利！ スタンプを獲得しました。' : '戦闘を終了しました。') }} />}
    {end && <div style={{ position: 'absolute', inset: 0, zIndex: 200, display: 'grid', placeContent: 'center', gap: 20, background: '#171221', color: '#f8ead2', textAlign: 'center', padding: 24 }}><p role="status">{end}</p><button onClick={() => location.reload()}>もう一度確認する</button><a href="/">マップへ戻る</a></div>}
  </main>
}
if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<StrictMode><StarLivePreview /></StrictMode>)
