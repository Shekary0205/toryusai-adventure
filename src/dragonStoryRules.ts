// These milestones change the scenery without interrupting the next question.
// dragonBattleRules independently owns the breath and timing windows.
export const DRAGON_STORY_CHECKPOINTS = [
  { scene: 'procession', ratio: .8 },
  { scene: 'rampart', ratio: .64 },
  { scene: 'memories', ratio: .42 },
  { scene: 'challenge', ratio: .16 },
] as const

export type DragonStoryScene = 'arrival' | 'resolve' | 'letter'
export interface DragonStoryState {
  completed: number
  wallCracks: number
  finalReady: boolean
}

export function createDragonStory(): DragonStoryState {
  return { completed: 0, wallCracks: 0, finalReady: false }
}

export function hitDragonStory(state: DragonStoryState, hp: number, maxHp: number, damage: number, source: 'answer' | 'special') {
  if (hp <= 0 || !Number.isFinite(damage) || damage <= 0) return { state, hp }
  // The final answer is the resolution. A special cannot skip the last question.
  if (state.finalReady) return { state, hp: source === 'answer' ? 0 : hp }
  const wall = state.completed === 2 && state.wallCracks < 2
  const applied = wall ? Math.max(1, Math.round(damage * .7)) : damage
  // Only the last question reserves HP. Scenic milestones must not discard damage
  // or force extra turns just to show another animation.
  const floor = Math.max(1, Math.round(maxHp * DRAGON_STORY_CHECKPOINTS[DRAGON_STORY_CHECKPOINTS.length - 1].ratio))
  const nextHp = Math.max(floor, hp - applied)
  const completed = Math.max(state.completed, DRAGON_STORY_CHECKPOINTS.filter(checkpoint => nextHp <= Math.round(maxHp * checkpoint.ratio)).length)
  return {
    hp: nextHp,
    state: {
      ...state,
      wallCracks: wall && source === 'answer' ? Math.min(2, state.wallCracks + 1) : state.wallCracks,
      completed,
      finalReady: completed === DRAGON_STORY_CHECKPOINTS.length,
    },
  }
}

export const DRAGON_FINAL_QUESTION = {
  kind: '物語' as const,
  text: 'この祭りから、未来へつないでいきたいものは？',
  answer: '人々との出会いと、祭りへの思い',
  choices: ['人々との出会いと、祭りへの思い', '勝負に勝った回数だけ', '誰にも見せない宝物', '祭りの名前だけ'],
  note: '出展団体を支える喜び、音を合わせる力、思いを伝える気持ち。そのすべてを、未来へ。',
}

export const DRAGON_SCENE_MS: Record<DragonStoryScene, number> = {
  arrival: 2400, resolve: 2800, letter: Infinity,
}

export const DRAGON_MEMORIES = [
  { id: 'welcome', department: '内部部門', title: '出展団体を支える喜び', short: '支える', symbol: '灯', color: '#f4c68b', detail: 'みんなが安心して、やりたい企画に取り組めるように。' },
  { id: 'harmony', department: '外部部門', title: '仲間と音を合わせる力', short: '合わせる', symbol: '響', color: '#a9ddcd', detail: 'ひとりの音が、みんなの音になる。' },
  { id: 'message', department: '広報部門', title: '誰かへ思いを伝える気持ち', short: '伝える', symbol: '縁', color: '#d1baf2', detail: 'まだ出会っていない誰かへ。' },
] as const
