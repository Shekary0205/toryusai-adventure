import type { BattleStyle, SongSection } from './battleMusic'

// 逆鱗の王冠 — C minor / Phrygian accents → Db minor.
// 140 BPM, 52 bars (89.14 s). The shared rhythm-game clock stays unchanged.
// An original syncopated motif with electronic drums and distorted fifths.
function pitch(note: string) {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(note)
  if (!m) throw new Error(`Invalid dragon-theme note: ${note}`)
  const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return 440 * 2 ** (((Number(m[3]) + 1) * 12 + semitones[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) - 69) / 12)
}
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Dragon-theme phrases must contain two bars')
  const lead = Array<number>(32).fill(0), leadDurations = [...lead]
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A dragon-theme tie must follow a note')
      leadDurations[onset]++
    } else { lead[i] = pitch(token); leadDurations[i] = .9; onset = i }
  })
  return { lead, leadDurations }
}
type Texture = 'intro' | 'drive' | 'rise' | 'chorus' | 'break'
function passage(roots: [string, string], thirds: [string, string], melody: string, texture: Texture, crash = false): SongSection {
  const sparse = texture === 'break', intro = texture === 'intro'
  const chorus = texture === 'chorus', rise = texture === 'rise'
  const bassHits = sparse ? [0, 10] : intro ? [0, 3, 6, 10, 12] : [0, 2, 3, 6, 8, 10, 11, 14]
  return {
    bossSynth: true, ...phrase(melody),
    bass: roots.flatMap(root => Array.from({ length: 16 }, (_, i) => bassHits.includes(i)
      ? pitch(root) * (i === 3 || i === 11 ? 2 : i === 14 ? 1.4983 : 1) : 0)),
    bassDur: sparse ? 2.5 : .85, bassCutoff: 680, bassVol: sparse ? .16 : .31,
    leadVol: sparse ? .095 : chorus ? .23 : .20,
    power: roots.flatMap(root => Array.from({ length: 16 }, (_, i) =>
      (sparse ? i === 0 : chorus ? [0, 6, 10].includes(i) : [0, 3, 8, 11].includes(i)) ? pitch(root) * 2 : 0)),
    powerDur: sparse ? 5 : chorus ? 4.6 : 1.35, powerVol: sparse ? .07 : chorus ? .19 : .15,
    drums: Array.from({ length: 32 }, (_, i) => sparse ? (i === 0 ? 1 : 0)
      : i % 16 === 0 || i % 16 === 8 ? 2 : [3, 10, 14].includes(i % 16) || rise && i >= 28 ? 1 : 0),
    snare: Array.from({ length: 32 }, (_, i) => sparse ? (i === 24 ? .35 : 0)
      : i % 8 === 4 ? 1 : i % 16 === 15 ? .45 : rise && i >= 28 ? .65 : 0),
    hatDouble: !sparse, crash,
    arp: roots.flatMap((root, bar) => Array.from({ length: 16 }, (_, i) =>
      i === 7 ? pitch(thirds[bar]) * 2 : i === 15 ? pitch(root) * 8 : 0)),
    arpVol: sparse ? .026 : .045,
    ...(chorus || rise ? {
      chipArp: roots.flatMap((root, bar) => Array.from({ length: 16 }, (_, i) =>
        i % 4 === 1 ? pitch(thirds[bar]) * 2 : i % 4 === 3 ? pitch(root) * 11.9865 : 0)),
      chipArpVol: rise ? .035 : .048,
    } : {}),
  }
}

// The short-short-long rhythm returns in the bass, lead and chord attacks.
const entrance = passage(['C2', 'G1'], ['Eb4', 'B3'],
  `C4 . C4 G4 Ab4 G4 . . Eb4 . G4 C5 . . Bb4 G4
   B3 . B3 D4 F4 D4 . . G4 Ab4 G4 F4 D4 . B3 .`, 'intro', true)
const warning = passage(['Ab1', 'G1'], ['C4', 'B3'],
  `Ab4 . Eb4 Ab4 Bb4 Ab4 Eb4 . C5 Bb4 Ab4 G4 Eb4 . C4 .
   B3 . D4 G4 Ab4 G4 D4 . F4 G4 Ab4 B4 C5 . G4 .`, 'intro')
const attackA = passage(['C2', 'Ab1'], ['Eb4', 'C4'],
  `C5 . G4 C5 Db5 C5 G4 . Bb4 Ab4 G4 F4 Eb4 . G4 .
   Ab4 . Eb4 Ab4 Bb4 Ab4 Eb4 . C5 Bb4 Ab4 G4 Eb4 . C4 .`, 'drive', true)
const attackB = passage(['F2', 'G1'], ['Ab3', 'B3'],
  `F4 . C5 F5 Gb5 F5 C5 . Eb5 Db5 C5 Bb4 Ab4 . C5 .
   B4 . G4 B4 D5 B4 G4 . F5 Eb5 D5 C5 B4 . G4 .`, 'drive')
const attackC = passage(['C2', 'Db2'], ['Eb4', 'F4'],
  `C5 G4 C5 . Eb5 - D5 C5 G4 C5 . G4 Bb4 Ab4 G4 .
   Db5 Ab4 Db5 . F5 - Eb5 Db5 Ab4 Db5 . Ab4 C5 Bb4 Ab4 .`, 'drive')
const attackD = passage(['Bb1', 'G1'], ['D4', 'B3'],
  `F5 . D5 Bb4 F4 Bb4 D5 . F5 Ab5 F5 D5 C5 . Bb4 .
   G4 Ab4 G4 F4 D4 . B3 D4 G4 - B4 D5 F5 - . .`, 'drive')
const pressureA = passage(['Ab1', 'Bb1'], ['C4', 'D4'],
  `C5 Eb5 Ab5 . G5 Eb5 C5 . Eb5 F5 G5 Ab5 C6 - Bb5 Ab5
   D5 F5 Bb5 . Ab5 F5 D5 . F5 G5 Ab5 Bb5 D6 - C6 Bb5`, 'rise')
const pressureB = passage(['F2', 'G1'], ['Ab3', 'B3'],
  `C5 . F5 Ab5 G5 F5 C5 . Eb5 F5 Gb5 F5 C5 . Ab4 .
   B4 D5 G5 Ab5 G5 D5 B4 . G4 B4 D5 F5 G5 - . .`, 'rise')

// The refrain stretches the clipped riff into a broad, dark fanfare.
const chorusA = passage(['C2', 'Ab1'], ['Eb4', 'C4'],
  `G5 - - - Eb5 G5 C6 - Bb5 Ab5 G5 - Eb5 . G5 -
   Ab5 - - - Eb5 Ab5 C6 - Bb5 Ab5 G5 Eb5 C5 - Eb5 -`, 'chorus', true)
const chorusB = passage(['Eb2', 'Bb1'], ['G3', 'D4'],
  `Bb5 - G5 Eb5 Bb4 - Eb5 G5 Bb5 - C6 Db6 C6 - Bb5 -
   F5 - - - D5 F5 Bb5 - Ab5 F5 D5 - C5 . Bb4 -`, 'chorus')
const chorusC = passage(['F2', 'Db2'], ['Ab3', 'F4'],
  `Ab5 - C6 - F6 - Eb6 C6 Ab5 - G5 F5 C5 - F5 -
   F5 - Ab5 - Db6 - C6 Ab5 F5 - Eb5 Db5 Ab4 - Db5 -`, 'chorus')
const chorusD = passage(['Ab1', 'G1'], ['C4', 'B3'],
  `Eb5 - Ab5 C6 Bb5 - Ab5 G5 Eb5 - C5 Eb5 Ab5 - G5 -
   D5 - B4 D5 G5 - F5 D5 B4 . G4 Ab4 G4 - . .`, 'chorus')

// A low, half-time respite keeps the threat present before the second surge.
const undertowA = passage(['C2', 'Ab1'], ['Eb4', 'C4'],
  `G4 - - - . . Eb4 - C4 - - - . . G3 -
   Ab3 - - - . . C4 - Eb4 - - - . . C4 -`, 'break')
const undertowB = passage(['F2', 'G1'], ['Ab3', 'B3'],
  `C4 - - - . . Ab3 - F3 - - - . . C4 -
   B3 - - - . . D4 - G4 - F4 - D4 - . .`, 'break')
const uprising = passage(['F2', 'Ab1'], ['Ab3', 'C4'],
  `F4 . C5 F5 Gb5 F5 C5 . Ab4 C5 F5 . Ab5 G5 F5 .
   Ab4 . Eb5 Ab5 Bb5 Ab5 Eb5 . C5 Eb5 Ab5 . C6 Bb5 Ab5 .`, 'rise', true)
const fracture = passage(['G1', 'Ab1'], ['B3', 'C4'],
  `B4 D5 G5 . Ab5 G5 D5 . B4 D5 F5 G5 B5 - Ab5 G5
   C5 Eb5 Ab5 . A5 Ab5 Eb5 . C5 Eb5 Gb5 Ab5 C6 - . .`, 'rise')

function transpose(section: SongSection, semitones: number): SongSection {
  const factor = 2 ** (semitones / 12), result = { ...section }
  for (const voice of ['bass', 'lead', 'arp', 'power', 'riff', 'chipArp'] as const) {
    const notes = section[voice]
    if (notes) result[voice] = notes.map(note => note * factor)
  }
  return result
}
const lifted = [chorusA, chorusB, chorusC, chorusD].map(section => transpose(section, 1))
const responses = [
  `C4 . G4 . Eb4 . G4 . C5 . Bb4 . G4 . Eb4 .
   Ab3 . Eb4 . C4 . Eb4 . Ab4 . G4 . Eb4 . C4 .`,
  `Eb4 . Bb4 . G4 . Bb4 . Eb5 . Db5 . Bb4 . G4 .
   Bb3 . F4 . D4 . F4 . Bb4 . Ab4 . F4 . D4 .`,
  `F4 . C5 . Ab4 . C5 . F5 . Eb5 . C5 . Ab4 .
   Db4 . Ab4 . F4 . Ab4 . Db5 . C5 . Ab4 . F4 .`,
  `Ab3 . Eb4 . C4 . Eb4 . Ab4 . G4 . Eb4 . C4 .
   B3 . D4 . G4 . D4 . F4 . D4 . B3 . G3 .`,
]
const final = lifted.map((section, i): SongSection => ({
  ...section, leadVol: .25, powerVol: .21, chipArpVol: .055, crash: i % 2 === 0,
  riff: phrase(responses[i]).lead.map(n => n * 2 ** (1 / 12)),
}))
const crown = passage(['A1', 'Ab1'], ['C#4', 'C4'],
  `A5 . E5 A5 B5 A5 E5 . C#6 B5 A5 G#5 E5 - C#5 -
   C5 . Eb5 Ab5 A5 Ab5 Eb5 . Gb5 F5 Eb5 Db5 C5 - Ab4 -`, 'chorus', true)
const returnToRiff = passage(['F2', 'G1'], ['Ab3', 'B3'],
  `Ab4 . C5 F5 Gb5 F5 C5 . Eb5 Db5 C5 Ab4 F4 . C4 .
   B3 . D4 G4 Ab4 G4 D4 . F4 G4 Ab4 B4 . . . .`, 'drive')

const dragonBattleBgm: BattleStyle = {
  name: '逆鱗の王冠', replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [entrance, warning, attackA, attackB, attackC, attackD, pressureA, pressureB,
    chorusA, chorusB, chorusC, chorusD, undertowA, undertowB, uprising, fracture,
    ...lifted, ...final, crown, returnToRiff],
  // 27.43s: refrain; 41.14s: half-time break; 54.86s: semitone lift;
  // 68.57s: final counter-riff; 89.14s: seamless loop to the opening riff.
  seq: Array.from({ length: 26 }, (_, i) => i),
}
export default dragonBattleBgm
