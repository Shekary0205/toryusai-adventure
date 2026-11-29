// 各団体バトルの問題。データ（boothQuizData.json）は output/battle-quiz/build.py が
// 原稿 output/battle-quiz/source/*.txt から生成する。問題を直すときは原稿を編集して build.py を実行する。
import data from './boothQuizData.json'

export type QuizKind = '出展' | '物語' | 'そうじゃない'
export interface BoothQuiz { text: string; choices: string[]; answer: string; note: string; kind: QuizKind }
export interface QuizDeck { next: () => BoothQuiz }

// [種別, 問題, 正解, 誤答（3〜4個）, 解説]。解説は常に末尾。
type Row = [QuizKind, string, string, string, string, string, string, ...string[]]
const BATTLES = data.battles as unknown as Record<string, Row[]>

function readRow(row: Row): BoothQuiz {
  const [kind, text, answer] = row
  return { kind, text, answer, choices: row.slice(2, -1), note: row[row.length - 1] }
}

export function getBoothQuizzes(roomId: string): BoothQuiz[] {
  return (BATTLES[roomId] ?? []).map(readRow)
}

// 現代編の登録済みクイズ。保管用原稿と過去編は含めない。
export function getModernBoothQuizzes(): BoothQuiz[] {
  return Object.entries(BATTLES)
    .filter(([id]) => !id.startsWith('STORY-') && !id.startsWith('PAST-'))
    .flatMap(([, rows]) => rows.map(readRow))
}

export const QUIZ_KIND_LABEL: Record<QuizKind, string> = {
  出展: '📣 出展クイズ',
  物語: '📖 ものがたり',
  そうじゃない: '🦎 そうじゃない問題',
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// 1バトル分の山札。物語の問題があれば最初に1問、そのあとは「出展・物語」と「そうじゃない」を
// 交互に出して、出展紹介が早めに出るようにする（KPAL戦は「そうじゃない」問題を先に）。
// 出し切ったら並べ直す（直前の問題は続けない）。
export function createQuizDeck(roomId: string, random: () => number = Math.random): QuizDeck | null {
  const rows = BATTLES[roomId]
  if (!rows?.length) return null
  let pile: Row[] = []
  let last: Row | undefined

  const deal = () => {
    const story = shuffle(rows.filter(r => r[0] === '物語'), random)
    const lead = story.shift()
    const exhibition = rows.filter(r => r[0] === '出展')
    // 過去の鬼戦では最初の物語の直後から2025年の問題を出す。
    const booth = roomId === 'PAST-ONI'
      ? [...shuffle(exhibition, random), ...story]
      : shuffle([...story, ...exhibition], random)
    const trivia = [
      ...shuffle(rows.filter(r => r[0] === 'そうじゃない'), random),
    ]
    const [first, second] = trivia[0]?.[0] === 'そうじゃない' ? [trivia, booth] : [booth, trivia]
    pile = lead ? [lead] : []
    for (let i = 0; i < Math.max(booth.length, trivia.length); i++) {
      if (first[i]) pile.push(first[i])
      if (second[i]) pile.push(second[i])
    }
    if (pile.length > 1 && pile[0] === last) [pile[0], pile[1]] = [pile[1], pile[0]]
  }

  return {
    next() {
      if (!pile.length) deal()
      const row = pile.shift()!
      last = row
      const quiz = readRow(row)
      return { ...quiz, choices: shuffle(quiz.choices, random) }
    },
  }
}
