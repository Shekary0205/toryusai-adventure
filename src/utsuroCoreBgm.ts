import type { OverloadVoice as CoreVoice, OverloadPercussion as CorePercussion } from './utsuroOverloadSynth'
import { PRESENT_MEMORY } from './utsuroBgm'

// Keep the 逆鱗の王冠 instrument parts intact and add the overload arrangement.
// Only the game's own festival motif is quoted.
export const UTSURO_CORE_BPM = 180
export type CoreNote = { step: number; voice: CoreVoice; frequency: number; duration: number; volume: number; pan: number }
export type CoreDrum = { step: number; kind: CorePercussion; volume: number }
export type CoreSection = { name: string; notes: CoreNote[]; drums: CoreDrum[] }
type Energy = 'overture' | 'drive' | 'surge' | 'chorus' | 'memory' | 'final' | 'bridge'
type Harmony = [string, string]
const hz = (pitch: string) => {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(pitch)
  if (!m) throw new Error(`Invalid final-battle pitch: ${pitch}`)
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return 440 * 2 ** (((+m[3] + 1) * 12 + pc[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) - 69) / 12)
}
const chord = (name: string) => {
  const minor = name.endsWith('m'), low = hz(name.replace('m', '') + '2')
  return { low, ratios: [1, 2 ** ((minor ? 3 : 4) / 12), 2 ** (7 / 12)] }
}
const verse = [
  'A4/E5 A5 G5 E5 F5 E5 D5 C5 B4/C5 E5 G5 A5 E5 D5 C5 B4',
  'C5/G5 C6 B5 G5 A5 G5 E5 D5 B4/D5 G5 A5 B5 G5 F5 E5 D5',
  'D5/A5 C6 A5 F5 E5 F5 A5 G5 C5/E5 A5 G5 E5 D5 C5 B4 A4',
  'F5/A5 C6 B5 A5 G5 F5 E5 D5 E5/G#5 B5 A5 G#5 E5 D5 B4 .',
]
const refrain = [
  'A5 - C6 B5 A5 E5 G5 A5 F5 - E5 D5 C5 E5 F5 A5',
  'G5 - C6 - B5 G5 E5 G5 A5 B5 D6 - C6 B5 G5 E5',
  'F5 A5 D6 - C6 A5 F5 D5 E5 - A5 - G5 E5 C5 A4',
  'A5 G5 F5 E5 D5 F5 A5 C6 B5 - G#5 E5 B5 A5 G#5 E5',
]
const lift = [
  'D5 F5 A5 C6 B5 A5 G5 F5 G5 B5 D6 E6 D6 B5 A5 G5',
  'F5 A5 C6 D6 C6 A5 G5 F5 E5 G#5 B5 D6 E6 - . .',
]
const harmony: Harmony[] = [['Am', 'F'], ['C', 'G'], ['Dm', 'Am'], ['F', 'E']]
function section(name: string, score: string, chords: Harmony, energy: Energy, variant: number, memoryHalf?: 0 | 1): CoreSection {
  const notes: CoreNote[] = [], drums: CoreDrum[] = []
  const calm = energy === 'overture' || energy === 'memory'
  const full = energy === 'chorus' || energy === 'final', final = energy === 'final', surge = energy === 'surge'
  const add = (voice: CoreVoice, step: number, frequency: number, duration: number, volume: number, pan = 0) => {
    notes.push({ voice, step, frequency, duration, volume, pan })
  }
  const leadVoice: CoreVoice = 'lead'
  if (memoryHalf !== undefined) {
    // Stretch the actual present-day map rhythm into a foreground four-bar reprise.
    PRESENT_MEMORY.slice(memoryHalf * 16, memoryHalf * 16 + 16).forEach((frequency, i) => {
      if (!frequency) return
      add(leadVoice, i * 2, frequency * 2, 2.8, final ? .25 : .095, -.12)
      if (final) add('riff', i * 2, frequency, 2.6, .06, .25)
    })
  } else {
    const tokens = score.trim().split(/\s+/)
    if (tokens.length !== 16) throw new Error(`${name}: expected 16 eighths, got ${tokens.length}`)
    let previous: CoreNote | undefined
    tokens.forEach((token, i) => token.split('/').forEach((pitch, part, parts) => {
      const step = i * 2 + part * 2 / parts.length, length = 2 / parts.length
      if (pitch === '-') { if (previous) previous.duration += length; return }
      if (pitch === '.') { previous = undefined; return }
      const frequency = hz(pitch)
      add(leadVoice, step, frequency / 2, length - .13, calm ? .095 : full ? .24 : .2, -.08)
      previous = notes[notes.length - 1]
      if (final) add('riff', step, frequency / 2, length - .16, .055, .2)
    }))
  }
  chords.forEach((name, bar) => {
    const { low, ratios } = chord(name), at = bar * 16
    // Galloping sixteenths create the chase; steady backbeats keep it danceable.
    for (const n of calm ? [0, 8] : [0, 2, 3, 6, 8, 10, 11, 14]) {
      const length = calm ? 2.5 : .85
      add('bass', at + n, low * (n === 14 ? 1.5 : 1), length, calm ? .16 : full ? .31 : .28)
    }
    if (!calm) {
      const ostinato = [0, 2, 1, 2, 0, 2, 1, 2]
      for (let n = 1; n < 16; n += 4) add('arp', at + n, low * ratios[ostinato[Math.floor(n / 2)]] * 4, .9, full ? .045 : .032, -.48)
      for (const n of full ? [0, 3, 6, 8, 11, 14] : [0, 2, 3, 6, 8, 10, 11, 14]) {
        const length = full && n % 8 === 0 ? 4.6 : 1.35
        add('power', at + n, low * 2, length, final ? .21 : full ? .19 : .15)
      }
      for (const n of [2, 6, 10, 14]) add('arp', at + n, low * ratios[n === 6 || n === 14 ? 1 : 2] * 4, 1.3, full ? .035 : .025, .5)
    }
    for (const ratio of ratios) {
      add('pad', at, low * ratio * 2, calm ? 14 : 6.8, calm ? .019 : full ? .025 : .014, .35)
      if (full) add('pad', at + 8, low * ratio * 2, 5.5, final ? .026 : .018, -.35)
    }
    if (calm) for (const n of [4, 10, 14]) add('arp', at + n, low * ratios[n === 10 ? 1 : 2] * 4, 2.3, .065, .55)
    for (const n of calm ? [0] : full ? [0, 4, 6, 8, 12, 14] : [0, 6, 8, 11, 14]) drums.push({ step: at + n, kind: 'kick', volume: calm ? .38 : n % 4 === 0 ? .96 : .7 })
    for (const n of calm ? [] : [4, 12]) drums.push({ step: at + n, kind: 'snare', volume: full ? 1.05 : .9 })
    if (!calm) for (const n of [0, 2, 4, 6, 8, 10, 12, 14, 15]) drums.push({ step: at + n, kind: 'hat', volume: n % 4 === 2 ? .65 : .38 })
  })
  if (full || surge || variant === 2) drums.push({ step: 0, kind: 'crash', volume: full ? .7 : .4 })
  if (surge || (full && variant % 2 === 1)) {
    for (const n of [26, 28, 29, 30, 30.5, 31, 31.5]) drums.push({ step: n, kind: 'snare', volume: .24 + (n - 26) * .09 })
  }
  // Brief stutters are the opponent's instability; the heroic melody stays clear.
  if ((variant >= 16 && variant <= 19) || variant === 37) {
    for (let i = 0; i < 6; i++) add('lead', 24 + i * .5, hz('E4') * [1, 2, 1, .5, 1.5, 1][i], .28, .08, i % 2 ? .7 : -.7)
  }
  // Extra parts answer the original riff, then pile up for the two choruses.
  // The memory interlude retains space so the final return lands harder.
  if (final) {
    for (const note of notes.slice()) {
      if (note.voice === 'lead' && (note.pan === -.08 || note.pan === -.12) && (note.duration > 2 || note.step % 4 === 0)) {
        add('extraLead', note.step, note.frequency, note.duration, .09, .24)
      }
    }
  }
  chords.forEach((name, bar) => {
    const { low, ratios } = chord(name), at = bar * 16
    if (calm) {
      add('metalBell', at + 4, low * ratios[2] * 8, 3.5, .045, -.55)
      return
    }
    const density = final ? 1 : full ? .85 : surge ? .7 : .55
    for (const n of full ? [0, 3, 7, 8, 11, 15] : [3, 7, 11, 15]) {
      add('extraPower', at + n, low * 2, n % 8 === 0 ? 3.2 : .8, .12 * density, -.62)
    }
    for (const n of full ? [2, 6, 10, 14] : surge ? [6, 14] : [14]) {
      for (const ratio of ratios) add('rave', at + n, low * ratio * 4, full ? 1.2 : .8, .045 * density, .5)
    }
    for (const n of full ? [1, 5, 9, 13] : [5, 13]) {
      add('metalBell', at + n, low * ratios[(n === 5 || n === 13) ? 1 : 2] * 8, 1.5, .075 * density, -.55)
    }
    // Fast, alternating stereo runs occupy the gaps between the main phrases.
    const runs = final ? [4, 12] : [12]
    for (const start of runs) for (let i = 0; i < (full || surge ? 8 : 4); i++) {
      add('bitRun', at + start + i * .5, low * ratios[[0, 2, 1, 2, 0, 1, 2, 1][i]] * (i > 3 ? 16 : 8), .34, .062 * density, i % 2 ? .78 : -.78)
    }
    if (bar === 1 || final || (variant >= 16 && variant <= 19)) {
      for (const n of [7, 15]) add('robot', at + n, low * (n === 7 ? 4 : 6), .75, .15 * density, .3)
    }
    for (const n of [4, 12]) drums.push({ step: at + n, kind: 'clap', volume: .85 * density })
    if (full) for (const n of [0, 2, 6, 8, 10, 14]) drums.push({ step: at + n, kind: 'ride', volume: final ? .78 : .56 })
    if (bar === 1 && (surge || full || variant % 2 === 1)) {
      for (const [i, n] of [12.5, 13.5, 14.5, 15, 15.5].entries()) drums.push({ step: at + n, kind: 'tom', volume: (.48 + i * .09) * density })
    }
  })
  if ((surge && variant % 2 === 1) || variant === 10 || variant === 28 || variant === 34) {
    add('siren', 26, chord(chords[1]).low * 4, 5.7, final ? .065 : .045, -.75)
  }
  return { name, notes, drums }
}
const sections: CoreSection[] = []
const push = (name: string, tune: string, chords: Harmony, energy: Energy, memoryHalf?: 0 | 1) =>
  sections.push(section(name, tune, chords, energy, sections.length, memoryHalf))
push('決戦の鐘', 'A4 - E5 - C5 - B4 A4 F4 - C5 - A4 - E5 -', ['Am', 'F'], 'overture')
push('覚悟の鼓動', 'D5 - F5 A5 G5 F5 E5 D5 E5 - G#5 - B5 - E5 -', ['Dm', 'E'], 'overture')
push('暴走、解放', lift[1], ['F', 'E'], 'surge')
for (let i = 0; i < 4; i++) push('未来へ走れ', verse[i], harmony[i], 'drive')
push('迫り来る本体', verse[0], ['Am', 'Am'], 'drive')
for (let i = 0; i < 2; i++) push('想いを束ねて', lift[i], i ? ['F', 'E'] : ['Dm', 'G'], 'surge')
for (let i = 0; i < 4; i++) push('終祭決戦', refrain[i], harmony[i], 'chorus')
push('響け、反撃の旋律', refrain[0], harmony[0], 'chorus')
push('まだ終わらせない', refrain[3], harmony[3], 'chorus')
for (let i = 0; i < 4; i++) push('暴走と応酬', verse[(i + 2) % 4], harmony[(i + 2) % 4], 'drive')
push('祭りの記憶・前半', '', ['Am', 'F'], 'memory', 0)
push('祭りの記憶・後半', '', ['C', 'Am'], 'memory', 1)
push('立ち上がる仲間', refrain[2], ['Dm', 'Am'], 'drive')
push('もう一度、前へ', refrain[3], ['F', 'E'], 'drive')
for (let i = 0; i < 4; i++) push('総力反撃', lift[i % 2], i % 2 ? ['F', 'E'] : ['Dm', 'G'], 'surge')
for (let i = 0; i < 4; i++) push('未来を取り戻せ', refrain[i], harmony[i], 'final')
push('みんなの祭り・前半', '', ['Am', 'F'], 'final', 0)
push('みんなの祭り・後半', '', ['C', 'Am'], 'final', 1)
push('想いは消えない', refrain[2], ['Dm', 'Am'], 'final')
push('最後の一撃', refrain[3], ['F', 'E'], 'final')
push('止まらない闘志', verse[0], ['Am', 'F'], 'drive')
push('暴走を越えて', verse[3], ['F', 'E'], 'surge')
push('決意の残響', 'D5 - A5 G5 F5 E5 D5 C5 B4 - E5 - G#5 E5 D5 B4', ['Dm', 'E'], 'bridge')
push('次の鼓動へ', 'F5 E5 D5 C5 B4 A4 G#4 E4 B4 - G#4 - E4 - G#4 -', ['F', 'E'], 'overture')
export default {
  name: '終祭決戦 — 未来を取り戻せ', instrumentSet: 'dragon-overload', bpm: UTSURO_CORE_BPM, sections,
  markers: { overture: [0, 3], chorus: [10, 16], memory: [20, 22], final: [28, 36], reprise: [32, 34] },
  description: '180 BPM。行列ドラゴン戦の音源と旋律を土台に、歪んだギター、レイヴシンセ、金属ベル、高速電子音、ロボット音、サイレン、クラップとタムを重ねた総攻撃アレンジ。最終サビでは現代マップの主題と追加音源が一斉に鳴り響く。',
}
