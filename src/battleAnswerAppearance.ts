import type { CSSProperties } from 'react'

// Shared by ordinary battle questions and the circular-timing questions.
export const BATTLE_ANSWER_CLASS = 'battle-answer py-2.5 sm:py-3 px-2 rounded-xl font-bold text-[13px] sm:text-sm leading-tight text-white transition-all hover:scale-105 active:scale-95 disabled:hover:scale-100 aria-disabled:hover:scale-100 aria-disabled:active:scale-100'

export function battleAnswerStyle(revealed: boolean, chosen: boolean, correct: boolean): CSSProperties {
  return {
    background: correct ? 'linear-gradient(160deg, #059669, #065f46)' : chosen ? 'linear-gradient(160deg, #be123c, #881337)' : 'linear-gradient(160deg, #cf2f2f, #8f1d1d)',
    border: `1.5px solid ${correct ? '#6ee7b7' : chosen ? '#fda4af' : '#f5b30188'}`,
    boxShadow: correct ? '0 0 20px #34d39955, 0 3px 0 #064e3b' : '0 3px 0 #6d1414',
    opacity: revealed && !chosen && !correct ? .45 : 1,
    textShadow: '0 1px 3px rgba(0,0,0,0.6)',
  }
}
