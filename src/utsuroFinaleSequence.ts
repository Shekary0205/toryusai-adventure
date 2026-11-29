import type { UtsuroBattleLine } from './utsuroStoryRules'

export type UtsuroFinaleMode = 'defeat' | 'transform'
export type UtsuroFinaleSound = 'utsuro-break' | 'utsuro-shatter' | 'utsuro-rewind' | 'utsuro-rebuild' | 'utsuro-awaken'
export const UTSURO_DEFEAT_MS = 5400
export const UTSURO_TRANSFORM_MS = 9600
export const UTSURO_ANIMATION_FPS = 12

export const UTSURO_DEFEAT_LINES: readonly UtsuroBattleLine[] = [
  { speaker: 'ryu', text: 'やった……！ ウツロの影が、砕けた！\nみんなの力が、届いたんだ！' },
  { speaker: 'suketto', text: 'はあ、はあ……。やっと、終わった……？\nこれで、みんなで帰れるんだよね。' },
  { speaker: 'ellie', text: '（待ってね。消えたのは、外側だけだよ。\nあの奥に、まだ何かが残っている……。）' },
  { speaker: 'oni', text: '皆さん、下がってください。\n散った影が、ひとつに戻ろうとしています！' },
  { speaker: 'dragon', text: 'これは……殻を捨てたというのですか。\n先ほどまでとは、まるで違う気配です……！' },
  { speaker: 'ryu', text: '……まだ終わりじゃないんだね。\nみんな、構えて！ 来るよ！' },
]

export function utsuroFinaleBeat(mode: UtsuroFinaleMode, ms: number) {
  if (mode === 'defeat') return ms < 800 ? 'last-hit' : ms < 1800 ? 'fracture' : ms < 3600 ? 'shatter' : 'aftermath'
  return ms < 1800 ? 'gather' : ms < 3800 ? 'rupture' : ms < 5800 ? 'rebuild' : ms < 7000 ? 'eruption' : 'second-form'
}

// Damage and completion follow visible time; the artwork moves on held 12 fps cels.
// This clock also owns sound cues, so neither a hidden tab nor a rerender skips a cut.
export function createUtsuroFinaleClock(mode: UtsuroFinaleMode) {
  const duration = mode === 'defeat' ? UTSURO_DEFEAT_MS : UTSURO_TRANSFORM_MS
  const cues: readonly (readonly [number, UtsuroFinaleSound])[] = mode === 'defeat'
    ? [[180, 'utsuro-break'], [1800, 'utsuro-shatter']]
    : [[100, 'utsuro-rewind'], [1900, 'utsuro-break'], [3800, 'utsuro-rebuild'], [6000, 'utsuro-awaken']]
  let elapsed = 0, last: number | null = null, wasActive = false, cue = 0, done = false
  return { step(now: number, active: boolean) {
    if (last !== null && active && wasActive) elapsed = Math.min(duration, elapsed + Math.min(80, Math.max(0, now - last)))
    last = now; wasActive = active
    const sounds: UtsuroFinaleSound[] = []
    while (cue < cues.length && elapsed >= cues[cue][0]) sounds.push(cues[cue++][1])
    const complete = !done && elapsed >= duration
    if (complete) done = true
    return { elapsed, cel: Math.floor(elapsed / (1000 / UTSURO_ANIMATION_FPS)), beat: utsuroFinaleBeat(mode, elapsed), sounds, complete }
  } }
}
