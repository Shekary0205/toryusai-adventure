import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { initPerf } from './perf'

// Apply to every BGM / SFX AudioContext before mounting the game. On iOS,
// playback uses media volume even when the Ring/Silent switch is set to silent.
// This does not start audio or override the game's own mute controls.
try {
  const audioSession = (navigator as Navigator & {
    audioSession?: { type: string }
  }).audioSession
  if (audioSession) audioSession.type = 'playback'
} catch {
  // Keep the game usable if the browser does not allow session configuration.
}

// Pick the rendering budget (full or lite) before the first scene sizes its canvases.
initPerf()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
