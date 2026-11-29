import type { BoothQuiz, QuizDeck } from './boothQuiz'

export const UTSURO_BATTLE_ID = 'UTSURO'
export const UTSURO_MAX_HP = 480
export const UTSURO_SECOND_MAX_HP = 640
export const UTSURO_SECOND_INTRO_MS = 2400
export const UTSURO_INTRO_MS = 5600

// The last battle asks about the journey the player has just experienced.
// Keep one complete deck between rounds; neither a hit nor a rerender redeals it.
export const UTSURO_QUESTIONS: readonly BoothQuiz[] = [
  { text: '無の空間に届いた手紙。応援してくれたのは？', answer: '紫祭の実行委員会', choices: ['紫祭の実行委員会', 'ウツロ', '誰もいなかった', '未来の自分だけ'], note: '時を越えて届いた紫祭の応援。その声が、みんなを立ち上がらせた。', kind: '物語' },
  { text: '祭りで出会ったみんなとの思い出は、今どうなった？', answer: '立ち上がる力になった', choices: ['立ち上がる力になった', 'すべて消えてしまった', '最初からなかった', 'ひとりだけの秘密になった'], note: '一緒に笑い、勝負した時間は、今も心の中につながっている。', kind: '物語' },
  { text: 'もりプロで出会い、仲間になったのは？', answer: 'すけっと', choices: ['すけっと', 'エリーちゃん', 'ウツロ', '学友会の鬼'], note: 'すけっとのやさしさも、ポテトのおいしさも、忘れていない。', kind: '物語' },
  { text: 'KPALで出会った、旅をともにする仲間は？', answer: 'エリーちゃん', choices: ['エリーちゃん', 'すけっと', 'ウツロ', '大行列ドラゴン'], note: '言葉がなくても伝わる想い。エリーちゃんも、すぐそばにいる。', kind: '物語' },
  { text: 'ブースをめぐるたび、帳面に集めてきたものは？', answer: 'スタンプ', choices: ['スタンプ', '切符', '鍵', '氷のかけら'], note: 'ひとつひとつのスタンプに、出会いの記憶が刻まれている。', kind: '物語' },
  { text: 'タイムホールで、みんなを乗せて飛んだのは？', answer: '大行列ドラゴン', choices: ['大行列ドラゴン', 'ウツロ', '空飛ぶ列車', '紙の船'], note: 'ともに飛んだ時間も、守ろうとしてくれた想いも、消えない。', kind: '物語' },
  { text: '過去の会場で出会ったお祭りの名前は？', answer: '紫祭', choices: ['紫祭', '雪祭', '星祭', '海祭'], note: '紫祭から藤龍祭へ。お祭りを大切にする想いが、時を越えてつながっている。', kind: '物語' },
  { text: '無の空間で倒れたあと、みんなはどうした？', answer: '応援を受け、立ち上がった', choices: ['応援を受け、立ち上がった', '仲間を置いて逃げた', '思い出を捨てた', 'ウツロに従った'], note: 'ひとりでは立てなくても、声が届けば、もう一度。', kind: '物語' },
  { text: '屋台での勝負のあとにも、残っているものは？', answer: '出会ったみんなとの絆', choices: ['出会ったみんなとの絆', '敵どうしのままの関係', '誰とも話せない時間', '何も残っていない'], note: '勝ち負けの先で結ばれた縁が、忘却に抗う光になる。', kind: '物語' },
  { text: 'ウツロの前に立つ、今の自分たちは？', answer: 'たくさんの想いと一緒', choices: ['たくさんの想いと一緒', '誰とも出会っていない', '完全にひとりぼっち', 'もう何も覚えていない'], note: '祭りで出会ったみんなが、この一撃を支えている。', kind: '物語' },
]

export function createUtsuroQuizDeck(random: () => number = Math.random): QuizDeck {
  let cursor = 0
  return { next() {
    const question = UTSURO_QUESTIONS[cursor++ % UTSURO_QUESTIONS.length]
    const choices = [...question.choices]
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[choices[i], choices[j]] = [choices[j], choices[i]]
    }
    return { ...question, choices }
  } }
}

export function utsuroPressure(hp: number, maxHp = UTSURO_MAX_HP) {
  return hp <= 0 ? 'broken' : hp <= maxHp * .25 ? 'critical' : hp <= maxHp * .5 ? 'rising' : 'calm'
}

// The single battle leads directly into the sealing and return-to-reality ending.
export function utsuroResult(won: boolean): 'ending' | 'retry' {
  return won ? 'ending' : 'retry'
}
