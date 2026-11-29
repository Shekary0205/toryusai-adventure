import { BOOTH_CHARACTER_ALIASES } from './boothCharacters.ts'

// 物語の主要戦闘と、すでに同行しているストアの主人公は抽選しない。
// もりプロ・屋外KPAL・過去の鬼の確定加入は、それぞれの物語で扱う。
export const NORMAL_COMPANION_IDS = [
  'A1', 'A2', 'A3', 'A4', 'A5', 'A7', 'A8', 'A9', 'B1', 'C1', 'C2', 'C3', 'D3', 'D4', 'E1',
  'CAT', 'CRAFT', 'POLICE', 'ATARIBA', 'DRIVING', 'POLA', 'LOCOMO', 'MENARD', 'VSC', 'CUTE-SHOP',
  'R-love', 'SPONSOR', 'ADMISSIONS', 'CHILDCARE', 'AROMA', 'PHOTO', 'ATELIER', 'CHILD-HALL',
  'SMASH', 'BEER', 'CONCEPT-CAFE', 'HAUNTED', 'PLAY', 'INFO', 'ENNICH', 'MUSIC', 'POMP', 'BINGO', 'RB',
] as const
export type NormalCompanionId = typeof NORMAL_COMPANION_IDS[number]
export const BOOTH_RECRUITMENT_CHANCE = 0.25
export interface BoothRecruitment { boothId: string; companionId: NormalCompanionId; nextId?: string }

export function boothCompanionId(boothId: string): NormalCompanionId | undefined {
  const id = BOOTH_CHARACTER_ALIASES[boothId] ?? boothId
  return NORMAL_COMPANION_IDS.find(candidate => candidate === id)
}

// 勝利ごとに一度だけ抽選する。未加入なら再戦も対象。同一キャラの別会場では重複させない。
export function rollBoothRecruitment(boothId: string, won: boolean, recruited: readonly string[], random = Math.random): NormalCompanionId | undefined {
  const id = boothCompanionId(boothId)
  if (!won || !id || recruited.includes(id)) return undefined
  return random() < BOOTH_RECRUITMENT_CHANCE ? id : undefined
}

export function readRecruited(value: unknown): NormalCompanionId[] {
  return Array.isArray(value) ? [...new Set(value.flatMap(id => typeof id === 'string' ? boothCompanionId(id) ?? [] : []))] : []
}
