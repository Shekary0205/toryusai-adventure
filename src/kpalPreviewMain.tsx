import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import KpalPreview from './KpalPreview'

if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(<StrictMode><KpalPreview /></StrictMode>)
