export const PARTY_LINE_SECONDS = 4
export const PARTY_DIALOGUE_DELAY = .6
export const ROLL_PARTY_LINES = [
  { speaker: 'ryu', text: 'わあ、カプセルの中に道が！みんな、ついてきて！' },
  { speaker: 'suketto', text: '足元が弾むよ！リズムに乗って、ジャンプ！' },
  { speaker: 'ellie', text: '（道が大きく曲がるよ。星の並びを追ってみてね。）' },
  { speaker: 'ryu', text: 'わあ、道がぐるっと一回転！みんな、つかまって！' },
  { speaker: 'suketto', text: 'リズムに乗れたら、ジャンプで障害物も飛び越せるね！' },
  { speaker: 'ellie', text: '（急いでも、慌てずにね。道の先を見ていてね。）' },
  { speaker: 'ryu', text: 'みんな一緒なら大丈夫！このままゴールまで行こう！' },
] as const

export function rollPartyLineAt(elapsed: number) {
  const index = Math.floor((elapsed - PARTY_DIALOGUE_DELAY) / PARTY_LINE_SECONDS)
  if (!Number.isFinite(index) || index < 0 || index >= ROLL_PARTY_LINES.length) return null
  return { ...ROLL_PARTY_LINES[index], index, progress: ((elapsed - PARTY_DIALOGUE_DELAY) % PARTY_LINE_SECONDS) / PARTY_LINE_SECONDS }
}
