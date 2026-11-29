import { PAST_SMOKE_IDS, type PastSmokeId } from './pastSmokeRules.ts'
import { formationUnlocked, normalizeFormation, type PartyId } from './partyRules.ts'

export type PastMapId = 'outdoor' | 'indoor'
export const PAST_STOP_IDS = ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI', 'PAST-INTERNAL', 'PAST-EXTERNAL', 'PAST-PUBLICITY', 'PAST-DRAGON'] as const
export type PastStopId = typeof PAST_STOP_IDS[number]
export const PAST_DEPARTMENTS: readonly PastStopId[] = ['PAST-INTERNAL', 'PAST-EXTERNAL', 'PAST-PUBLICITY']
// Visual darkness and music share the unique first-clear count, regardless of order.
export function pastCorruptionLevel(progress: Pick<PastProgress, 'cleared'>): number {
  return PAST_DEPARTMENTS.filter(id => progress.cleared.includes(id)).length
}
export interface PastProgress {
  cleared: PastStopId[]; activeMap: PastMapId; entranceSeen?: true
  smokeCleared?: PastSmokeId[]
  oniRecruitment?: 'conversation' | 'joined'
  formation?: PartyId[]
  formationTutorialSeen?: true
  timeHoleStage?: 'farewell' | 'ready' | 'minigame'
  dragonGateReturn?: 'warning' | 'gate' | 'arrived'
  outdoorAfterOniSeen?: true
}
export const emptyPastProgress = (): PastProgress => ({ cleared: [], activeMap: 'outdoor' })

// Already-visited gates remain open for saves from before the smoke encounter.
export function purifiedSmokeIds(progress: PastProgress): readonly PastSmokeId[] {
  return progress.cleared.includes('PAST-GATE') ? PAST_SMOKE_IDS : PAST_SMOKE_IDS.filter(id => progress.smokeCleared?.includes(id))
}
export function pastSmokeComplete(progress: PastProgress): boolean { return purifiedSmokeIds(progress).length === PAST_SMOKE_IDS.length }
export function clearPastSmoke(progress: PastProgress, id: PastSmokeId): PastProgress {
  if (progress.activeMap !== 'outdoor' || !PAST_SMOKE_IDS.includes(id) || purifiedSmokeIds(progress).includes(id)) return progress
  return { ...progress, smokeCleared: PAST_SMOKE_IDS.filter(key => key === id || progress.smokeCleared?.includes(key)) }
}

export interface PastStop {
  id: PastStopId; name: string; map: PastMapId; x: number; y: number; w: number; h: number
  baseId?: string; description: string; reward: string; icon: string
}
export const PAST_STOPS: readonly PastStop[] = [
  { id: 'PAST-GATE', name: '入り口', map: 'outdoor', x: 89, y: 33, w: 8, h: 6, icon: '🚩',
    description: '準備中の文化祭の入り口。ここがいつ、どこの祭りなのか、実行委員と確かめよう。', reward: '本部テントに挑戦できるようになった！' },
  { id: 'PAST-HQ', name: '本部テント', map: 'outdoor', baseId: 'D1', x: 89, y: 40, w: 8, h: 11, icon: '⛺',
    description: '看板の文字が薄れ、準備の記憶が消えている。本部の実行委員と、異変の手がかりを整理しよう。', reward: '過去の1号館1階が開放された！エントランスで、案内担当の本部メンバーに会おう。' },
  { id: 'PAST-ENTRANCE', name: '本部・案内担当', map: 'indoor', x: 21, y: 76, w: 12, h: 12, icon: '📋',
    description: '本部テントとは別の、校舎の案内を担当する本部メンバー。消えかけた道案内の記憶を、クイズとリズムで取り戻そう。', reward: '学友会への道が開いた！左上の階段から学友会室へ向かおう。' },
  { id: 'PAST-ONI', name: '学友会室', map: 'indoor', baseId: 'STAIRS', x: 4, y: 18, w: 7, h: 13, icon: '↗',
    description: '学友会室は、この階段の先。廊下と階段を進み、祭りの異変について話を聞きに行こう。', reward: '学友会の鬼が仲間になった！屋外に内部・外部部門、エントランスに広報部門のブースが現れた。' },
  { id: 'PAST-INTERNAL', name: '内部部門', map: 'outdoor', baseId: 'A6', x: 46, y: 16, w: 7.5, h: 15, icon: '🍳',
    description: '出展団体の注文と準備を支える内部部門。みんなの声とリズムを合わせ、出展団体のために準備する喜びを取り戻そう。', reward: '「出展団体を支える喜び」がスタンプ帳に刻まれた。' },
  { id: 'PAST-EXTERNAL', name: '外部部門', map: 'outdoor', baseId: 'C4', x: 56, y: 68, w: 8, h: 13, icon: '🎵',
    description: 'ゲストと舞台を支える外部部門。召喚されたスターの音波を、光の輪に合わせて回避！みんなで舞台を成功させる思いを取り戻そう。', reward: '「仲間と音を合わせる力」がスタンプ帳に刻まれた。' },
  { id: 'PAST-PUBLICITY', name: '広報部門', map: 'indoor', baseId: 'YANASE-LOBBY', x: 8, y: 42, w: 9, h: 17, icon: '🖌️',
    description: 'エントランスの広報部門。消えかけた言葉を確かめ、紫祭をまだ知らない人に届けよう。', reward: '「誰かへ思いを伝える気持ち」がスタンプ帳に刻まれた。' },
  { id: 'PAST-DRAGON', name: '大行列ドラゴン', map: 'indoor', baseId: 'R-love', x: 18, y: 58, w: 14, h: 12, icon: '🐉',
    description: '三つの部門の思いが集まった。エントランスで子どもを守る大行列ドラゴンに、祭りを救うために来たことを伝えよう。', reward: '大行列ドラゴンと分かり合えた！未来へ宛てた手紙と、「祭りを未来へつなぐ願い」を受け取った。' },
]

export function pastMapUnlocked(map: PastMapId, progress: PastProgress): boolean {
  return map === 'outdoor' || progress.cleared.includes('PAST-HQ')
}
export function pastLockReason(id: PastStopId, progress: PastProgress): string | null {
  const has = (key: PastStopId) => progress.cleared.includes(key)
  if (!pastSmokeComplete(progress)) return `まず屋外の黒煙溜まりを3か所浄化しよう。（${purifiedSmokeIds(progress).length}/3）`
  if (id === 'PAST-GATE') return null
  if (!has('PAST-GATE')) return 'まずは入り口をクリアしよう。'
  if (id === 'PAST-HQ') return null
  if (!has('PAST-HQ')) return '本部テントをクリアして、室内への道を開こう。'
  if (id === 'PAST-ENTRANCE') return null
  if (!has('PAST-ENTRANCE')) return 'エントランスの本部・案内担当との戦闘に勝利しよう。'
  if (id === 'PAST-ONI') return null
  if (!has('PAST-ONI')) return 'エントランスから学友会に挑み、勝利しよう。'
  if (id === 'PAST-DRAGON' && !PAST_DEPARTMENTS.every(has)) return '内部・外部・広報の全部門をクリアしよう。'
  return null
}
export function pastStopVisible(id: PastStopId, progress: PastProgress): boolean {
  if (id === 'PAST-GATE' || id === 'PAST-HQ') return true
  if (id === 'PAST-ENTRANCE' || id === 'PAST-ONI') return pastMapUnlocked('indoor', progress)
  if (id === 'PAST-DRAGON') return pastLockReason(id, progress) === null
  return progress.cleared.includes('PAST-ONI')
}
export function clearPastStop(progress: PastProgress, id: PastStopId): PastProgress {
  const stop = PAST_STOPS.find(stop => stop.id === id)
  if (!stop || stop.map !== progress.activeMap || pastLockReason(id, progress) || progress.cleared.includes(id)) return progress
  return { ...progress, cleared: [...progress.cleared, id], ...(id === 'PAST-DRAGON' ? { dragonGateReturn: 'warning' as const } : {}), ...(id === 'PAST-ONI' ? { oniRecruitment: 'conversation' as const } : {}) }
}
export function pastRoster(progress: PastProgress): PartyId[] {
  return ['ryu', 'A10', 'C4', ...(progress.cleared.includes('PAST-ONI') && progress.oniRecruitment !== 'conversation' ? ['PAST-ONI' as const] : [])]
}
export function completeOniRecruitment(progress: PastProgress): PastProgress {
  return progress.cleared.includes('PAST-ONI') && progress.oniRecruitment === 'conversation'
    ? { ...progress, oniRecruitment: 'joined' } : progress
}
export function savePastFormation(progress: PastProgress, formation: readonly PartyId[]): PastProgress {
  const roster = pastRoster(progress)
  if (!formationUnlocked(roster)) return progress
  return { ...progress, formation: normalizeFormation(formation, roster), formationTutorialSeen: true }
}
export function movePastMap(progress: PastProgress, map: PastMapId): PastProgress {
  return pastMapUnlocked(map, progress) ? { ...progress, activeMap: map,
    ...(map === 'outdoor' && progress.cleared.includes('PAST-ONI') ? { outdoorAfterOniSeen: true as const } : {}) } : progress
}
// 初期の屋外訪問ではなく、部門が現れた後の屋外訪問を記録する。
export function needsPastOutdoorGuide(progress: PastProgress): boolean {
  return progress.activeMap === 'indoor' && progress.cleared.includes('PAST-PUBLICITY')
    && !progress.outdoorAfterOniSeen
    && !progress.cleared.some(id => id === 'PAST-INTERNAL' || id === 'PAST-EXTERNAL')
}
export function needsPastEntranceGuide(progress: PastProgress): boolean {
  return progress.activeMap === 'indoor' && pastMapUnlocked('indoor', progress)
    && !progress.entranceSeen && !progress.cleared.includes('PAST-ONI')
}
export function completePastEntranceGuide(progress: PastProgress): PastProgress {
  return needsPastEntranceGuide(progress) ? { ...progress, entranceSeen: true } : progress
}
export function nextPastStop(progress: PastProgress): PastStop | undefined {
  if (progress.cleared.includes('PAST-DRAGON') && progress.dragonGateReturn !== 'arrived') return PAST_STOPS.find(stop => stop.id === 'PAST-GATE')
  const pending = PAST_STOPS.filter(stop => !progress.cleared.includes(stop.id) && !pastLockReason(stop.id, progress))
  return pending.find(stop => stop.map === progress.activeMap) ?? pending[0]
}

// 未知ID・先取りクリア・屋内への不正な移動は保存復元時にも取り除く。
export function readPastProgress(value: unknown): PastProgress {
  const progress = emptyPastProgress()
  if (!value || typeof value !== 'object') return progress
  const data = value as { smokeCleared?: unknown; timeHoleStage?: unknown; dragonGateReturn?: unknown; cleared?: unknown; activeMap?: unknown; entranceSeen?: unknown; oniRecruitment?: unknown; formation?: unknown; formationTutorialSeen?: unknown; outdoorAfterOniSeen?: unknown }
  if (Array.isArray(data.smokeCleared)) progress.smokeCleared = PAST_SMOKE_IDS.filter(id => (data.smokeCleared as unknown[]).includes(id))
  // Only legacy saves without the new field can grandfather an already cleared gate.
  const legacyGate = data.smokeCleared === undefined && Array.isArray(data.cleared) && data.cleared.includes('PAST-GATE')
  if (legacyGate) progress.cleared.push('PAST-GATE')
  if (Array.isArray(data.cleared)) {
    for (const id of PAST_STOP_IDS) {
      // 学友会まで進んだ旧セーブは、新設戦闘を補完して進行を維持する。
      if (id === 'PAST-ENTRANCE' && data.cleared.includes('PAST-ONI') && !pastLockReason(id, progress)) progress.cleared.push(id)
      if (!progress.cleared.includes(id) && data.cleared.includes(id) && !pastLockReason(id, progress)) progress.cleared.push(id)
    }
  }
  if (progress.cleared.includes('PAST-DRAGON')) progress.dragonGateReturn = data.dragonGateReturn === 'gate' || data.dragonGateReturn === 'arrived' ? data.dragonGateReturn : 'warning'
  if (progress.dragonGateReturn === 'arrived') progress.timeHoleStage = data.timeHoleStage === 'farewell' || data.timeHoleStage === 'minigame' ? data.timeHoleStage : 'ready'
  if (data.activeMap === 'indoor' && pastMapUnlocked('indoor', progress)) progress.activeMap = 'indoor'
  if (data.entranceSeen === true && pastMapUnlocked('indoor', progress)) progress.entranceSeen = true
  if (progress.cleared.includes('PAST-ONI')) {
    if (data.outdoorAfterOniSeen === true || progress.activeMap === 'outdoor'
      || progress.cleared.some(id => id === 'PAST-INTERNAL' || id === 'PAST-EXTERNAL')) progress.outdoorAfterOniSeen = true
    // Older saves already recruited the oni; only the new formation tutorial is pending.
    if (data.oniRecruitment === 'conversation' || data.oniRecruitment === 'joined') progress.oniRecruitment = data.oniRecruitment
    const roster = pastRoster(progress)
    if (formationUnlocked(roster)) {
      if (Array.isArray(data.formation)) progress.formation = normalizeFormation(data.formation, roster)
      if (data.formationTutorialSeen === true) progress.formationTutorialSeen = true
    }
  }
  return progress
}
