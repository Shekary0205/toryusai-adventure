import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Development-only review of the complete event; never reads or writes the player's save.
if (import.meta.env.DEV) {
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App indoorGachaPreview /></React.StrictMode>)
}
