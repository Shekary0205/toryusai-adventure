import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import PastCouncilJourney from './PastCouncilJourney'
import { DialogueOverlay, CouncilJourneyAudio } from './App'
import './index.css'

function CouncilPreview() {
  const [run, setRun] = useState(0)
  const [done, setDone] = useState(false)
  return <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#18221f', color: '#f5e5bf', textAlign: 'center' }}>
    {done ? <div><p style={{ marginBottom: 24 }}>このあと、学友会室での会話へつながります。</p>
      <button style={{ border: '1px solid #b49c6c', padding: '12px 28px', borderRadius: 8, cursor: 'pointer' }} onClick={() => { setRun(n => n + 1); setDone(false) }}>もう一度遊ぶ</button>
      <a style={{ display: 'block', marginTop: 24, fontSize: 13 }} href="/past-map-preview.html?scene=entrance">過去マップから確認する →</a>
    </div> : <PastCouncilJourney key={run} renderAudio={racing => <CouncilJourneyAudio racing={racing} />}
      renderDialogue={(lines, onDone) => <DialogueOverlay lines={lines} onDone={onDone} />} onDone={() => setDone(true)} />}
  </main>
}

if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<StrictMode><CouncilPreview /></StrictMode>)
