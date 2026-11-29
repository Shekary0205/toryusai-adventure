import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// 保存済みのゲーム進行に触れず、過去編のマップと戦闘を確認する。
if (import.meta.env.DEV) {
  const scene = new URLSearchParams(window.location.search).get('scene')
  createRoot(document.getElementById('root')!).render(<StrictMode><App pastMapPreview={scene === 'entrance' || scene === 'recruitment' ? scene : true} /></StrictMode>)
}
