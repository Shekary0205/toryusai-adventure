import type { StoryProgress } from './storyProgress'
import type { PastProgress, PastStopId } from './pastStoryProgress'

export type DeveloperDestination = 'A10' | 'C4' | 'B2' | 'indoor-entry' | 'indoor-third-battle' | 'KPAL-INDOOR' | 'MAGIC' | 'magic-finale' | 'past-entry' | 'past-smoke' | 'past-tako-before' | 'past-oni-last-hit' | 'past-dragon-after' | PastStopId

const PAST_DEVELOPER_PROGRESS: Record<PastStopId, PastProgress> = {
  'PAST-GATE': { cleared: [], activeMap: 'outdoor', smokeCleared: ['wind', 'pulse', 'memory'] },
  'PAST-HQ': { cleared: ['PAST-GATE'], activeMap: 'outdoor' },
  'PAST-ENTRANCE': { cleared: ['PAST-GATE', 'PAST-HQ'], activeMap: 'indoor', entranceSeen: true },
  'PAST-ONI': { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE'], activeMap: 'indoor', entranceSeen: true },
  'PAST-INTERNAL': { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI'], activeMap: 'outdoor', entranceSeen: true, oniRecruitment: 'joined', formationTutorialSeen: true, outdoorAfterOniSeen: true },
  'PAST-EXTERNAL': { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI'], activeMap: 'outdoor', entranceSeen: true, oniRecruitment: 'joined', formationTutorialSeen: true, outdoorAfterOniSeen: true },
  'PAST-PUBLICITY': { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI'], activeMap: 'indoor', entranceSeen: true, oniRecruitment: 'joined', formationTutorialSeen: true },
  'PAST-DRAGON': { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI', 'PAST-INTERNAL', 'PAST-EXTERNAL', 'PAST-PUBLICITY'], activeMap: 'indoor', entranceSeen: true, oniRecruitment: 'joined', formationTutorialSeen: true, outdoorAfterOniSeen: true },
}

// 通常プレイで到達できる順番で、対象の戦闘直前まで進める。
export function developerProgress(destination: DeveloperDestination): StoryProgress {
  if (destination === 'past-smoke') return { ...developerProgress('past-entry'), pastEntry: 'map', pastProgress: { cleared: [], activeMap: 'outdoor' } }
  if (destination === 'magic-finale') return developerProgress('MAGIC')
  if (destination === 'past-dragon-after') {
    const progress = developerProgress('PAST-DRAGON')
    return { ...progress, pastProgress: { ...progress.pastProgress!,
      cleared: [...progress.pastProgress!.cleared, 'PAST-DRAGON'], dragonGateReturn: 'warning' } }
  }
  if (destination === 'past-tako-before' || destination === 'past-oni-last-hit') return developerProgress('PAST-ONI')
  if (destination.startsWith('PAST-')) {
    const progress = developerProgress('past-entry')
    return { ...progress, pastEntry: 'map', pastProgress: PAST_DEVELOPER_PROGRESS[destination as PastStopId] }
  }
  if (destination === 'past-entry') {
    const progress = developerProgress('MAGIC')
    return { ...progress, cleared: [...progress.cleared, 'MAGIC'], pastEntry: 'chapter' }
  }
  const cleared = ['A6', 'A2', 'A4', 'A7']
  if (destination !== 'A10') cleared.push('A10', 'C1', 'A3')
  if (destination !== 'A10' && destination !== 'C4') cleared.push('C4', 'C2', 'C3')
  if (['indoor-third-battle', 'KPAL-INDOOR', 'MAGIC'].includes(destination)) cleared.push('B2')
  if (destination === 'indoor-third-battle' || destination === 'KPAL-INDOOR' || destination === 'MAGIC') cleared.push('CAT', 'CRAFT')
  if (destination === 'KPAL-INDOOR' || destination === 'MAGIC') cleared.push('LOCOMO')
  if (destination === 'MAGIC') cleared.push('KPAL-INDOOR', 'CUTE-SHOP', 'PHOTO', 'ATELIER')
  // 室内編スキップは勝利後の会話から開始し、B2のスタンプは会話終了時に付与する。
  return { cleared, stars: Object.fromEntries(cleared.map(id => [id, 3])) }
}
