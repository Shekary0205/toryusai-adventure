export const SEASONING_DURATION = 9000
export const SEASONING_SHAKE_TARGET = 24

// Flavour is cosmetic: every choice has the same difficulty and battle power.
export const SEASONINGS = [
  { id: 'cheese', name: 'チーズ', note: 'こくうま、まろやか', color: '#f5bc43', speck: '#c28116', mark: 'CHEESE' },
  { id: 'nori', name: 'のりしお', note: 'ふわっと、磯の香り', color: '#9dbc72', speck: '#3e6a3d', mark: 'NORI SALT' },
  { id: 'bbq', name: 'バーベキュー', note: '香ばしさ、いっぱい', color: '#e7956b', speck: '#a94425', mark: 'BBQ' },
] as const
export type Seasoning = typeof SEASONINGS[number]

export function seasoningResult(shakes: number) {
  const safeShakes = Number.isFinite(shakes) ? Math.max(0, Math.floor(shakes)) : 0
  const coverage = Math.min(1, safeShakes / SEASONING_SHAKE_TARGET)
  const grade = coverage === 1 ? 'perfect' : coverage >= .75 ? 'good' : coverage >= .4 ? 'nice' : 'try'
  return {
    coverage: Math.round(coverage * 100),
    damage: 12 + Math.round(32 * coverage),
    grade,
    label: grade === 'perfect' ? 'むらなく、できた！' : grade === 'good' ? 'おいしく、できた！' : grade === 'nice' ? 'いい香りになったね！' : '仕上げは、すけっとにおまかせ！',
    english: grade === 'perfect' ? 'PERFECT BLEND!' : grade === 'good' ? 'GREAT SHAKE!' : grade === 'nice' ? 'NICE SHAKE!' : 'NICE TRY!',
  }
}
