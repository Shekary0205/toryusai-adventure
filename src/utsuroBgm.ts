import type { BattleStyle, SongSection } from './battleMusic'

// Three complete Utsuro candidates, using the same bossSynth as 逆鱗の王冠.
// 140 BPM: each section is two bars / 32 sixteenths. Version C accompanies
// the first-form subspace battle; its festival reprise recalls the journey.
// Preserve the original map's rounded pitches and syncopation for the reprise.
export const PRESENT_MEMORY = [
  220, 0, 0, 246.9, 261.6, 0, 329.6, 0, 349.2, 0, 329.6, 0, 261.6, 0, 246.9, 0,
  220, 0, 0, 246.9, 261.6, 0, 349.2, 0, 440, 0, 329.6, 0, 261.6, 246.9, 220, 0,
]
const hz = (name: string) => {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(name)
  if (!m) throw new Error(`Invalid Utsuro note: ${name}`)
  const pitch: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return 440 * 2 ** (((+m[3] + 1) * 12 + pitch[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) - 69) / 12)
}
// One token = an eighth note; '/' splits into sixteenths; '-' ties, '.' rests.
function melody(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 16) throw new Error(`Utsuro phrase needs 16 eighths: ${score}`)
  const lead: number[] = [], leadDurations: number[] = []
  let onset = -1
  for (const token of tokens) {
    const parts = token.split('/')
    if (parts.length > 2) throw new Error(`Invalid subdivision: ${token}`)
    const steps = 2 / parts.length
    for (const part of parts) {
      if (part === '-') {
        if (onset < 0) throw new Error('Utsuro tie without a note')
        leadDurations[onset] += steps
      } else if (part === '.') onset = -1
      else onset = lead.length
      lead.push(part === '.' || part === '-' ? 0 : hz(part))
      leadDurations.push(part === '.' || part === '-' ? 0 : steps - .15)
      if (steps === 2) { lead.push(0); leadDurations.push(0) }
    }
  }
  return { lead, leadDurations }
}
type Energy = 'intro' | 'verse' | 'rise' | 'chorus' | 'final' | 'quiet'
type Groove = 'drive' | 'heavy' | 'anthem'
type Chords = [string, string]
const chord = (name: string) => {
  const minor = name.endsWith('m'), root = name.replace(/m$/, '')
  const low = hz(`${root}${['A', 'Ab', 'B', 'Bb', 'G', 'G#'].includes(root) ? 1 : 2}`)
  return { low, third: low * 2 ** ((minor ? 3 : 4) / 12), fifth: low * 2 ** (7 / 12) }
}
function section(chords: Chords, score: string, energy: Energy, groove: Groove): SongSection {
  const quiet = energy === 'quiet', intro = energy === 'intro'
  const full = energy === 'chorus' || energy === 'final', final = energy === 'final'
  const rise = energy === 'rise'
  const bass = Array<number>(32).fill(0), power = [...bass], arp = [...bass], pad = [...bass]
  const drums = [...bass], snare = [...bass], chipArp = [...bass], riff = [...bass]
  chords.forEach((name, bar) => {
    const { low, third, fifth } = chord(name), offset = bar * 16
    const bassHits = quiet ? [0, 10] : intro ? [0, 6, 10] : groove === 'heavy'
      ? [0, 1, 3, 6, 7, 8, 11, 14] : groove === 'anthem' ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 2, 3, 6, 8, 10, 11, 14]
    for (const i of bassHits) bass[offset + i] = low * (full && i % 4 === 2 ? 2 : i === 14 ? fifth / low : 1)
    for (const i of quiet ? [0] : full ? [0, 6, 10] : groove === 'heavy' ? [0, 3, 8, 11] : [0, 6, 8, 14]) power[offset + i] = low * 2
    for (const i of quiet ? (bar === 0 ? [0] : []) : intro ? [0, 10] : groove === 'heavy' ? [0, 3, 7, 10, 14] : [0, 6, 8, 10, 14]) drums[offset + i] = i === 0 || i === 8 ? 2 : 1
    for (const i of quiet ? (bar === 1 ? [8] : []) : intro || groove === 'heavy' && !full && !rise ? [8] : [4, 12]) snare[offset + i] = quiet ? .25 : 1
    if (!quiet && !intro) snare[offset + 15] = .35
    for (const i of full ? [2, 6, 10, 14] : [6, 14]) arp[offset + i] = (i === 6 || i === 14 ? third : fifth) * 4
    if (full || quiet) pad[offset] = low * 2
    if (full || rise) for (const i of [1, 5, 9, 13]) chipArp[offset + i] = [low * 8, fifth * 8, third * 8, fifth * 8][Math.floor(i / 4)]
    if (final) for (const i of [3, 7, 11, 15]) riff[offset + i] = [fifth * 2, third * 4, low * 4, fifth * 2][Math.floor(i / 4)]
  })
  if (rise) for (let i = 24; i < 32; i++) {
    snare[i] = i % 2 === 0 ? .75 : .4
    if (i % 2 === 0) drums[i] = 1
  }
  return {
    bossSynth: true, ...melody(score), bass, bassDur: quiet ? 3.2 : groove === 'heavy' ? .8 : 1.25,
    bassCutoff: 700, bassVol: quiet ? .115 : intro ? .21 : full ? .34 : .28,
    leadVol: quiet ? .09 : intro ? .14 : final ? .285 : full ? .26 : .18,
    power, powerDur: quiet ? 5.5 : full ? 4.8 : 1.5,
    powerVol: quiet ? .055 : intro ? .1 : final ? .25 : full ? .22 : .14,
    drums, snare, hatDouble: !quiet && !intro,
    arp, arpVol: quiet ? .022 : full ? .065 : .035,
    ...(full || quiet ? { pad, padVol: quiet ? .012 : final ? .045 : .035 } : {}),
    ...(full || rise ? { chipArp, chipArpVol: final ? .06 : full ? .052 : .025 } : {}),
    ...(final ? { riff } : {}), crash: full,
  }
}
function memory(base: SongSection, multiplier = 2, half?: 0 | 1): SongSection {
  const notes = half === undefined ? PRESENT_MEMORY : PRESENT_MEMORY.slice(half * 16, half * 16 + 16).flatMap(n => [n, 0])
  return { ...base, lead: notes.map(n => n * multiplier), leadDurations: notes.map(n => n ? half === undefined ? 1.4 : 2.8 : 0) }
}
function transpose(source: SongSection, semitones: number): SongSection {
  const result = { ...source }
  for (const voice of ['bass', 'lead', 'power', 'arp', 'pad', 'riff', 'chipArp'] as const) {
    if (source[voice]) result[voice] = source[voice]!.map(n => n * 2 ** (semitones / 12))
  }
  return result
}
function breath(source: SongSection): SongSection {
  // A final half-beat of space makes the following full-band downbeat land.
  const result = { ...source }
  for (const voice of ['bass', 'lead', 'power', 'arp', 'pad', 'riff', 'chipArp', 'drums', 'snare'] as const) {
    if (source[voice]) result[voice] = source[voice]!.map((n, i) => i >= 30 ? 0 : n)
  }
  result.leadDurations = source.leadDurations?.map((n, i) => Math.max(0, Math.min(n, 30 - i)))
  return result
}
function song(name: string, sections: SongSection[]): BattleStyle {
  return { name, replaceBase: true, mapMelodyGain: 0, restartOnEntry: true, sections, seq: sections.map((_, i) => i) }
}

// A: minor-key resistance, a recognisable map refrain, then a whole-tone lift.
const aVerse = [
  'A4 E4 A4/B4 C5 E5 D5/C5 B4 E4 A4 E4 C5 E5 F5 E5/C5 B4 .',
  'D5 A4 F5 E5/D5 C5 A4 B4 C5 E5 B4 G#4 B4 E5 F5/E5 D5 B4',
  'C5 E5 G5 E5 C5 B4 A4 G4 F4 A4 C5 E5 D5 C5 B4 .',
  'A4/B4 C5 E5 . F5 E5 D5/C5 B4 G#4 B4 E5 F5 E5 D5 B4 .',
]
const aChorus = [
  'E5 - A5 - G5 E5 C5 E5 F5 - A5 G5 E5 C5 A4 -',
  'G5 - E5 C5 G5 A5 B5 - D6 - B5 G5 A5 G5 E5 -',
  'A5 - F5 D5 A5 C6 B5 A5 G5 - E5 C5 E5 G5 A5 -',
  'F5 E5 D5 C5 B4 C5 D5 - E5 - G#5 B5 A5 G#5 E5 .',
]
const aRise = [
  'D5 E5 F5 A5 G5 F5 E5 D5 F5 G5 A5 C6 B5 A5 G5 E5',
  'B4 E5 G#5 B5 C6 B5 A5 G#5 E5 F5 G#5 A5 B5 - . .',
]
const a = (ch: Chords, s: string, e: Energy) => section(ch, s, e, 'drive')
const aHarmony: Chords[] = [['Am', 'F'], ['C', 'G'], ['Dm', 'C'], ['F', 'E']]
const aMain = aChorus.map((s, i) => a(aHarmony[i], s, 'chorus'))
const aFinal = aChorus.map((s, i) => transpose(a(aHarmony[i], s, 'final'), 2))
const aQuiet = a(['Am', 'F'], 'A3 - . E4 C4 - . . F3 - . C4 A3 - . .', 'quiet')
const versionA = song('忘却を裂く灯', [
  a(['Am', 'Am'], 'A3 . E4 . A4/B4 C5 B4 . A3 . E4 . G#4 B4 E5 .', 'intro'),
  a(['F', 'E'], 'C5 B4 A4 . E4 . F4 . G#4 B4 E5 . F5 E5 B4 .', 'intro'),
  a(['Am', 'F'], aVerse[0], 'verse'), a(['Dm', 'E'], aVerse[1], 'verse'),
  a(['C', 'F'], aVerse[2], 'verse'), a(['Am', 'E'], aVerse[3], 'verse'),
  a(['Dm', 'F'], aRise[0], 'rise'), breath(a(['E', 'E'], aRise[1], 'rise')),
  ...aMain,
  memory(a(['Am', 'F'], aVerse[0], 'chorus')),
  memory(a(['C', 'Am'], aVerse[0], 'chorus')),
  a(['Dm', 'F'], aChorus[2], 'chorus'), a(['F', 'E'], aChorus[3], 'chorus'),
  memory(aQuiet, 1, 0), memory(aQuiet, 1, 1),
  a(['Dm', 'F'], aRise[0], 'rise'), breath(transpose(a(['E', 'E'], aRise[1], 'rise'), 2)),
  ...aFinal,
  transpose(memory(a(['Am', 'F'], aVerse[0], 'final')), 2),
  transpose(memory(a(['C', 'Am'], aVerse[0], 'final')), 2),
  a(['G', 'F'], 'B5 A5 G5 E5 D5 C5 B4 A4 C5 E5 G5 A5 G5 E5 C5 -', 'chorus'),
  breath(a(['Dm', 'E'], aChorus[3], 'rise')),
])

// B: half-time industrial punches, angular chromatic answers, then the
// untouched A-minor festival motif breaks through the E-minor darkness.
const bVerse = [
  'E4/E4 . B4 E5 F5/E5 . D5 B4 E4/E4 . G4 B4 C5/B4 A4 G4 .',
  'F4/F4 . C5 F5 Gb5/F5 . Eb5 C5 E4/E4 . B4 D5 F5 E5/B4 G4 .',
  'C5 G4 C5 Eb5 E5/Eb5 C5 Bb4 G4 B4 F#4 B4 D5 C5/B4 A4 F#4 .',
  'A4/A4 . E5 A5 Bb5/A5 G5 E5 C5 B4 C5 D#5 F#5 A5 F#5/D#5 B4 .',
]
const bChorus = [
  'B5 - G5 E5 B5 C6 B5 G5 A5 - E5 C5 A5 G5 E5 -',
  'G5 - C6 - B5 G5 E5 C5 F#5 - B5 - A5 F#5 D#5 -',
  'C6 - A5 E5 C6 B5 A5 G5 F5 - C6 - B5 A5 F5 -',
  'E5 F5 G5 B5 C6 - B5 A5 F#5 D#5 B4 D#5 F#5 A5 B5 .',
]
const bRise = [
  'C5 D5 E5 G5 A5 Bb5 A5 G5 F5 G5 A5 C6 Db6 C6 A5 F5',
  'B4 D#5 F#5 A5 B5 C6 B5 A5 F#5 A5 B5 C6 D#6 - . .',
]
const b = (ch: Chords, s: string, e: Energy) => section(ch, s, e, 'heavy')
const bHarmony: Chords[] = [['Em', 'Am'], ['C', 'B'], ['Am', 'F'], ['Em', 'B']]
const bMain = bChorus.map((s, i) => b(bHarmony[i], s, 'chorus'))
const bQuiet = b(['Em', 'C'], 'E3 - . B3 G3 - . . C4 - . G3 E3 - . .', 'quiet')
const versionB = song('空白の王座', [
  b(['Em', 'F'], 'E3 . E4 . F4 . B3 . F3 . F4 . Gb4 F4 C4 .', 'intro'),
  b(['Em', 'B'], 'E4 . B4 E5 F5 E5/B4 G4 . D#4 . F#4 B4 A4 F#4 D#4 .', 'intro'),
  b(['Em', 'Em'], bVerse[0], 'verse'), b(['F', 'Em'], bVerse[1], 'verse'),
  b(['Cm', 'Bm'], bVerse[2], 'verse'), b(['Am', 'B'], bVerse[3], 'verse'),
  b(['C', 'F'], bRise[0], 'rise'), breath(b(['B', 'B'], bRise[1], 'rise')),
  ...bMain,
  b(['Em', 'F'], bVerse[0], 'verse'), b(['F', 'Em'], bVerse[1], 'verse'),
  b(['Cm', 'Bm'], bVerse[2], 'verse'), b(['Am', 'B'], bVerse[3], 'rise'),
  memory(bQuiet, 2 ** (-5 / 12), 0), memory(bQuiet, 2 ** (-5 / 12), 1),
  b(['C', 'F'], bRise[0], 'rise'), breath(b(['B', 'B'], bRise[1], 'rise')),
  ...bChorus.map((s, i) => b(bHarmony[i], s, 'final')),
  memory(section(['Am', 'F'], aVerse[0], 'final', 'drive')),
  memory(section(['C', 'Am'], aVerse[0], 'final', 'drive')),
  b(['Am', 'F'], 'E5 - A5 - C6 B5 A5 G5 F5 - A5 C6 B5 A5 E5 -', 'final'),
  b(['Dm', 'E'], 'F5 A5 D6 C6 A5 F5 E5 D5 G#5 - B5 E6 D6 B5 G#5 -', 'final'),
  ...bMain.slice(0, 2), b(['Am', 'F'], bVerse[3], 'chorus'),
  breath(b(['F', 'B'], bChorus[3], 'rise')),
])

// C: the map melody becomes a four-bar anthem. Bright C-major harmony and
// answering high-register phrases make the familiar motif the main chorus.
const cVerse = [
  'A4 C5 E5 A5 G5 E5 D5 C5 F4 A4 C5 F5 E5 C5 B4 A4',
  'G4 B4 D5 G5 A5 G5 E5 D5 E4 G#4 B4 E5 F5 E5 D5 B4',
  'C5 E5 G5 B5 A5 G5 E5 C5 D5 F5 A5 C6 B5 A5 F5 D5',
  'F5 E5 D5 C5 A4 C5 E5 G5 B5 A5 G#5 E5 D5 B4 G#4 .',
]
const cAnswer = [
  'G5 - C6 - B5 G5 E5 G5 A5 - C6 B5 G5 E5 C5 -',
  'F5 - A5 - C6 D6 C6 A5 B5 - G#5 E5 B4 D5 E5 -',
  'A5 - E6 D6 C6 A5 G5 E5 F5 A5 C6 - B5 G5 E5 -',
  'D6 - C6 A5 F5 E5 D5 C5 B4 D5 E5 G#5 B5 - . .',
]
const c = (ch: Chords, s: string, e: Energy) => section(ch, s, e, 'anthem')
const cRise = [
  'D5 F5 A5 C6 B5 A5 G5 F5 E5 G5 B5 D6 C6 B5 A5 G5',
  'F5 A5 C6 D6 C6 A5 F5 E5 G#5 B5 D6 E6 F6 E6 . .',
]
const cChorus = (energy: 'chorus' | 'final') => [
  memory(c(['Am', 'F'], cVerse[0], energy), 2, 0),
  memory(c(['C', 'Am'], cVerse[0], energy), 2, 1),
  c(['C', 'F'], cAnswer[0], energy), c(['Dm', 'E'], cAnswer[1], energy),
]
const cQuiet = c(['Am', 'F'], 'A3 - E4 . C4 - B3 . F3 - C4 . A3 - . .', 'quiet')
const versionC = song('祭りは終わらない', [
  memory(cQuiet), c(['F', 'E'], cVerse[3], 'intro'),
  c(['Am', 'F'], cVerse[0], 'verse'), c(['G', 'E'], cVerse[1], 'verse'),
  c(['C', 'Dm'], cVerse[2], 'verse'), c(['F', 'E'], cVerse[3], 'verse'),
  c(['Dm', 'G'], cRise[0], 'rise'), breath(c(['F', 'E'], cRise[1], 'rise')),
  ...cChorus('chorus'),
  c(['Am', 'F'], cAnswer[2], 'chorus'), c(['Dm', 'E'], cAnswer[3], 'chorus'),
  memory(c(['C', 'F'], cVerse[0], 'chorus')), c(['Dm', 'E'], cAnswer[1], 'chorus'),
  memory(cQuiet, 1, 0), memory(cQuiet, 1, 1),
  c(['Dm', 'G'], cRise[0], 'rise'), breath(c(['F', 'E'], cRise[1], 'rise')),
  ...cChorus('final'),
  c(['Am', 'F'], cAnswer[2], 'final'), c(['Dm', 'E'], cAnswer[3], 'final'),
  memory(c(['C', 'F'], cVerse[0], 'final')),
  memory(c(['Dm', 'Am'], cVerse[0], 'final')),
  // Bring the final refrain down into the opening memory motif instead of
  // ending on a drum riser that promises another loud chorus.
  { ...c(['F', 'Dm'], 'C6 - A5 F5 E5 C5 A4 C5 D5 F5 A5 C6 B5 A5 F5 -', 'chorus'),
    leadVol: .18, bassVol: .23, powerVol: .12, chipArpVol: .025, crash: false },
  c(['Dm', 'E'], 'F5 - E5 D5 C5 - A4 - B4 - G#4 - E4 - G#4 -', 'quiet'),
])

export const UTSURO_BGM_VERSIONS = [
  { id: 'a-tomoshibi', style: versionA, description: '疾走する短調の決戦曲。現代の旋律が帰り、最後に全音転調。', chorus: [8, 16], quiet: [16, 18], final: [20, 26], memory: [12, 14] },
  { id: 'b-kuhaku', style: versionB, description: '重圧のある暗黒戦。刻むリフと重い拍から、現代の主題が割って入る。', chorus: [8, 12], quiet: [16, 18], final: [20, 28], memory: [24, 26] },
  { id: 'c-matsuri', style: versionC, description: '現代の基本BGMを大きなサビへ発展。祭りの記憶で押し返す最終決戦。', chorus: [8, 16], quiet: [16, 18], final: [20, 28], memory: [8, 10] },
] as const
export default versionC
