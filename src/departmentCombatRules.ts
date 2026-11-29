import { DRAGON_TIMING } from './dragonBattleRules.ts'

export type Department = 'publicity' | 'internal' | 'external'

export const DEPARTMENT_BATTLES = {
  publicity: {
    title: '色をなくした案内板', attack: 'ペンキ・スプラッシュ！',
    warning: '次の回答後、ペンキが飛んでくる！',
    hazard: 'ペンキで攻撃が跳ね返る！',
    hint: '最初はGOOD帯にペンキが付着。次の飛沫からはバーの一部が隠れる。',
    recovered: '誰かへ思いを伝える気持ち', color: '#ef8ab8',
  },
  internal: {
    title: '内部部門', attack: '輪になるリズム！',
    warning: '通常問題を3問答えるごとに、タイミングバーが輪に変わる！',
    hazard: '縮む輪のタイミングに注目！',
    hint: '縮む輪が金色の輪に重なる瞬間、問題に正解して回避しよう。',
    recovered: '出展団体を支える喜び', color: '#f2ca83',
  },
  external: {
    title: '合図をなくした舞台', attack: 'ハウリング・ウェーブ！',
    warning: '次の回答後、音波と照明が暴走する！',
    hazard: '照明が落ち、光の窓が動く！',
    hint: '光が通る場所で拍を確認。正解して舞台の明かりを戻そう。',
    recovered: '仲間と音を合わせる力', color: '#94cffa',
  },
} as const

export function departmentFor(id: string): Department | null {
  if (id === 'PAST-PUBLICITY') return 'publicity'
  if (id === 'PAST-INTERNAL') return 'internal'
  if (id === 'PAST-EXTERNAL') return 'external'
  return null
}

export interface DepartmentBattleState {
  answers: number
  obscured: number
  pattern: number
}

export const INITIAL_DEPARTMENT_STATE: DepartmentBattleState = { answers: 0, obscured: 0, pattern: 0 }
export const PAINT_REFLECT_DAMAGE = 12

export function departmentPaintMode(state: DepartmentBattleState) {
  if (!state.obscured) return 'none'
  return state.pattern === 1 ? 'reflect' : 'obscure'
}

// Only the first cast reflects GOOD hits. Later casts obscure the bar instead.
// Resolve from the input-time judgement before applying damage; a reflected
// answer cannot also trigger the ordinary counter or remove a coat of paint.
export function resolveDepartmentAnswer(state: DepartmentBattleState, correct: boolean, quality: 'perfect' | 'good' | 'hit') {
  const reflected = departmentPaintMode(state) === 'reflect' && quality === 'good'
  const scheduled = state.answers % 3 === 0 && !reflected
  const attack = !reflected && (scheduled || !correct)
  const guarded = !reflected && correct && quality === 'perfect'
  const damage = reflected ? 0 : !correct ? 10 : scheduled ? guarded ? 0 : 5 : 0
  return {
    state: {
      answers: state.answers + 1,
      obscured: attack ? 2 : Math.max(0, state.obscured - (correct && !reflected ? 1 : 0)),
      pattern: attack ? state.pattern + 1 : state.pattern,
    },
    attack,
    guarded,
    damage,
    reflected,
    reflectedDamage: reflected ? PAINT_REFLECT_DAMAGE : 0,
  }
}

export function paintPlacement() {
  const { perfect, good } = DRAGON_TIMING.normal
  // PERFECT takes precedence at the inner boundaries, just like the judgement.
  return [{ left: 50 - good, width: good - perfect }, { left: 50 + perfect, width: good - perfect }]
}

export function paintObscurationPlacement(pattern: number) {
  return { left: [5, 41, 23][Math.max(0, pattern - 2) % 3], width: 52 }
}
