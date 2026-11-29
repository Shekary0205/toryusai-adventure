export type OniMotionId = 'ventilation' | 'cheer' | 'rest' | 'committee' | 'signage' | 'exhibition' | 'departure' | 'indoorCommittee'
export interface OniEffects { ventilation: number; cheer: number; committees: number }
export const EMPTY_ONI_EFFECTS: OniEffects = { ventilation: 0, cheer: 0, committees: 0 }
export const COMMITTEE_DAMAGE = 3
export const ONI_ASSEMBLY_THRESHOLDS = [200, 100] as const

export const ONI_MOTIONS: Record<OniMotionId, { title: string; label: string }> = {
  ventilation: { title: '会場の換気を整えよう', label: '換気' },
  cheer: { title: '応援席を作ろう', label: '応援' },
  rest: { title: '休憩所を設けよう', label: '休憩' },
  committee: { title: '会場整備委員会を作ろう', label: '会場整備委員会' },
  signage: { title: '室内への案内看板を設置しよう', label: '案内看板' },
  exhibition: { title: '室内の出展をみんなで応援しよう', label: '出展応援' },
  departure: { title: '室内へ出発する前に休もう', label: '出発前の休憩' },
  indoorCommittee: { title: '室内案内委員会を作ろう', label: '室内案内委員会' },
}

export function oniMotionEffect(id: OniMotionId, effects: OniEffects): string {
  switch (id) {
    case 'signage': return '次の2問、煙と画面の揺れを止め、次の1問は正解時の通常攻撃が1.5倍になります。'
    case 'exhibition': return '次の3問、正解時の通常攻撃が1.5倍になります。'
    case 'departure': return '生きている仲間全員のHPを15ずつ回復します。'
    case 'indoorCommittee': return `次の1問、煙と画面の揺れを止めます。以後、通常の回答ごとに鬼へ合計${Math.min(2, effects.committees + 1) * COMMITTEE_DAMAGE}ダメージ。戦闘終了まで続きます。`
    case 'ventilation': return '次の3問、煙と画面の揺れを止めます。'
    case 'cheer': return '次の2問、正解時の通常攻撃が1.5倍になります。'
    case 'rest': return '生きている仲間全員のHPを10ずつ回復します。'
    case 'committee': return effects.committees > 0
      ? `委員会を増設。以後、通常の回答ごとに鬼へ合計${Math.min(2, effects.committees + 1) * COMMITTEE_DAMAGE}ダメージ。`
      : '以後、通常の回答ごとに鬼へ3ダメージ。戦闘終了まで続きます。'
  }
}

const AGENDAS: { title: string; chair: string; motions: Partial<Record<OniMotionId, string>> }[] = [
  {
    title: '誰もが参加しやすい会場づくり',
    chair: '皆さまが安心して参加できる会場について、ご意見を伺います。',
    motions: {
      ventilation: '煙のこもらない、見通しのよい会場に。',
      cheer: '初めて参加する方にも、温かい声援を。',
      rest: '歩き疲れた仲間のために、休憩の時間を。',
      committee: '会場整備委員会を結成し、こつこつ活動を。',
    },
  },
  {
    title: '室内の出展へ、気持ちよく出発',
    chair: '室内にも、皆さまを待つ出展がございます。次の一歩に備えましょう。',
    motions: {
      signage: '案内看板で行き先を確かめ、見通しよく進みましょう。',
      exhibition: '教室で待つ出展へ、みんなの声援を届けましょう。',
      departure: '出発する前に、みんなの元気を取り戻しましょう。',
      indoorCommittee: '室内案内委員会を結成し、道案内と継続的な支援を。',
    },
  },
] as const

export const ONI_ASSEMBLY_QUIZZES = [
  {
    text: '出席者は12名。可決には出席者の過半数の賛成が必要です。賛成7名、反対3名、棄権2名。この議案の採決結果はどうなるでしょうか。',
    choices: ['可決', '否決', '保留', '再投票'],
    answer: '可決',
    note: '出席者12名の過半数は7名以上です。棄権した2名も出席者に含まれますが、賛成7名で過半数に達しているため、可決となります。',
  },
  {
    text: '本学の建学の精神を答えよ。',
    choices: ['自利利他', '自主独立', '質実剛健', '切磋琢磨'],
    answer: '自利利他',
    note: '本学の建学の精神は「自利利他」です。',
  },
]

export interface OniAssemblySession {
  round: number
  agenda: typeof AGENDAS[number]
  motions: OniMotionId[]
  quiz: typeof ONI_ASSEMBLY_QUIZZES[number]
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Agendas and quizzes follow story order; shuffle motions and answer choices once per battle.
export function createOniAssemblySchedule(random: () => number = Math.random): OniAssemblySession[] {
  return ONI_ASSEMBLY_THRESHOLDS.map((_, index) => ({
    round: index + 1,
    agenda: AGENDAS[index],
    motions: shuffled(Object.keys(AGENDAS[index].motions) as OniMotionId[], random),
    quiz: { ...ONI_ASSEMBLY_QUIZZES[index], choices: shuffled(ONI_ASSEMBLY_QUIZZES[index].choices, random) },
  }))
}

// Check after an action resolves. A lethal hit takes precedence over a meeting.
export function nextOniAssembly(hp: number, held: number): number | null {
  return hp > 0 && held < ONI_ASSEMBLY_THRESHOLDS.length && hp <= ONI_ASSEMBLY_THRESHOLDS[held] ? held + 1 : null
}

export function passOniMotion<T extends { hp: number; maxHp: number }>(effects: OniEffects, party: readonly T[], id: OniMotionId) {
  const next = { ...effects }
  if (id === 'ventilation') next.ventilation = 3
  if (id === 'cheer') next.cheer = 2
  if (id === 'signage') { next.ventilation = Math.max(next.ventilation, 2); next.cheer = Math.max(next.cheer, 1) }
  if (id === 'exhibition') next.cheer = Math.max(next.cheer, 3)
  if (id === 'indoorCommittee') next.ventilation = Math.max(next.ventilation, 1)
  if (id === 'committee' || id === 'indoorCommittee') next.committees = Math.min(2, next.committees + 1)
  const recovery = id === 'rest' ? 10 : id === 'departure' ? 15 : 0
  const allies = party.map(ally => recovery > 0 && ally.hp > 0 ? { ...ally, hp: Math.min(ally.maxHp, ally.hp + recovery) } : { ...ally })
  return { effects: next, allies, healed: allies.reduce((sum, ally, i) => sum + ally.hp - party[i].hp, 0) }
}

// Effects are counted in ordinary answered questions, never seconds or special moves.
export function resolveOniAnswer(effects: OniEffects, correct: boolean) {
  return {
    multiplier: correct && effects.cheer > 0 ? 1.5 : 1,
    committeeDamage: effects.committees * COMMITTEE_DAMAGE,
    effects: { ...effects, ventilation: Math.max(0, effects.ventilation - 1), cheer: Math.max(0, effects.cheer - 1) },
  }
}
