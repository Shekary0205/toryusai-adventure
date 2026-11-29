import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { TimeHoleAdventure } from './App'
import AwakeningPreview from './AwakeningPreview'
import './index.css'

export default function TimeHolePreview() {
  const [open, setOpen] = useState(true)
  const previewBoss = new URLSearchParams(window.location.search).get('boss') === '1'
  if (new URLSearchParams(window.location.search).get('awakening') === '1') return <AwakeningPreview />
  return open ? <TimeHoleAdventure previewUtsuroDefeat={new URLSearchParams(window.location.search).get('utsuroDefeat') === '1'} previewBattle={new URLSearchParams(window.location.search).get('battle') === '1'} onExit={() => setOpen(false)} exitLabel="プレビューを閉じる" previewSubspace={new URLSearchParams(window.location.search).get('subspace') === '1'} previewBoss={previewBoss} previewUtsuro={new URLSearchParams(window.location.search).get('utsuro') === '1'} /> : <div className="grid h-dvh place-items-center bg-slate-950 text-white"><button className="rounded border border-emerald-200 px-7 py-4" onClick={() => setOpen(true)}>タイムホールを開く</button></div>
}
if (import.meta.env.DEV) {
  const root = import.meta.hot?.data.previewRoot ?? createRoot(document.getElementById('root')!)
  root.render(<StrictMode><TimeHolePreview /></StrictMode>)
  import.meta.hot?.dispose(data => { data.previewRoot = root })
}
