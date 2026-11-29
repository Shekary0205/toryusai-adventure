import type { CSSProperties } from 'react'
import PaintSplash from './PaintSplash'
import { DEPARTMENT_BATTLES, departmentPaintMode, paintPlacement, paintObscurationPlacement, type Department, type DepartmentBattleState } from './departmentCombatRules'
import './departmentCombatEffects.css'

export interface DepartmentAttack {
  id: number
  damage: number
  guarded: boolean
}

export default function DepartmentBattleEffects({ department, layer, state, attack, paused = false }: {
  department: Department
  layer: 'scenery' | 'status' | 'bar' | 'attack'
  state: DepartmentBattleState
  attack?: DepartmentAttack | null
  paused?: boolean
}) {
  const config = DEPARTMENT_BATTLES[department]
  const common = { 'data-department': department, 'data-paused': paused }
  const style = { '--department-color': config.color } as CSSProperties
  if (department === 'internal' && (layer === 'bar' || layer === 'attack')) return null
  if (layer === 'status') return null

  if (layer === 'bar') {
    if (!state.obscured) return null
    const mode = departmentPaintMode(state)
    const placement = paintObscurationPlacement(state.pattern)
    return <div className="department-bar-effect" {...common} style={style} aria-hidden="true" data-layers={state.obscured} data-paint-mode={mode}>
      {department === 'publicity' ? mode === 'reflect' ? paintPlacement().map((zone, i) => <div className="department-paint-danger" key={`${state.pattern}-${i}`} style={{ left: `${zone.left}%`, width: `${zone.width}%` }}>
        <div className="department-paint-mask">
          <PaintSplash variant={i} /><PaintSplash variant={i + 1} className="department-paint-accent" />
          <i /><i /><i />
        </div>
      </div>) : <div className="department-paint-obscure" key={state.pattern} style={{ left: `${placement.left}%`, width: `${placement.width}%` }}>
        <div className="department-paint-mask">
          <PaintSplash variant={state.pattern} /><PaintSplash variant={state.pattern + 1} className="department-paint-accent" />
          <i /><i /><i />
        </div>
      </div> : department === 'internal' ? <div className="department-paper-mask" style={{ left: `${placement.left}%` }}>
        <span>準備票<b>搬入 → ?</b></span>{state.obscured > 1 && <span>注文票<b>順番未定</b></span>}
      </div> : <div className="department-light-mask" />}
    </div>
  }

  if (layer === 'attack') {
    if (!attack) return null
    return <div key={attack.id} className="department-attack" {...common} style={style} aria-hidden="true">
      <div className="department-attack-wash" />
      {department === 'publicity' ? <>
        <span className="department-brush">🖌️</span>
        {Array.from({ length: 9 }, (_, i) => <PaintSplash key={i} variant={i} className="department-flying-paint" style={{ '--i': i, '--x': `${(i % 2 ? -1 : 1) * (15 + i * 6)}vw`, '--y': `${24 + i * 4}vh`, '--paint-tilt': `${(i % 2 ? -1 : 1) * (16 + i * 9)}deg`, width: `${58 + i % 4 * 19}px`, height: `${46 + i % 3 * 16}px`, color: ['#df5796', '#48adbf', '#e3b354'][i % 3] } as CSSProperties} />)}
      </> : department === 'internal' ? Array.from({ length: 8 }, (_, i) => <span key={i} className="department-flying-paper" style={{ '--i': i, '--x': `${(i % 2 ? -1 : 1) * (15 + i * 7)}vw`, '--y': `${24 + i * 5}vh` } as CSSProperties}>準備票<i /><i /><b>?</b></span>)
        : <div className="department-sound-waves"><i /><i /><i /><span>♪</span></div>}
      {department !== 'publicity' && <div className="department-attack-title"><small>忘却の霧が 道具をあやつる</small><strong>{config.attack}</strong><span>{attack.guarded ? '中央で正解！ ダメージを防いだ！' : `巻き込まれた！ HP −${attack.damage}`}</span></div>}
    </div>
  }

  return <div className="department-scenery" {...common} style={style} aria-hidden="true">
    <div className="department-haze" />
    {department === 'publicity' ? <>
      <div className="department-poster"><span>紫祭</span><i /><i /><PaintSplash variant={2} /></div>
      <div className="department-paint-pots"><i /><i /><i /><span>🖌️</span></div>
      <PaintSplash className="department-floor-paint" />
    </> : department === 'internal' ? <>
      <div className="department-crates"><span>備品<b>?</b></span><span>出店準備</span></div>
      <div className="department-checklist">準備リスト<i>□ 搬入</i><i>□ 確認</i><i>□ ……？</i></div>
    </> : <>
      <div className="department-spotlight department-spotlight--left" /><div className="department-spotlight department-spotlight--right" />
      <div className="department-speaker department-speaker--left"><i /><i /></div><div className="department-speaker department-speaker--right"><i /><i /></div>
      <div className="department-stage-floor" />
    </>}
  </div>
}
