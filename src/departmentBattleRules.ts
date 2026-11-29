export type Department = 'publicity' | 'internal' | 'external'

export const DEPARTMENT_BATTLES = {
  publicity: {
    title: '色をなくした案内板', attack: 'ペンキ・スプラッシュ！',
    warning: '次の回答後、ペンキが飛んでくる！',
    hazard: 'ペンキでバーの一部が見えない！',
    hint: '見える部分と中央の拍を頼りに。正解するたび汚れが落ちる。',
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

// A telegraphed attack every third answer. Between attacks, correct answers
// remove a layer. Wrong answers counter once, without stacking extra masks.
export function resolveDepartmentAnswer(state: DepartmentBattleState, correct: boolean, quality: 'perfect' | 'good' | 'hit') {
  const scheduled = state.answers % 3 === 0
  const guarded = correct && quality === 'perfect'
  const damage = !correct ? 10 : scheduled ? guarded ? 0 : 5 : 0
  return {
    state: {
      answers: state.answers + 1,
      obscured: scheduled ? guarded ? 1 : 2 : Math.max(0, state.obscured - (correct ? 1 : 0)),
      pattern: scheduled ? state.pattern + 1 : state.pattern,
    },
    attack: scheduled || !correct,
    guarded,
    damage,
  }
}

export function paintPlacement(pattern: number) {
  // Never cover the whole bar. Vary the painted section between volleys.
  return [{ left: 34, width: 34 }, { left: 12, width: 32 }, { left: 56, width: 32 }][Math.max(0, pattern - 1) % 3]
}
