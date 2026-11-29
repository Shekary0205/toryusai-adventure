import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// 開発時だけ、セーブデータを読み書きせず確認する。?scene=door は扉から。
if (import.meta.env.DEV) createRoot(document.getElementById('root')!).render(
  <App pastChapterPreview={new URLSearchParams(window.location.search).get('scene') === 'door' ? 'door' : true} />,
)
