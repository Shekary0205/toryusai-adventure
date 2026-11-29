import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Uses the real encounter without reading or writing the player's save.
export default function DragonPreview() {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<boolean | null>(null)
  if (result === true) return <App key={`map-${run}`} pastMapPreview="dragon-return" />
  return <>
    <App key={run} dragonPreview={{ nearDefeat: new URLSearchParams(location.search).get('checkpoint') === 'defeat', onFinish: setResult }} />
    {result !== null && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/90 p-6 text-center text-white">
      <div><h1 className="text-xl font-bold">戦闘を終了しました</h1>
        <p className="my-4 text-sm text-slate-300">このプレビューはセーブデータを変更しません。</p>
        <button className="rounded-xl bg-emerald-700 px-6 py-3 font-bold" onClick={() => { setResult(null); setRun(value => value + 1) }}>もう一度たたかう</button>
      </div>
    </div>}
  </>
}

if (import.meta.env.DEV) {
  const root = import.meta.hot?.data.previewRoot ?? createRoot(document.getElementById('root')!)
  root.render(<StrictMode><DragonPreview /></StrictMode>)
  import.meta.hot?.dispose(data => { data.previewRoot = root })
}
