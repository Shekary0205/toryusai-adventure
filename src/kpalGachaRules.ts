export const GACHA_REWARDS = [
  { id: 'strawberry', scene: 'fruit', label: 'いちごシュート', icon: '🍓', color: '#fb7185', weight: 12, description: 'いちごの弾丸！ エリーちゃんに22ダメージ。' },
  { id: 'orange', scene: 'fruit', label: 'オレンジチャージ', icon: '🍊', color: '#fdba74', weight: 10, description: 'ビタミン補給！ 手番の仲間のHPを16回復。' },
  { id: 'grape', scene: 'fruit', label: 'ぶどうのエール', icon: '🍇', color: '#c4b5fd', weight: 10, description: 'つぶつぶパワー！ 必殺ゲージが35%アップ。' },
  { id: 'mendako', scene: 'mendako', label: 'めんだこの雨', icon: '🐙', color: '#f9a8d4', weight: 10, description: '色とりどりのめんだこが降ってきた！ 味方全員に10ダメージ。' },
  { id: 'zazen', scene: 'zazen', label: '座禅会', icon: '🔔', color: '#d9e4b3', weight: 10, description: '鐘の音が響き、心がしずまる。エリーちゃんのHPが24回復。' },
  { id: 'crane', scene: 'crane', label: 'クレーンキャッチ', icon: '🕹️', color: '#c4b5fd', weight: 10, description: 'UFOキャッチャーにつかまった！ 動ける味方1体に18ダメージ。' },
  { id: 'snail', scene: 'snail', label: 'カエルカタツムリ', icon: '🐸', color: '#bef264', weight: 8, description: '謎のモンスター襲来！ 手番の仲間に26ダメージ。' },
  { id: 'riddle', scene: 'riddle', label: 'KPALの謎解き', icon: '🔍', color: '#c4b5fd', weight: 12, description: 'なぞなぞに挑戦！ 正解で敵に30、失敗で自分に12ダメージ。' },
  { id: 'camera', scene: 'camera', label: 'フラッシュチャンス', icon: '📷', color: '#a5f3fc', weight: 10, description: 'エリーちゃんが行動不能！ 次の通常クイズの反撃を防ぐ。' },
  { id: 'bus', scene: 'bus', label: '突然のバスツアー', icon: '🚌', color: '#7dd3fc', weight: 6, description: '仲間が伊香保へ出発！ 残り1人なら、離脱した仲間がお帰り。' },
  { id: 'key', scene: 'key', label: 'KPAL室の鍵', icon: '🗝️', color: '#6ee7b7', weight: 10, description: '扉の向こうでひと休み。戦闘中の味方全員のHPを24回復。' },
  { id: 'mochi', scene: 'mochi', label: 'おもち大暴走', icon: '🍡', color: '#fda4af', weight: 6, description: 'ぺったん！ おもちが飛び散り、味方全員に12ダメージ。' },
] as const

export type GachaReward = typeof GACHA_REWARDS[number]
export type GachaPhase = 'idle' | 'spinning' | 'dropping' | 'reveal'
export type KpalMode = 'quiz' | 'entering' | 'ready' | 'spinning' | 'event' | 'leaving'
export type GachaSound = 'gacha-turn' | 'gacha-drop' | 'gacha-open' | 'gacha-jackpot' | 'kpal-impact' | 'kpal-camera' | 'kpal-bus' | 'kpal-key' | 'kpal-mochi' | 'kpal-mendako' | 'kpal-zazen' | 'kpal-crane'
export type GachaEnemy = { hp: number; maxHp: number }
export type GachaAlly = { name: string; hp: number; maxHp: number; abducted?: boolean; busHp?: number }
export type BusTrip = { mode: 'depart' | 'return' | 'pass'; target: number }

export function drawGacha(random: () => number = Math.random): GachaReward {
  const total = GACHA_REWARDS.reduce((sum, reward) => sum + reward.weight, 0)
  const roll = random() * total
  let threshold = 0
  return GACHA_REWARDS.find(reward => { threshold += reward.weight; return roll < threshold }) ?? GACHA_REWARDS[GACHA_REWARDS.length - 1]
}

export function nextKpalAlly(allies: readonly GachaAlly[], current: number, includeCurrent = false) {
  return Array.from({ length: allies.length }, (_, i) => (current + i + (includeCurrent ? 0 : 1)) % allies.length)
    .find(index => allies[index].hp > 0 && !allies[index].abducted) ?? current
}

export function craneTarget(allies: readonly GachaAlly[], random: () => number = Math.random) {
  const candidates = allies.flatMap((ally, index) => ally.hp > 0 && !ally.abducted ? [index] : [])
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))] ?? -1
}

export function busTarget(allies: readonly GachaAlly[], random: () => number = Math.random) {
  return planBusTrip(allies, random).target
}

export function planBusTrip(allies: readonly GachaAlly[], random: () => number = Math.random): BusTrip {
  if (allies.filter(ally => ally.hp > 0 && !ally.abducted).length <= 1) {
    const target = allies.findIndex(ally => ally.abducted)
    return { mode: target >= 0 ? 'return' : 'pass', target }
  }
  const candidates = allies.flatMap((ally, index) => ally.hp > 0 && !ally.abducted && ['りゅうりゅうくん', 'すけっと'].includes(ally.name) ? [index] : [])
  const target = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))] ?? -1
  return { mode: target >= 0 ? 'depart' : 'pass', target }
}

export function applyGachaReward<T extends GachaAlly>(reward: GachaReward, state: {
  allies: T[]; enemy: GachaEnemy; active: number; gauge: number; stunned: boolean
}, options: { target?: number; riddleCorrect?: boolean } = {}) {
  if (reward.id === 'riddle' && options.riddleCorrect === undefined) throw new Error('A riddle must be answered before its effect resolves')
  const active = nextKpalAlly(state.allies, state.active, true)
  const trip = reward.id === 'bus' ? planBusTrip(state.allies) : null
  const requestedTarget = options.target
  const target = trip ? requestedTarget ?? trip.target : reward.id === 'crane'
    ? requestedTarget !== undefined && state.allies[requestedTarget]?.hp > 0 && !state.allies[requestedTarget].abducted ? requestedTarget : craneTarget(state.allies)
    : active
  const returned = state.allies.flatMap((ally, index) => trip?.mode === 'return' && ally.abducted ? [index] : [])
  const restored = state.allies.map((ally, index) => returned.includes(index)
    ? Math.max(1, Math.min(ally.maxHp, ally.busHp ?? ally.maxHp))
    : ally.hp > 0 && !ally.abducted
      ? Math.min(ally.maxHp - ally.hp, reward.id === 'key' ? 24 : reward.id === 'orange' && index === active ? 16 : 0) : 0)
  const taken = state.allies.map((ally, index) => ally.hp <= 0 || ally.abducted ? 0 : Math.min(ally.hp,
    reward.id === 'mochi' ? 12 : reward.id === 'mendako' ? 10 : reward.id === 'crane' && index === target ? 18 : reward.id === 'snail' && index === active ? 26
      : reward.id === 'riddle' && !options.riddleCorrect && index === active ? 12
        : trip?.mode === 'depart' && index === target && ['りゅうりゅうくん', 'すけっと'].includes(ally.name) ? ally.hp : 0))
  const allies = state.allies.map((ally, index) => ({ ...ally,
    hp: ally.hp + restored[index] - taken[index],
    abducted: !!ally.abducted && !returned.includes(index) || trip?.mode === 'depart' && index === target && taken[index] > 0,
    busHp: returned.includes(index) ? undefined : trip?.mode === 'depart' && taken[index] > 0 ? ally.hp : ally.busHp,
  }))
  const damage = reward.id === 'strawberry' ? 22 : reward.id === 'riddle' && options.riddleCorrect ? 30 : 0
  const enemyRestored = state.enemy.hp > 0 ? Math.max(0, Math.min(state.enemy.maxHp - state.enemy.hp, reward.id === 'zazen' ? 24 : 0)) : 0
  return { allies, damage, taken, restored, enemyRestored, enemyHp: state.enemy.hp + enemyRestored, target, returned, busMode: trip?.mode,
    gauge: Math.min(100, state.gauge + (reward.id === 'grape' ? 35 : 0)),
    stunned: state.stunned || reward.id === 'camera',
    defeated: allies.every(ally => ally.hp <= 0 || ally.abducted),
  }
}

// The flash expires with the next ordinary question, including a correct answer.
// Capsule hazards and the separate riddle are never treated as Ellie's counterattack.
export function kpalQuizCounter(correct: boolean, stunned: boolean, damage: number) {
  return { damage: correct || stunned ? 0 : damage, stunned: false, blocked: !correct && stunned }
}

export const KPAL_RIDDLES = [
  { id: 'pan', question: 'パンはパンでも、食べられないパンは？', choices: ['フライパン', '食パン', 'あんパン', 'メロンパン'], answer: 'フライパン', explanation: 'フライパンは料理に使う道具。食べるパンではないね！' },
  { id: 'dolphin', question: '名前を逆から読むと「かるい」になる動物は？', choices: ['イルカ', 'カエル', 'ウサギ', 'キリン'], answer: 'イルカ', explanation: '「い・る・か」を逆から読むと「か・る・い」！' },
  { id: 'candle', question: '火をつけて使うほど、背が低くなるものは？', choices: ['ろうそく', '電球', '鏡', '時計'], answer: 'ろうそく', explanation: 'ろうが溶けるので、使うほど短くなるよ。' },
  { id: 'umbrella', question: '雨の日に開いて、使い終わると閉じる。頭の上の屋根は？', choices: ['傘', 'くつ', '手袋', 'かばん'], answer: '傘', explanation: '持ち歩ける小さな屋根。雨から守ってくれる傘だね！' },
  { id: 'chair', question: '足が4本あって、背中もあるのに歩かない。座れるものは？', choices: ['いす', 'ねこ', 'バス', 'はしご'], answer: 'いす', explanation: 'いすには脚と背もたれがあるけれど、自分では歩かないよ。' },
  { id: 'towel', question: '人をふくほど、自分はぬれていくものは？', choices: ['タオル', 'せっけん', 'ドライヤー', '鏡'], answer: 'タオル', explanation: '水を吸い取ってくれるので、タオルのほうがぬれるんだね。' },
] as const
export type KpalRiddle = { id: string; question: string; choices: readonly string[]; answer: string; explanation: string }
export function drawRiddle(previousId?: string, random: () => number = Math.random): KpalRiddle {
  const candidates = KPAL_RIDDLES.filter(riddle => riddle.id !== previousId)
  const selected = candidates[Math.floor(random() * candidates.length)] ?? candidates[0]
  const choices: string[] = [...selected.choices]
  for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]] }
  return { ...selected, choices }
}
