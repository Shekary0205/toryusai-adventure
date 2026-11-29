import { boothCompanionId, readRecruited, type BoothRecruitment, type NormalCompanionId } from './boothRecruitmentRules.ts'
import { formationUnlocked, normalizeFormation, type PartyId } from './partyRules.ts'
import { readPastProgress, type PastProgress } from './pastStoryProgress.ts'
// 現代編の条件はマップ・詳細・次の目的で共有する。
export interface StoryRoom { id: string; map: string; role: string; listOnly?: boolean }
export type IndoorEntryStep = 'chapter' | 'arrival' | 'tutorial' | 'guide'
export type PastEntryStep = 'chapter' | 'arrival' | 'map'
export type StoryMapId = 'outdoor' | 'indoor' | 'indoor2' | 'cafeteria' | 'building8' | 'building10'
export interface StoryProgress { cleared: string[]; stars: Record<string, number>; activeMap?: StoryMapId; endingSeen?: boolean; indoorKpalInvitationSeen?: boolean; indoorEntry?: IndoorEntryStep; pastEntry?: PastEntryStep; pastProgress?: PastProgress; recruited?: NormalCompanionId[]; formation?: PartyId[]; formationTutorialSeen?: true; pendingRecruitment?: BoothRecruitment }
export const FIRST_INDOOR_BATTLE = 'CAT'
export const KPAL_REQUIRED_INDOOR_WINS = 3
export const MAGIC_REQUIRED_POST_KPAL_WINS = 2
export const CAFETERIA_BOOTHS = ['ATARIBA', 'VSC', 'CONCEPT-CAFE'] as const
export const SAVE_KEY = 'ryuryu-adventure-story-v1'
export const STORY_STOPS = ['A6', 'A10', 'C4', 'B2', 'KPAL-INDOOR', 'MAGIC'] as const
const OUTDOOR_EVENTS = new Set(['A10', 'C4', 'B2'])

// 各段階で、次の必要数より多くの選択肢を用意する。
// 屋外はA6の1個目から開始。室内は学友会クリア後、0個から開始する。
export const NORMAL_UNLOCK_WAVES = [
  { counter: 'normal', at: 1, ids: ['A2', 'A4', 'A7', 'C1'] },
  { counter: 'normal', at: 3, ids: ['A3', 'C2', 'C3'] },
  { counter: 'normal', at: 6, ids: ['A8', 'A5', 'A9'] },
  { counter: 'normal', at: 9, ids: ['A1', 'B1', 'D4'] },
  { counter: 'normal', at: 12, ids: ['D3', 'E1'] },
  { counter: 'indoor', at: 0, ids: ['CAT', 'CRAFT', 'POLICE', 'ATARIBA'] },
  { counter: 'indoor', at: 2, ids: ['YANASE-LOBBY', 'POLA', 'LOCOMO', 'MENARD', 'VSC', 'CUTE-SHOP'] },
  { counter: 'indoor', at: 4, ids: ['R-love', 'SPONSOR', 'ADMISSIONS', 'CHILDCARE', 'AROMA', 'PHOTO', 'ATELIER', 'CHILD-HALL'] },
  { counter: 'indoor', at: 6, ids: ['RYU-STORE', 'SMASH', 'INFO', 'DRIVING', 'BEER', 'CONCEPT-CAFE'] },
  { counter: 'indoor', at: 8, ids: ['HAUNTED'] },
] satisfies { counter: 'normal' | 'indoor'; at: number; ids: string[] }[]

export function readProgress(raw: string | null, rooms: readonly StoryRoom[]): StoryProgress {
  const empty = { cleared: [], stars: {} }
  try {
    const data = JSON.parse(raw ?? 'null')
    if (!data || !Array.isArray(data.cleared)) return empty
    const ids = new Set(rooms.filter(r => r.role === 'stage').map(r => r.id))
    const cleared = [...new Set<string>(data.cleared.filter((id: unknown) => typeof id === 'string' && ids.has(id)))]
    const stars: Record<string, number> = {}
    for (const id of cleared) {
      const value = data.stars?.[id]
      if (Number.isInteger(value) && value >= 1 && value <= 3) stars[id] = value
    }
    const progress: StoryProgress = { cleared, stars }
    if (data.indoorKpalInvitationSeen === true) progress.indoorKpalInvitationSeen = true
    if (cleared.includes('B2') && !cleared.includes(FIRST_INDOOR_BATTLE)
      && ['chapter', 'arrival', 'tutorial', 'guide'].includes(data.indoorEntry)) {
      progress.indoorEntry = data.indoorEntry
    }
    // 旧セーブの公演クリア後にも、追加された過去編への扉を一度だけ案内する。
    if (cleared.includes('MAGIC')) {
      if (data.endingSeen === true) progress.endingSeen = true
      else progress.pastEntry = data.pastEntry === 'map' ? 'map' : data.pastEntry === 'arrival' ? 'arrival' : 'chapter'
      if (data.pastProgress !== undefined) progress.pastProgress = readPastProgress(data.pastProgress)
      delete progress.indoorEntry
    }
    // エンディング記録を復元してから、クリア後の会場も含めて検証する。
    if (typeof data.activeMap === 'string' && isMapUnlocked(data.activeMap, new Set(cleared), progress.endingSeen)) {
      progress.activeMap = data.activeMap as StoryMapId
    }
    const recruited = readRecruited(data.recruited).filter(id => cleared.some(booth => boothCompanionId(booth) === id))
    if (recruited.length) progress.recruited = recruited
    const pending = data.pendingRecruitment
    if (pending && typeof pending.boothId === 'string' && cleared.includes(pending.boothId)) {
      const companionId = boothCompanionId(pending.boothId)
      if (companionId && !recruited.includes(companionId)) progress.pendingRecruitment = {
        boothId: pending.boothId, companionId,
        ...(typeof pending.nextId === 'string' && ids.has(pending.nextId) ? { nextId: pending.nextId } : {}),
      }
    }
    const roster = storyRoster(progress)
    if (formationUnlocked(roster)) {
      if (Array.isArray(data.formation)) progress.formation = normalizeFormation(data.formation, roster)
      if (data.formationTutorialSeen === true) progress.formationTutorialSeen = true
    }
    return progress
  } catch { return empty }
}

export function storyRoster(progress: Pick<StoryProgress, 'cleared' | 'recruited' | 'pastProgress'>): PartyId[] {
  return [...new Set<PartyId>([
    'ryu', ...(['A10', 'C4'] as const).filter(id => progress.cleared.includes(id)),
    ...readRecruited(progress.recruited),
    ...(progress.pastProgress?.cleared.includes('PAST-ONI') && progress.pastProgress.oniRecruitment !== 'conversation' ? ['PAST-ONI' as const] : []),
  ])]
}

export function recordClear(rooms: readonly StoryRoom[], cleared: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(cleared)
  const room = rooms.find(r => r.id === id)
  if (cleared.has('KPAL-INDOOR') && room?.role === 'stage' && !room.listOnly
    && room.map !== 'outdoor' && id !== 'KPAL-INDOOR' && id !== 'MAGIC') next.delete(id)
  next.add(id)
  return next
}

export function stampCounts(rooms: readonly StoryRoom[], cleared: ReadonlySet<string>) {
  const won = rooms.filter(r => r.role === 'stage' && !r.listOnly && cleared.has(r.id))
  // KPAL以降にクリアした通常ブースは、保存配列でもKPALより後に保持する。
  const clearOrder = [...cleared]
  const kpalIndex = clearOrder.indexOf('KPAL-INDOOR')
  const afterKpal = new Set(kpalIndex < 0 ? [] : clearOrder.slice(kpalIndex + 1))
  return {
    postKpalBattles: won.filter(r => r.map !== 'outdoor' && r.id !== 'MAGIC' && r.id !== 'KPAL-INDOOR' && afterKpal.has(r.id)).length,
    normal: won.filter(r => r.map === 'outdoor' && !OUTDOOR_EVENTS.has(r.id)).length,
    indoor: won.filter(r => r.map !== 'outdoor' && r.id !== 'MAGIC').length,
    indoorBattles: won.filter(r => r.map !== 'outdoor' && r.id !== 'MAGIC' && r.id !== 'KPAL-INDOOR').length,
  }
}

// 次の会場を解放するときは、この判定に物語の条件を追加する。
export function isMapUnlocked(map: string, cleared: ReadonlySet<string>, endingSeen = false): boolean {
  return map === 'outdoor' || (map === 'indoor2' && cleared.has('B2'))
    || (map === 'cafeteria' && endingSeen && cleared.has('MAGIC'))
}

export function lockReasons(room: StoryRoom, rooms: readonly StoryRoom[], cleared: ReadonlySet<string>, endingSeen = false): string[] {
  if (room.role !== 'stage') return []
  if (!room.listOnly && !isMapUnlocked(room.map, cleared, endingSeen)) {
    return [room.map === 'indoor2'
      ? '学友会（B2）で勝利し、1号館2階への道を開こう'
      : room.map === 'cafeteria' ? 'ウツロを倒してストーリーをクリアすると、2号館2階へ移動できます'
      : 'この会場はまだ解放されていません。今後、物語に沿って順番に解放されます']
  }
  // クリア後の寄り道は、追加のスタンプ数に関係なく3ブースとも遊べる。
  if (room.map === 'cafeteria') return []
  // Apply the story prerequisite even to older saves that cleared later events first.
  if (['C4', 'B2', 'KPAL-INDOOR'].includes(room.id) && !cleared.has('A10')) {
    return ['もりプロ（A10）で勝利し、すけっとを仲間にしよう']
  }
  if (cleared.has(room.id)) return []
  if (room.id === 'A6') return []
  if (!cleared.has('A6')) return ['食品学研究室（A6）で勝利し、スタンプ帳を受け取ろう']
  // 一覧限定の企画は学友会の後に解放。物語の必要スタンプ数には加えない。
  if (room.listOnly) return cleared.has('B2') ? [] : ['学友会（B2）で勝利し、会場全体をめぐれるようになろう']
  const { normal, indoor, indoorBattles, postKpalBattles } = stampCounts(rooms, cleared)
  const reasons: string[] = []
  const wave = NORMAL_UNLOCK_WAVES.find(w => w.ids.includes(room.id))
  if (wave) {
    const count = wave.counter === 'normal' ? normal : indoor
    if (count < wave.at) reasons.push(`${wave.counter === 'normal' ? '屋外の通常' : '室内'}スタンプを計${wave.at}個集めよう（${count}/${wave.at}・あと${wave.at - count}個）`)
  }
  const needNormal = (need: number) => {
    if (normal < need) reasons.push(`屋外の通常スタンプを計${need}個集めよう（${normal}/${need}・あと${need - normal}個）`)
  }
  if (room.id === 'A10') needNormal(4)
  if (room.id === 'C4') {
    needNormal(6)
  }
  if (room.id === 'B2') {
    if (!cleared.has('C4')) reasons.push('屋外KPAL（C4）で勝利し、エリーちゃんを仲間にしよう')
    needNormal(8)
  }
  if (room.map !== 'outdoor' && !cleared.has('B2')) reasons.push('学友会（B2）で勝利し、室内への道を開こう')
  if (room.id === 'KPAL-INDOOR') {
    if (!cleared.has('C4')) reasons.push('エリーちゃんを仲間にしよう')
    if (indoorBattles < KPAL_REQUIRED_INDOOR_WINS) {
      reasons.push(`室内の別々の出展でバトルを${KPAL_REQUIRED_INDOOR_WINS}つクリアしよう（${indoorBattles}/${KPAL_REQUIRED_INDOOR_WINS}・あと${KPAL_REQUIRED_INDOOR_WINS - indoorBattles}つ）`)
    }
  }
  if (room.id === 'MAGIC') {
    if (!cleared.has('KPAL-INDOOR')) reasons.push('室内KPAL（205教室）のガチャでリボンを受け取ろう')
    if (postKpalBattles < MAGIC_REQUIRED_POST_KPAL_WINS) reasons.push(`KPALそうじゃないんだよな展の終了後、室内の別々のブースを${MAGIC_REQUIRED_POST_KPAL_WINS}つクリアしよう（${postKpalBattles}/${MAGIC_REQUIRED_POST_KPAL_WINS}・あと${MAGIC_REQUIRED_POST_KPAL_WINS - postKpalBattles}つ）`)
  }
  return reasons
}

export function nextDestination(rooms: readonly StoryRoom[], cleared: ReadonlySet<string>, endingSeen = false) {
  const available = rooms.filter(r => r.role === 'stage' && !cleared.has(r.id)
    && !lockReasons(r, rooms, cleared, endingSeen).length)
  if (endingSeen) {
    const cafeteria = CAFETERIA_BOOTHS.find(id => available.some(r => r.id === id))
    if (cafeteria) return cafeteria
  }
  // 室内編の最初は猫部。3つのバトルをクリアしたらKPALを優先する。
  if (['A10', 'C4', 'B2'].every(id => cleared.has(id)) && !cleared.has('KPAL-INDOOR')
    && stampCounts(rooms, cleared).indoorBattles < KPAL_REQUIRED_INDOOR_WINS
    && available.some(r => r.id === FIRST_INDOOR_BATTLE)) return FIRST_INDOOR_BATTLE
  // 解放された物語の節目を最優先。通常出展は最新の解放段階から案内する。
  const story = STORY_STOPS.find(id => available.some(r => r.id === id))
  if (story) return story
  for (const wave of [...NORMAL_UNLOCK_WAVES].reverse()) {
    const next = wave.ids.find(id => available.some(r => r.id === id))
    if (next) return next
  }
  if (available[0]) return available[0].id
  // 先回りで全ブースを訪問した場合も、未カウントの再挑戦先へ案内する。
  if (cleared.has('KPAL-INDOOR') && !cleared.has('MAGIC')) {
    const beforeKpal = [...cleared].slice(0, [...cleared].indexOf('KPAL-INDOOR'))
    return beforeKpal.find(id => rooms.some(r => r.id === id && r.role === 'stage'
      && !r.listOnly && r.map !== 'outdoor' && !lockReasons(r, rooms, cleared, endingSeen).length))
  }
  return undefined
}
