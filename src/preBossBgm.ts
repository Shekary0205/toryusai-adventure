import type { BattleStyle, SongSection } from './battleMusic'
import { pastMapBgm } from './pastBgm.ts'

// 前座戦用オリジナル「断絶の前奏」— F# minor / 140 BPM / 48小節。
// 歪んだ低音、切断するリズム、半音の緊張、急な引き算からの再突入。
// 既存の音源で演奏する独立した譜面。1行=1小節、.=休符、-=タイ。
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Pre-boss phrases must contain exactly two bars')
  const lead = Array<number>(32).fill(0)
  const leadDurations = Array<number>(32).fill(0)
  const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A tied note must follow a note')
      leadDurations[onset]++
      return
    }
    const note = /^([A-G])([b#]?)([1-7])$/.exec(token)
    if (!note) throw new Error(`Invalid pre-boss note: ${token}`)
    const midi = (Number(note[3]) + 1) * 12 + semitones[note[1]] + (note[2] === 'b' ? -1 : note[2] === '#' ? 1 : 0)
    lead[i] = 440 * 2 ** ((midi - 69) / 12)
    leadDurations[i] = 0.9
    onset = i
  })
  return { lead, leadDurations }
}
const notes = (score: string) => phrase(score).lead
const empty = () => Array<number>(32).fill(0)
const drums = (deep: number[], soft: number[]) => Array.from({ length: 32 }, (_, i) => deep.includes(i) ? 2 : soft.includes(i) ? 1 : 0)
const brokenBeat = drums([0, 7, 10, 16, 22, 27], [2, 6, 14, 20, 24, 30])
const assaultBeat = drums([0, 6, 8, 16, 19, 24], [4, 12, 14, 20, 28, 30])
const breakSnare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
                    0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0.65, 0]
const fullSnare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
                   0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0.6, 0, 1, 0, 0.75, 0]
const rushSnare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0.5, 0, 1, 0, 0.6, 0,
                   0, 0, 0, 0, 0.8, 0, 0.7, 0, 0.8, 0.85, 0.9, 0, 1, 1, 0, 0]
const pulse = notes(`F#4 . . C5 . . F#4 . . G4 . . C#5 . . .
                     F#4 . . C5 . . F#4 . . G4 . . C#5 . . .`)

const breach: SongSection = {
  bass: notes(`F#2 . . . . . F#2 . . C3 . F#2 . . G2 .
               F#2 . . . C#3 . F#2 . G2 . . . C3 . . .`),
  bassDur: 1.7, bassCutoff: 540, snare: breakSnare, drums: brokenBeat, crash: true,
  riff: notes(`F#3 . . . . . F#3 . . C4 . F#3 . . G3 .
               F#3 . . . C#4 . F#3 . G3 . . . C4 . . .`),
  ...phrase(`C#5 - . A4 . G4 F#4 . . . C5 - G4 - . .
             C#5 - . A4 . G4 F#4 . E4 . G4 . C5 - . .`),
}
const pursuit: SongSection = {
  bass: notes(`F#2 . C#3 F#2 . G2 . F#2 . C3 F#2 . C#3 . G2 .
               F#2 . C#3 . F#2 G2 . C3 . F#2 . C#3 G2 . F#2 .`),
  bassDur: 1.05, bassCutoff: 560, snare: breakSnare, drums: brokenBeat, hatDouble: true,
  ...phrase(`. C#5 . A4 G4 - F#4 . . C5 - G4 . F#4 . .
             . C#5 . A4 G4 - F#4 . E4 . F#4 . G4 A4 C5 .`),
  chipArp: pulse, chipArpVol: 0.045,
}
const pursuitTurn: SongSection = {
  ...pursuit,
  bass: notes(`D2 . A2 D2 . E2 . D2 . G#2 D2 . A2 . E2 .
               C#2 . G#2 . C#2 D2 . G2 . C#2 . G#2 D2 . C#2 .`),
  ...phrase(`. A4 . F#4 E4 - D4 . . G#4 - E4 . D4 . .
             . G#4 . E#4 D4 - C#4 . B3 . C#4 . D4 E#4 G#4 .`),
  chipArp: notes(`D4 . . G#4 . . D4 . . E4 . . A4 . . .
                  C#4 . . G4 . . C#4 . . D4 . . G#4 . . .`),
}
const hook: SongSection = {
  bass: notes(`F#2 . F#2 C#3 . F#2 . G2 F#2 . C#3 . F#2 . E2 .
               D2 . D2 A2 . D2 . E2 D2 . A2 . D2 . C#2 .`),
  bassDur: 1.5, bassCutoff: 580, snare: fullSnare, drums: assaultBeat, hatDouble: true, crash: true,
  ...phrase(`C#5 - - A4 G4 - F#4 - . C#5 - E5 C5 - C#5 -
             A4 - - F#4 E4 - D4 - . A4 - C5 G#4 - A4 -`),
  pad: notes(`F#3 . . . . . . . . . . . . . . .
              D3 . . . . . . . . . . . . . . .`),
  riff: notes(`F#3 . . C#4 . . F#3 . . G3 . . F#3 . . .
               D3 . . A3 . . D3 . . E3 . . D3 . . .`),
}
const hookReply: SongSection = {
  ...hook, crash: false,
  bass: notes(`B1 . B1 F#2 . B1 . C2 B1 . F#2 . B1 . A1 .
               C#2 . C#2 G#2 . C#2 . D2 C#2 . G#2 . C#2 . E#2 .`),
  ...phrase(`F#5 - E5 - D5 - C#5 B4 - D5 - F#5 E5 - D5 -
             E#5 - - D5 C#5 - B4 - G#4 . C#5 . D5 E#5 G#5 .`),
  pad: notes(`B2 . . . . . . . . . . . . . . .
              C#3 . . . . . . . . . . . . . . .`),
  riff: notes(`B2 . . F#3 . . B2 . . C3 . . B2 . . .
               C#3 . . G#3 . . C#3 . . D3 . . C#3 . . .`),
}
const cutAcross: SongSection = {
  ...hook, crash: false,
  ...phrase(`C#5 - - A4 G4 - F#4 - . E5 - G5 C#5 - E5 -
             F#5 - E5 - D5 - A4 - C5 . A4 . G#4 - A4 -`),
  chipArp: notes(`. . F#5 . . . C#5 . . . G5 . . . C#5 .
                  . . D5 . . . A4 . . . E5 . . . A4 .`),
  chipArpVol: 0.05,
}
const cutReply: SongSection = {
  ...hookReply, snare: rushSnare,
  ...phrase(`B4 - D5 - F#5 - A5 - G5 F#5 E5 D5 C#5 - B4 -
             G#4 - B4 - C#5 - E#5 - G#5 - G5 - C#5 - . .`),
}

const fracture: SongSection = {
  bass: notes(`F#1 . . . . . . . . . . . . . . .
               G1 . . . . . . . C#2 . . . . . . .`),
  bassDur: 7, bassCutoff: 300, snare: empty(), drums: drums([0, 16], []),
  ...phrase(`F#4 - - - . . . . C5 - . . G4 - . .
             G4 - - - . . . . C#5 - . . G#4 - . .`),
  chipArp: notes(`. . . . . . . F#5 . . . . . . . C6
                  . . . . . . . G5 . . . . . . . C#6`),
  chipArpVol: 0.035,
}
const undertow: SongSection = {
  bass: notes(`F#2 C#3 F#2 . G2 F#2 C3 . F#2 C#3 F#2 . E2 G2 C3 .
               F#2 C#3 F#2 . G2 F#2 C3 . F#2 C#3 F#2 . C3 G2 E2 .`),
  bassDur: 0.85, bassCutoff: 510,
  snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0.5, 0],
  drums: brokenBeat,
  riff: notes(`F#3 . . . . . C4 . . . . . G3 . . .
               F#3 . . . . . C4 . . . . . E3 . . .`),
  ...phrase(`A4 - - - G4 - F#4 - . . C5 - A4 - G4 -
             A4 - - - C5 - G4 - F#4 - - - E4 - F#4 -`),
}
const undertowTurn: SongSection = {
  ...undertow,
  bass: notes(`D2 A2 D2 . E2 D2 G#2 . D2 A2 D2 . C2 E2 G#2 .
               C#2 G#2 C#2 . D2 C#2 G2 . C#2 G#2 C#2 . G2 D2 B1 .`),
  riff: notes(`D3 . . . . . G#3 . . . . . E3 . . .
               C#3 . . . . . G3 . . . . . B2 . . .`),
  ...phrase(`F#4 - - - E4 - D4 - . . G#4 - F#4 - E4 -
             E#4 - - - G#4 - D4 - C#4 - - - B3 - C#4 -`),
}
const pressure: SongSection = {
  bass: notes(`B2 . F#3 . B2 . C3 . B2 . F#3 . B2 . D3 .
               D3 . A3 . D3 . E3 . D3 . A3 . D3 . F#3 .`),
  bassDur: 1.5, bassCutoff: 540, snare: fullSnare, drums: assaultBeat, hatDouble: true,
  ...phrase(`B4 - D5 - C#5 - F#5 - E5 - D5 - C#5 - B4 -
             D5 - F#5 - E5 - A5 - G5 - F#5 - E5 - D5 -`),
  arp: notes(`B3 F#4 D4 F#4 B3 F#4 D4 F#4 B3 F#4 D4 F#4 C4 G4 D#4 G4
              D4 A4 F#4 A4 D4 A4 F#4 A4 D4 A4 F#4 A4 E4 B4 G4 B4`),
}
const breakingPoint: SongSection = {
  ...pressure, snare: rushSnare,
  bass: notes(`C3 . G3 . C3 . D3 . C3 . G3 . C3 . E3 .
               C#3 . G#3 . C#3 . D3 . C#3 . G#3 . C#3 . . .`),
  ...phrase(`C5 - Eb5 - D5 - G5 - F5 - Eb5 - D5 - C5 -
             C#5 - E#5 - G#5 - A5 - G#5 G5 F5 E#5 C#5 - . .`),
  arp: notes(`C4 G4 Eb4 G4 C4 G4 Eb4 G4 C4 G4 Eb4 G4 D4 A4 F4 A4
              C#4 G#4 E#4 G#4 C#5 G#5 E#5 G#5 C#6 G#5 E#5 D5 C#5 . . .`),
}

// 大きな展開でも長調に解決せず、短2度と切れたリズムで緊張を残す。
const horizon: SongSection = {
  ...hook,
  ...phrase(`F#5 - - - C#5 - E5 - D5 - C#5 - A4 - G4 -
             F#5 - - - A5 - G5 - F#5 - E5 - D5 - A4 -`),
  arp: notes(`F#4 . C#5 . A4 . C#5 . F#4 . C#5 . G4 . C#5 .
              D4 . A4 . F#4 . A4 . D4 . A4 . E4 . A4 .`),
}
const horizonReply: SongSection = {
  ...hookReply,
  ...phrase(`B4 - D5 - F#5 - - - A5 - G5 - F#5 - D5 -
             E#5 - - - G#5 - F#5 - E#5 - D5 - C#5 - - .`),
  arp: notes(`B3 . F#4 . D4 . F#4 . B3 . F#4 . C4 . F#4 .
              C#4 . G#4 . E#4 . G#4 . C#4 . G#4 . D4 . G#4 .`),
}
const horizonRise: SongSection = {
  ...horizon, crash: false,
  ...phrase(`C#6 - - A5 G5 - F#5 - . C#6 - E6 C6 - C#6 -
             A5 - - F#5 E5 - D5 - . A5 - C6 G#5 - A5 -`),
}
const horizonClose: SongSection = {
  ...horizonReply, snare: rushSnare,
  ...phrase(`F#5 - A5 - G5 F#5 E5 D5 C#5 - B4 - A4 - F#4 -
             G#4 - C#5 - E#5 - G#5 - G5 - D5 - C#5 - . .`),
}
const voidEcho: SongSection = {
  ...fracture,
  bass: notes(`F#2 . . . . . . . . . . . . . . .
               C2 . . . . . . . C#2 . . . . . . .`),
  drums: drums([0], [16]),
  ...phrase(`C#5 - - - . . . A4 . . G4 . F#4 - . .
             C5 - - - . . . . C#5 - - - . . . .`),
  chipArp: undefined,
  pad: notes(`F#3 . . . . . . . . . . . . . . .
              C3 . . . . . . . C#3 . . . . . . .`),
}
const reignite: SongSection = {
  ...breakingPoint,
  bass: notes(`F#2 . C#3 . F#2 . G2 . F#2 C#3 F#2 C3 F#2 C#3 G2 F#2
               C#2 G#2 C#2 D2 C#2 G#2 G2 C#2 C#3 G#2 E#2 D2 C#2 . . .`),
  ...phrase(`F#4 - . . C5 - . . F#5 - C5 - G5 - F#5 -
             G#5 F#5 E#5 D5 C#5 D5 E#5 G#5 C#6 - G5 - C#5 - . .`),
}
const lastHorizon: SongSection = {
  ...horizon,
  chipArp: notes(`. . F#5 . C#5 . A5 . . . G5 . F#5 . C#5 .
                  . . D5 . A4 . F#5 . . . E5 . D5 . A4 .`),
  chipArpVol: 0.065,
}
const lastReply: SongSection = {
  ...horizonReply,
  chipArp: notes(`. . B4 . F#4 . D5 . . . C5 . B4 . F#4 .
                  . . C#5 . G#4 . E#5 . . . D5 . C#5 . G#4 .`),
  chipArpVol: 0.065,
}
const lastRise: SongSection = {
  ...horizonRise, crash: true,
  riff: notes(`A4 . . C#5 . . F#4 . . G4 . . A4 . C#5 .
               F#4 . . A4 . . D4 . . E4 . . F#4 . A4 .`),
}
const lastClose: SongSection = {
  ...horizonClose,
  riff: notes(`D4 . . F#4 . . B3 . . C4 . . D4 . F#4 .
               E#4 . . G#4 . . C#4 . . D4 . . C#4 . . .`),
  ...phrase(`B5 - A5 - F#5 - D5 - F#5 - E5 - D5 C#5 B4 -
             C#5 - E#5 - G#5 - C#6 - C6 - G5 - C#5 - . .`),
}
const relentless: SongSection = {
  ...pursuit, crash: true,
  ...phrase(`C#5 . A4 G4 F#4 . C5 . . G4 F#4 . E4 . F#4 .
             C#5 . A4 G4 F#4 . E5 . . C5 G4 . F#4 E4 C4 .`),
}
const threshold: SongSection = {
  ...pursuitTurn,
  snare: rushSnare,
  ...phrase(`D5 - . A4 F#4 - E4 . . G#4 - D4 . E4 F#4 .
             C#5 - . G#4 E#4 - D4 . C#4 . G4 . C#5 - . .`),
}

export const originalPreBossBattleBgm: BattleStyle = {
  name: '断絶の前奏',
  replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [breach, pursuit, pursuitTurn, hook, hookReply, cutAcross, cutReply, fracture, undertow, undertowTurn, pressure, breakingPoint, horizon, horizonReply, horizonRise, horizonClose, voidEcho, reignite, lastHorizon, lastReply, lastRise, lastClose, relentless, threshold],
  // 48小節 / 約82秒。10秒で主題、24秒で断裂、41秒でサビ、62秒で最終サビ。
  seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
}

// 過去編終盤版：元の切断リフを半音上げ、探索曲と同じG minorへ。
// 140 BPM / 56小節。旋律を保ち、龍戦と共通の音色で戦いの重さを増す。
function lateArrangement(source: SongSection, index: number): SongSection {
  const result: SongSection = { ...source, bossSynth: true }
  for (const voice of ['bass', 'lead', 'riff', 'arp', 'pad', 'chipArp'] as const) {
    if (source[voice]) result[voice] = source[voice]!.map(n => n * 2 ** (1 / 12))
  }
  const quiet = index === 7 || index === 16
  const full = index >= 12 && index <= 15 || index >= 18 && index <= 21
  const final = index >= 18 && index <= 21
  result.bassVol = quiet ? .13 : full ? .33 : .27
  result.leadVol = quiet ? .09 : final ? .275 : full ? .25 : .19
  result.padVol = quiet ? .018 : .035
  result.arpVol = full ? .05 : .03
  result.power = Array.from({ length: 32 }, (_, n) => {
    const root = result.bass[n < 16 ? 0 : 16]
    return (quiet ? n % 16 === 0 : full ? [0, 6, 10].includes(n % 16) : [0, 6, 11].includes(n % 16)) ? root * 2 : 0
  })
  result.powerDur = quiet ? 5 : full ? 4.5 : 1.35
  result.powerVol = quiet ? .045 : final ? .23 : full ? .20 : .13
  return result
}
function memoryReprise(mapIndex: number, full: boolean): SongSection {
  const source = pastMapBgm.sections[mapIndex]
  const roots = [source.bass[0], source.bass[16]]
  return {
    bossSynth: true,
    lead: source.lead!.map(n => n * (full ? 2 : 1)),
    leadDurations: [...source.leadDurations!], leadVol: full ? .28 : .085,
    bass: roots.flatMap(root => Array.from({ length: 16 }, (_, i) =>
      (full ? i % 2 === 0 : i === 0 || i === 10) ? root * (full && i % 4 === 2 ? 2 : 1) : 0)),
    bassDur: full ? 1.3 : 3.5, bassCutoff: 650, bassVol: full ? .33 : .12,
    power: roots.flatMap(root => Array.from({ length: 16 }, (_, i) =>
      (full ? [0, 6, 10].includes(i) : i === 0) ? root * 2 : 0)),
    powerDur: full ? 4.5 : 6, powerVol: full ? .23 : .045,
    drums: Array.from({ length: 32 }, (_, i) => full ? (i % 8 === 0 ? 2 : [6, 10, 14].includes(i % 16) ? 1 : 0) : i === 0 ? 1 : 0),
    snare: Array.from({ length: 32 }, (_, i) => full ? (i % 8 === 4 ? 1 : i === 31 ? .4 : 0) : i === 24 ? .25 : 0),
    pad: source.pad, padVol: full ? .035 : .012,
    arp: source.arp, arpVol: full ? .05 : .022,
    ...(full ? {
      chipArp: source.arp!.map(n => n * 2), chipArpVol: .05,
      riff: roots.flatMap(root => Array.from({ length: 16 }, (_, i) =>
        [3, 7, 11, 15].includes(i) ? root * [2, 2.9966, 4, 2.9966][Math.floor(i / 4)] : 0)),
    } : {}),
    hatDouble: full, crash: full,
  }
}
const late = originalPreBossBattleBgm.sections.map(lateArrangement)
const preBossBattleBgm: BattleStyle = {
  name: '断絶の前奏 — 紫祭終章', replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [
    ...late.slice(0, 16),
    memoryReprise(0, false), memoryReprise(3, false),
    late[16], late[17],
    ...late.slice(18, 22),
    memoryReprise(0, true), memoryReprise(3, true),
    late[22], late[23],
  ],
  seq: Array.from({ length: 28 }, (_, i) => i),
}
export const PRE_BOSS_LATE_CUES = {
  chorus: [12, 16], memory: [16, 18], quiet: [16, 19], final: [20, 26], memoryFinal: [24, 26],
} as const
export default preBossBattleBgm
