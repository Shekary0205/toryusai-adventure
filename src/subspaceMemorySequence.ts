// A handful of authored recollections, timed to the four existing dialogue beats.
export const MEMORY_SHOTS = [
  { at: 45, until: 50, character: 'A1', motif: 'lantern', side: 'right', exhibition: '食欲の秋！山のご馳走・\n鳥キノコ温うどん', organizer: 'せるさー', color: '#f0bd78' },
  { at: 50, until: 55, character: 'A3', motif: 'sweet', side: 'left', exhibition: '鮮やかなベビーカステラ\n作戦 第2式', organizer: 'たまごぼ〜ろ', color: '#f4cf94' },
  { at: 55, until: 59, character: 'B1', motif: 'fire', side: 'right', exhibition: '焼きそば', organizer: '大学事務局有志', color: '#edaa80' },
  { at: 59, until: 63, character: 'SPONSOR', motif: 'bond', side: 'left', exhibition: '協賛', organizer: '藤龍祭の協賛企業・団体', color: '#c6dfbe' },
] as const
const clamp = (p: number) => Math.max(0, Math.min(1, p))
const ease = (p: number) => { const n = clamp(p); return n * n * (3 - 2 * n) }

/** Seeking, tapping and pausing all produce the same dissolve, including its tail. */
export function memoryShotFrame(index: number, time: number) {
  const shot = MEMORY_SHOTS[index]
  const enter = ease((time - shot.at) / .85)
  const leave = index === MEMORY_SHOTS.length - 1 ? ease((time - 62.1) / .9) : ease((time - shot.until) / .75)
  return { opacity: time < 45 || time >= 63 ? 0 : enter * (1 - leave), enter, leave, progress: clamp((time - shot.at) / (shot.until - shot.at)) }
}
