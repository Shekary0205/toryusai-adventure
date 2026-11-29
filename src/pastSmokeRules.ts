export const PAST_SMOKE_IDS = ['wind', 'pulse', 'memory'] as const
export type PastSmokeId = typeof PAST_SMOKE_IDS[number]
export type SmokeSound = 'sweep' | 'start' | 'hit' | 'perfect' | 'miss' | 'clear' | 'note'

export const PAST_SMOKES = [
  { id: 'wind', number: '01', name: '風の祓い', location: '西の小径', kanji: '風', color: '#86f0dc', rgb: '134, 240, 220', x: 20, y: 39,
    title: '一閃、風を起こせ。', description: '煙の中で光る核をなぞって、黒煙を切り払おう。',
    instruction: '光る核をスワイプ、またはタップ。3つの波、合計12個を払おう。', keyboard: 'キーボード：1〜4で光の核を選択', companion: 'ryu', line: '僕が風を起こすよ！ 光っているところを、一気に払おう！' },
  { id: 'pulse', number: '02', name: '響きの祓い', location: '中央広場', kanji: '響', color: '#ffd98c', rgb: '255, 217, 140', x: 53, y: 41,
    title: 'その一拍が、光になる。', description: '広がる光の輪を重ねて、黒煙の結界を打ち破ろう。',
    instruction: '広がる輪が金色の帯に重なったら「光を放つ」！ 4回成功で浄化。', keyboard: 'キーボード：Spaceで光を放つ', companion: 'suketto', line: 'あわてなくて大丈夫。輪が重なる、その瞬間に合わせよう！' },
  { id: 'memory', number: '03', name: '結びの祓い', location: '門前の小径', kanji: '結', color: '#d2b5ff', rgb: '210, 181, 255', x: 76, y: 63,
    title: '思いを結び、闇をほどけ。', description: '黒煙に隠された光の記憶を、同じ順番で結び直そう。',
    instruction: '光った順番を覚えて、4つの灯をタップ。3つの記憶を取り戻そう。', keyboard: 'キーボード：1〜4で灯を選択', companion: 'ellie', line: '（光の順番を覚えてね。ゆっくりで大丈夫。私もそばにいるよ。）' },
] as const
export const smokeDefinition = (id: PastSmokeId) => PAST_SMOKES.find(smoke => smoke.id === id)!
export const WIND_LAYOUTS = [
  [[25, 35], [64, 24], [73, 65], [36, 73]],
  [[31, 23], [73, 39], [54, 74], [22, 61]],
  [[22, 45], [49, 25], [76, 49], [51, 76]],
] as const
export const MEMORY_LIGHTS = [[50, 21], [78, 50], [50, 79], [22, 50]] as const
export const PULSE_PERIOD = 2400
export const PULSE_TARGET = .72
export const PULSE_WINDOW = .105
export function smokePulsePosition(elapsed: number): number { return (elapsed % PULSE_PERIOD) / PULSE_PERIOD }
export function smokePulseQuality(elapsed: number): 'perfect' | 'hit' | 'miss' {
  const distance = Math.abs(smokePulsePosition(elapsed) - PULSE_TARGET)
  return distance <= .045 ? 'perfect' : distance <= PULSE_WINDOW ? 'hit' : 'miss'
}
export type SmokePhase = 'ready' | 'playing' | 'showing' | 'cleared' | 'failed'
export interface SmokeGameState {
  id: PastSmokeId; phase: SmokePhase; elapsed: number; revealElapsed: number; hits: number
  round: number; input: number[]; removed: number[]; mistakes: number; lastPulse: number
  sequences: number[][]; feedback: string; serial: number; quality: SmokeSound
}
export function createSmokeGame(id: PastSmokeId, random = Math.random): SmokeGameState {
  const symbols = [0, 1, 2, 3]
  for (let i = symbols.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [symbols[i], symbols[j]] = [symbols[j], symbols[i]] }
  return { id, phase: 'ready', elapsed: 0, revealElapsed: 0, hits: 0, round: 0, input: [], removed: [], mistakes: 0, lastPulse: -1,
    sequences: [[0, 2, 1], [3, 1, 0, 2], [1, 3, 0, 2, 1]].map(sequence => sequence.map(i => symbols[i])),
    feedback: '', serial: 0, quality: 'start' }
}
export function startSmokeGame(state: SmokeGameState): SmokeGameState {
  return state.phase === 'ready' ? { ...state, phase: state.id === 'memory' ? 'showing' : 'playing', feedback: state.id === 'memory' ? '光る順番を覚えよう' : '光の力で、黒煙を払おう' } : state
}
export function smokeDuration(id: PastSmokeId) { return id === 'wind' ? 45000 : id === 'pulse' ? 40000 : 0 }
export function revealedSmokeLight(state: SmokeGameState): number | null {
  if (state.phase !== 'showing') return null
  const t = state.revealElapsed - 700
  const index = Math.floor(t / 900)
  return t >= 0 && t % 900 < 580 ? state.sequences[state.round][index] ?? null : null
}
export function advanceSmokeGame(state: SmokeGameState, delta: number): SmokeGameState {
  if (state.phase !== 'playing' && state.phase !== 'showing') return state
  const elapsed = state.elapsed + Math.max(0, delta)
  if (state.phase === 'showing') {
    const revealElapsed = state.revealElapsed + Math.max(0, delta)
    return { ...state, elapsed, revealElapsed, ...(revealElapsed >= 700 + state.sequences[state.round].length * 900
      ? { phase: 'playing' as const, feedback: 'あなたの番。光った順番に結ぼう' } : {}) }
  }
  if (smokeDuration(state.id) && elapsed >= smokeDuration(state.id)) return { ...state, elapsed, phase: 'failed', feedback: 'あと少し！ 深呼吸して、もう一度。' }
  return { ...state, elapsed }
}
export function strikeSmoke(state: SmokeGameState, target = 0): SmokeGameState {
  if (state.phase !== 'playing') return state
  let next = { ...state, serial: state.serial + 1, quality: 'hit' as SmokeSound }
  if (state.id === 'wind') {
    if (!Number.isInteger(target) || target < 0 || target > 3 || state.removed.includes(target)) return state
    const removed = [...state.removed, target]
    next = { ...next, hits: state.hits + 1, removed, feedback: removed.length === 4 ? '風が通った！ 次の黒煙を払おう' : '一閃！ 光が戻ってきた' }
    if (removed.length === 4 && state.round < 2) next = { ...next, round: state.round + 1, removed: [] }
    if (next.hits === 12) next.phase = 'cleared'
  } else if (state.id === 'pulse') {
    const cycle = Math.floor(state.elapsed / PULSE_PERIOD)
    if (state.lastPulse === cycle) return state
    const quality = smokePulseQuality(state.elapsed)
    next = { ...next, lastPulse: cycle, quality, hits: state.hits + (quality === 'miss' ? 0 : 1),
      feedback: quality === 'perfect' ? 'ぴったり！ 光が共鳴した' : quality === 'hit' ? '成功！ 結界がほどけていく' : 'もう少し。次の輪で合わせよう！' }
    if (next.hits === 4) next.phase = 'cleared'
  } else {
    if (!Number.isInteger(target) || target < 0 || target > 3) return state
    if (target !== state.sequences[state.round][state.input.length]) {
      const mistakes = state.mistakes + 1
      return { ...next, mistakes, quality: 'miss', input: [], revealElapsed: 0, phase: mistakes >= 3 ? 'failed' : 'showing', feedback: mistakes >= 3 ? 'もう一度、光のつながりを探そう。' : '大丈夫。もう一度、順番を見てみよう' }
    }
    const input = [...state.input, target]
    next = { ...next, input, feedback: 'その光で合っているよ！' }
    if (input.length === state.sequences[state.round].length) {
      next = { ...next, hits: state.hits + input.length, quality: 'perfect', feedback: '記憶がつながった！' }
      if (state.round === 2) next.phase = 'cleared'
      else next = { ...next, round: state.round + 1, input: [], revealElapsed: 0, phase: 'showing' }
    }
  }
  return next.phase === 'cleared' ? { ...next, quality: 'clear', feedback: '黒煙の浄化に成功！' } : next
}
export function replaySmokeMemory(state: SmokeGameState): SmokeGameState {
  return state.id === 'memory' && state.phase === 'playing' ? { ...state, phase: 'showing', revealElapsed: 0, input: [], feedback: 'もう一度、光る順番を覚えよう' } : state
}
export function smokePurity(state: SmokeGameState) { return state.hits / (state.id === 'pulse' ? 4 : 12) }
