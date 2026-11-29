import type { BattleStyle, SongSection } from './battleMusic'

// ERROR//ENCORE — original electronic secret-boss theme, F# minor → G minor.
// Audition / future encounter only. Do not change the current game's 140 BPM.
export const SECRET_BOSS_BPM = 184
const hz = (note: string) => {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(note)
  if (!m) throw new Error(`Invalid secret-boss note: ${note}`)
  const pc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return 440 * 2 ** (((+m[3] + 1) * 12 + pc[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) - 69) / 12)
}
// Two bars of eighth-note tokens; a/b = two sixteenths, '-' = tie, '.' = rest.
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 16) throw new Error(`Secret-boss phrase needs 16 eighths: ${score}`)
  const lead: number[] = [], leadDurations: number[] = []
  let onset = -1
  for (const token of tokens) {
    const parts = token.split('/')
    if (parts.length > 2) throw new Error(`Invalid subdivision: ${token}`)
    for (const part of parts) {
      const length = 2 / parts.length
      if (part === '-') {
        if (onset < 0) throw new Error('A tie must follow a pitched onset')
        leadDurations[onset] += length
      } else if (part === '.') onset = -1
      else onset = lead.length
      lead.push(part === '.' || part === '-' ? 0 : hz(part))
      leadDurations.push(part === '.' || part === '-' ? 0 : length - .2)
      if (length === 2) { lead.push(0); leadDurations.push(0) }
    }
  }
  return { lead, leadDurations }
}
type Texture = 'boot' | 'riff' | 'rise' | 'chorus' | 'advert' | 'broken' | 'final'
type Chords = [string, string]
const chords: Record<string, [string, number]> = {
  Fsm: ['F#2', 3], E: ['E2', 4], D: ['D2', 4], Cs: ['C#2', 4],
  Bm: ['B1', 3], A: ['A1', 4], G: ['G1', 4], Bb: ['Bb1', 4],
}
function bar(harmony: Chords, tune: string, texture: Texture): SongSection {
  const full = texture === 'chorus' || texture === 'final', final = texture === 'final'
  const broken = texture === 'broken', boot = texture === 'boot', advert = texture === 'advert'
  const bass = Array<number>(32).fill(0), power = [...bass], drums = [...bass], snare = [...bass]
  const arp = [...bass], chipArp = [...bass], pad = [...bass], riff = [...bass], digital = [...bass]
  harmony.forEach((name, b) => {
    const [rootName, third] = chords[name], root = hz(rootName), thirdHz = root * 2 ** (third / 12)
    const off = b * 16
    const bassHits = broken ? [0, 11] : boot ? [0, 6, 10] : advert ? [0, 4, 8, 12] : [0, 2, 3, 6, 8, 10, 13, 14]
    for (const i of bassHits) bass[off + i] = root * (i === 3 || i === 10 ? 2 : i === 14 ? 2 ** (7 / 12) : 1)
    for (const i of broken ? [] : full ? [0, 6, 10] : advert ? [2, 6, 10, 14] : [0, 3, 8, 11]) power[off + i] = root * 2
    for (const i of broken ? (b === 0 ? [0] : []) : boot ? [0, 10] : advert ? [0, 8] : [0, 6, 8, 11, 14]) drums[off + i] = i === 0 || i === 8 ? 2 : 1
    for (const i of broken ? [] : [4, 12]) snare[off + i] = advert ? .65 : 1
    if (!broken && !advert) snare[off + 15] = .38
    for (const i of full || advert ? [2, 6, 10, 14] : [6, 14]) arp[off + i] = [root * 4, thirdHz * 4, root * 2 ** (7 / 12) * 4, thirdHz * 4][Math.floor(i / 4)]
    if (full || texture === 'rise') for (const i of [1, 3, 5, 9, 11, 13]) chipArp[off + i] = [root * 8, thirdHz * 8, root * 2 ** (7 / 12) * 8][Math.floor(i / 2) % 3]
    if (full) {
      pad[off] = root * 2
      // Low robot replies punctuate the wide lead, instead of doubling it.
      digital[off + 7] = root * 4; digital[off + 15] = thirdHz * 4
    }
    if (final) for (const i of [3, 7, 11, 15]) riff[off + i] = [thirdHz * 4, root * 4, root * 2 ** (7 / 12) * 4, thirdHz * 4][Math.floor(i / 4)]
  })
  if (texture === 'rise') for (let i = 24; i < 32; i++) snare[i] = i % 2 ? .42 : .85
  return {
    bossSynth: true, ...phrase(tune), bass, bassDur: broken ? 1.8 : advert ? 1.6 : .9,
    bassCutoff: 850, bassVol: broken ? .16 : boot ? .21 : full ? .33 : .29,
    leadVol: broken ? .09 : advert ? .17 : final ? .275 : full ? .25 : .2,
    power, powerDur: full ? 4.5 : advert ? .9 : 1.15, powerVol: broken ? .05 : final ? .23 : full ? .2 : .14,
    drums, snare, hatDouble: !broken && !boot && !advert,
    arp, arpVol: broken ? .015 : advert ? .08 : .045,
    ...(full || texture === 'rise' ? { chipArp, chipArpVol: final ? .06 : .045 } : {}),
    ...(full ? { pad, padVol: .025, digital, digitalVol: final ? .23 : .18, digitalMode: 'talk' as const } : {}),
    ...(final ? { riff } : {}), crash: full || texture === 'rise',
  }
}
function robot(section: SongSection, tune: string, mode: 'talk' | 'stutter', foreground = false): SongSection {
  const voice = phrase(tune)
  return { ...section, digital: voice.lead, digitalDurations: voice.leadDurations,
    digitalMode: mode, digitalVol: mode === 'talk' ? .31 : .19,
    ...(foreground ? { lead: Array<number>(32).fill(0), leadDurations: Array<number>(32).fill(0) } : {}) }
}
function shift(section: SongSection, semitones: number): SongSection {
  const result = { ...section }
  for (const voice of ['bass', 'lead', 'power', 'digital', 'arp', 'chipArp', 'pad', 'riff'] as const) {
    if (section[voice]) result[voice] = section[voice]!.map(n => n * 2 ** (semitones / 12))
  }
  return result
}
function cut(section: SongSection, at = 30): SongSection {
  const result = { ...section }
  for (const voice of ['bass', 'lead', 'power', 'digital', 'arp', 'chipArp', 'pad', 'riff', 'drums', 'snare'] as const) {
    if (section[voice]) result[voice] = section[voice]!.map((n, i) => i >= at ? 0 : n)
  }
  for (const duration of ['leadDurations', 'digitalDurations'] as const) {
    if (section[duration]) result[duration] = section[duration]!.map((n, i) => Math.max(0, Math.min(n, at - i)))
  }
  return result
}

const hook = [
  'F#5 C#5 . E5 A5 G#5 F#5 C#5 F#5 . A5 C#6 B5 A5 G#5 .',
  'E5 B4 . D5 G#5 F#5 E5 B4 E5 . G#5 B5 A5 G#5 F#5 .',
  'D5 A4 D5/F5 F#5 A5 . G#5 F#5 E5 D5 C#5 D5 F#5 A5 C#6 .',
  'G#5 E#5 C#5 G#4 B4 C#5 E#5 G#5 B5 A5 G#5 E#5 D5 C#5 . .',
]
const talk = [
  'F#3 . C#4 F#3 . A3 . E4 F#3/F#3 . C#4 A3 G#3 . F#3 .',
  'E3 . B3 E3 . G#3 . D4 E3/E3 . B3 G#3 F#3 . E3 .',
  'D3 . A3 D4 C#4 . A3 . F#3 . A3 D4 C#4/A3 F#3 E3 .',
  'C#3 C#3 . G#3 B3 . E#4 . C#4 . B3 G#3 E#3 . C#3 .',
]
const harmony: Chords[] = [['Fsm', 'Fsm'], ['E', 'E'], ['D', 'D'], ['Cs', 'Cs']]
const verse = hook.map((s, i) => robot(bar(harmony[i], s, 'riff'), talk[i], 'talk'))
const lift = [
  'B4 D5 F#5 A5 G#5 F#5 E5 D5 D5 F#5 A5 C#6 B5 A5 G#5 F#5',
  'C#5 E#5 G#5 B5 C#6 B5 G#5 E#5 G#5 A5 B5 C#6 D6 C#6 . .',
]
const chorus = [
  'C#6 - A5 F#5 C#6 B5 A5 C#6 E6 - C#6 A5 F#5 A5 B5 -',
  'D6 - A5 F#5 E5 F#5 A5 C#6 B5 - G#5 E5 D5 E5 G#5 B5',
  'A5 - C#6 E6 D6 C#6 B5 A5 F#5 - A5 C#6 B5 A5 G#5 F#5',
  'E#5 G#5 B5 C#6 D6 - C#6 B5 G#5 E#5 C#5 E#5 G#5 B5 C#6 .',
]
const chorusHarmony: Chords[] = [['Fsm', 'A'], ['D', 'E'], ['A', 'D'], ['Cs', 'Cs']]
const mainChorus = chorus.map((s, i) => bar(chorusHarmony[i], s, 'chorus'))
const solos = [
  'F#5/A5 C#6/A5 G#5/F#5 E5/C#5 F#5 . A5 C#6 E6/D6 C#6/B5 A5/G#5 F#5/E5 C#5 E5 F#5 .',
  'E5/G#5 B5/G#5 F#5/E5 D5/B4 E5 . G#5 B5 D6/C#6 B5/A5 G#5/F#5 E5/D5 B4 D5 E5 .',
  'D5/F#5 A5/C#6 D6 . C#6/A5 F#5/E5 D5 A4 F#5 A5 C#6/D6 E6 D6/C#6 A5/F#5 E5 .',
  'C#5/E#5 G#5/B5 C#6/D6 C#6/B5 G#5/E#5 C#5/B4 G#4 E#4 C#5 E#5 G#5 B5 D6 C#6 . .',
]

const boot = robot(bar(['Fsm', 'Cs'], hook[0], 'boot'),
  'F#3/F#3 . . C#4 F#3 . A3 . C#4 . B3 . G#3 C#4 . .', 'stutter', true)
const fakeSmile = robot(bar(['D', 'A'],
  'F#5 A5 D6 A5 F#5 D5 E5 F#5 E5 A5 C#6 A5 E5 C#5 B4 A4', 'advert'),
  'D4 . F#4 . A4 F#4 D4 . A3 . C#4 . E4 C#4 A3 .', 'talk')
const fakeAnswer = bar(['G', 'Cs'],
  'G5 B5 D6 B5 G5 D5 B4 G4 G#4 B4 C#5 E#5 G#5 . . .', 'advert')
const fractureA = robot(bar(['Fsm', 'D'], hook[0], 'broken'),
  'F#4 - . . C#5 . . . D4/D4 . . A4 F#4 . . .', 'stutter', true)
const fractureB = cut(robot(bar(['Cs', 'Cs'], hook[3], 'broken'),
  'C#4 . . G#4 . E#4 . . C#5 . C#5/D5 C#5/B4 G#4 . . .', 'stutter', true))
const finalChorus = chorus.map((s, i) => shift(bar(chorusHarmony[i], s, 'final'), 1))
const finalAnswers = chorus.map((s, i) => shift(robot(bar(chorusHarmony[i], s, 'final'), talk[i], i % 2 ? 'stutter' : 'talk'), 1))

const secretBossBgm: BattleStyle = {
  name: 'ERROR//ENCORE', replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [
    boot, robot(bar(['Fsm', 'Cs'], hook[0], 'riff'), talk[0], 'talk'), // 0–1: boot / hook
    ...verse, // 2–5: syncopated hook with robot replies
    bar(['Bm', 'D'], lift[0], 'rise'), cut(bar(['Cs', 'Cs'], lift[1], 'rise')),
    ...mainChorus, // 8–11: wide refrain
    ...hook.map((s, i) => robot(bar(harmony[i], s, 'riff'), talk[(i + 2) % 4], 'stutter')),
    fakeSmile, fakeAnswer, fractureA, fractureB, // 16–19: detour / data corruption
    ...solos.map((s, i) => robot(bar(harmony[i], s, 'riff'), talk[i], i % 2 ? 'stutter' : 'talk')),
    bar(['Bm', 'D'], lift[0], 'rise'), cut(shift(bar(['Cs', 'Cs'], lift[1], 'rise'), 1)),
    ...finalChorus, ...finalAnswers, // 26–33: semitone lift and counter-riffs
    ...solos.map((s, i) => bar(harmony[i], s, 'chorus')),
    robot(bar(['Bm', 'D'], lift[0], 'rise'), talk[2], 'stutter'),
    cut(robot(bar(['Cs', 'Cs'], hook[3], 'riff'), talk[3], 'talk')),
  ],
  seq: Array.from({ length: 40 }, (_, i) => i),
}
export const SECRET_BOSS_CUES = {
  chorus: [8, 12], detour: [16, 18], glitchBreak: [18, 20], final: [26, 34], loop: [0, 40],
} as const
export default secretBossBgm
