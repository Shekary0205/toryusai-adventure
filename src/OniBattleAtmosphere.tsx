import type { CSSProperties } from 'react'
import farArt from './assets/oni-smoke/wisp-far.webp'
import darkArt from './assets/oni-smoke/wisp-dark.webp'
import frontArt from './assets/oni-smoke/wisp-front.webp'
import lowArt from './assets/oni-smoke/wisp-low.webp'
import commandsArt from './assets/oni-smoke/wisp-commands.webp'
import './oniBattle.css'

// The smoke banks with their CSS blur already applied (tools/make_oni_smoke.py), in stacking order.
const WISPS = [['far', farArt], ['dark', darkArt], ['front', frontArt], ['low', lowArt], ['commands', commandsArt]] as const
// Fetch the five small images (about 38KB) ahead of the battle, so the banks never pop in.
if (typeof Image !== 'undefined') WISPS.forEach(([, src]) => { new Image().src = src })

// CSS motion keeps the drifting smoke independent of the rhythm/answer clock.
export default function OniBattleAtmosphere({ layer }: { layer: 'scenery' | 'smoke' }) {
  if (layer === 'smoke') {
    return <div className="oni-smoke" aria-hidden="true">
      {WISPS.map(([name, src]) => <i key={name} className={`oni-smoke-wisp oni-smoke-wisp--${name}`} style={{ '--wisp-art': `url(${src})` } as CSSProperties} />)}
    </div>
  }

  return <div className="oni-scenery" aria-hidden="true">
    <div className="oni-paper" />
    <svg className="oni-enso" viewBox="0 0 360 360" fill="none">
      <path d="M 274 71 C 187 -5 52 58 48 174 C 43 299 217 340 293 244 C 341 182 311 98 262 66" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
      <path d="M 265 60 C 158 10 29 108 60 217 C 89 318 243 324 301 214" stroke="currentColor" strokeWidth="3" opacity=".6" />
      <path d="M 291 103 C 322 173 297 243 251 269" stroke="currentColor" strokeWidth="7" opacity=".5" />
    </svg>
    <svg className="oni-mountains" viewBox="0 0 1000 400" preserveAspectRatio="none">
      <path d="M0 205 78 152 126 183 238 67 358 216 479 138 571 245 698 92 786 184 904 115 1000 202V400H0Z" fill="#797979" opacity=".22" />
      <path d="M0 250 118 178 171 228 246 163 371 291 504 245 640 313 763 214 825 259 939 182 1000 241V400H0Z" fill="#202020" opacity=".55" />
      <path d="M0 313Q147 238 325 348T691 329 1000 310V400H0Z" fill="#111" />
    </svg>
    <span className="oni-stage-script">墨煙の試練</span>
    <span className="oni-stage-seal">学友会</span>
  </div>
}
