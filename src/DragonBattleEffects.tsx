import type { CSSProperties } from 'react'
import FxCanvas from './BattleFxCanvas'
import flightImage from './assets/gyoretsu-dragon-flight.png'
import { DRAGON_BREATH_MS, DRAGON_TIMING } from './dragonBattleRules'
import { perfCount } from './perf'
import './dragonBattle.css'

const effectTiming = {
  '--dragon-windup': `${DRAGON_BREATH_MS.windup}ms`,
  '--dragon-flight': `${DRAGON_BREATH_MS.flight}ms`,
  '--dragon-impact': `${DRAGON_BREATH_MS.impact}ms`,
  '--dragon-finish': `${DRAGON_BREATH_MS.finish}ms`,
  '--dragon-open-width': `${DRAGON_TIMING.normal.good * 2}%`,
  '--dragon-bound-width': `${DRAGON_TIMING.bound.good * 2}%`,
  // How far each clamp bracket moves in (half the narrowing of the zone), in widths of the bar (.dragon-breath is the container).
  '--dragon-clamp-shift': `${DRAGON_TIMING.normal.good - DRAGON_TIMING.bound.good}cqw`,
} as CSSProperties

export default function DragonBattleEffects({ layer, active = false, bound = false }: {
  layer: 'scenery' | 'bar' | 'screen'
  active?: boolean
  bound?: boolean
}) {
  if (layer === 'scenery') return <div className="dragon-scenery" data-charging={active} aria-hidden="true">
    <div className="dragon-moon" />
    <div className="dragon-floor-seal"><i /><i /><i /></div>
    <div className="dragon-mist dragon-mist--back" /><div className="dragon-mist" />
    {Array.from({ length: perfCount(12) }, (_, i) => <i key={i} className="dragon-mote" style={{ left: `${8 + (i * 29) % 86}%`, '--mote-delay': `${-i * 1.3}s`, '--mote-duration': `${7 + i % 4}s` } as CSSProperties} />)}
  </div>

  // The full-screen veil, flash and the rings are canvases (BattleFxCanvas.tsx): at the bind they took about 100MB of tiles on a phone.
  if (layer === 'screen') return active ? <div className="dragon-breath-screen" style={effectTiming} aria-hidden="true">
    <FxCanvas art="breath-vignette" className="dragon-breath-vignette" />
    <div className="dragon-cinema-edge dragon-cinema-edge--top" /><div className="dragon-cinema-edge dragon-cinema-edge--bottom" />
    <div className="dragon-breath-cutin"><span>大行列ドラゴン · 奥義</span><strong>龍縛のいぶき</strong><small>その覚悟、見せてみよ！</small></div>
    <FxCanvas art="breath-flash" className="dragon-breath-flash" />
  </div> : null

  return <div className="dragon-bar-effects" data-bound={bound} style={effectTiming} aria-hidden="true">
    {active && <div className="dragon-breath" data-dragon-breath>
      <div className="dragon-inrushing-wind">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--wind-angle': `${i * 36}deg`, '--wind-delay': `${i % 3 * 75}ms` } as CSSProperties} />)}</div>
      <div className="dragon-breath-charge" />
      <div className="dragon-breath-wake" />
      <div className="dragon-orbit dragon-orbit--back"><i><FxCanvas art="orbit-ring" className="dragon-orbit-ring" /></i><i><FxCanvas art="orbit-ring" className="dragon-orbit-ring" /></i></div>
      <div className="dragon-flight"><span className="dragon-flight-body"><span className="dragon-flight-glow" /><span className="dragon-flight-silhouette" style={{ maskImage: `url(${flightImage})`, WebkitMaskImage: `url(${flightImage})` }} /></span></div>
      <div className="dragon-orbit dragon-orbit--front"><i><FxCanvas art="orbit-ring" className="dragon-orbit-ring" /></i><i><FxCanvas art="orbit-ring" className="dragon-orbit-ring" /></i></div>
      <div className="dragon-zone-clamp"><i /><i /></div>
      <div className="dragon-breath-impact"><FxCanvas art="breath-ring" className="dragon-breath-ring" /><FxCanvas art="breath-ring" className="dragon-breath-ring" /></div>
      {Array.from({ length: 12 }, (_, i) => <i key={i} className="dragon-breath-spark" style={{ '--spark-x': `${(i % 2 ? 1 : -1) * (40 + i * 12)}px`, '--spark-y': `${(i % 3 - 1) * (30 + i * 8)}px`, '--spark-delay': `${i % 4 * 45}ms` } as CSSProperties} />)}
    </div>}
  </div>
}
