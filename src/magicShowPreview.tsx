import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// The full entry, games, results and story without reading or writing the player's save.
if (import.meta.env.DEV) {
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App magicPreview /></React.StrictMode>)
}
