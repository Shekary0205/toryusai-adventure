import type { BattleStyle, SongSection } from './battleMusic'

// KPAL / エリーちゃん: 140 BPM, A minor / 和太鼓と歪んだリフで押す戦闘ロック。
// 1行 = 1小節（16分音符）。「.」は休符、「-」は直前の音を伸ばす。
function melody(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('KPAL phrases must contain exactly two bars')
  const lead = Array<number>(32).fill(0)
  const leadDurations = Array<number>(32).fill(0)
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A tied note must follow a note')
      leadDurations[onset] += 1
      return
    }
    lead[i] = pitch(token)
    leadDurations[i] = 0.9
    onset = i
  })
  return { lead, leadDurations }
}

function pitch(note: string) {
  const match = /^([A-G])(#?)([1-7])$/.exec(note)
  if (!match) throw new Error(`Invalid KPAL note: ${note}`)
  const semitone: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  const midi = (Number(match[3]) + 1) * 12 + semitone[match[1]] + (match[2] ? 1 : 0)
  return 440 * 2 ** ((midi - 69) / 12)
}

const backbeat = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
const drivingBeat = [...backbeat, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0.75, 0]
const roll = [...backbeat, 0, 0, 0, 0, 0.8, 0, 0.85, 0, 0.9, 0, 0.9, 0.95, 1, 1, 1, 0]

// もりプロと同じ sawtooth ベース、square リフ、和太鼓の音源を使う。
// 16分のギャロップを刻み、サビではオクターブを交ぜて押し出す。
function backing(roots: [string, string], full = false): Pick<SongSection, 'bass' | 'bassDur' | 'bassCutoff'> {
  const hits = full ? [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15] : [0, 2, 3, 6, 8, 10, 11, 14]
  return {
    bass: roots.flatMap(root => Array.from({ length: 16 }, (_, i) => hits.includes(i) ? pitch(root) * (full && i === 14 ? 2 : 1) : 0)),
    bassDur: full ? 1.15 : 1.35,
    bassCutoff: full ? 560 : 480,
  }
}
function powerPads(roots: [string, string]) {
  return roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i === 0 ? pitch(root) : 0))
}
function riff(roots: [string, string]) {
  return roots.flatMap(root => Array.from({ length: 16 }, (_, i) => [0, 3, 6, 8, 11, 14].includes(i) ? pitch(root) : 0))
}

const intro: SongSection = {
  ...backing(['A2', 'A2'], true),
  snare: drivingBeat, hatDouble: true, crash: true,
  riff: riff(['A3', 'A3']),
  ...melody(`A3 - . A3 C4 - A3 - E4 - - . C4 - B3 -
            A3 - . A3 C4 - D4 - E4 - F4 - E4 D4 C4 B3`),
}
const verseA: SongSection = {
  ...backing(['A2', 'A2']),
  snare: drivingBeat, hatDouble: true,
  ...melody(`A3 - A3 C4 . A3 - . E4 - D4 - C4 - B3 -
            A3 - A3 C4 . E4 - . F4 - E4 - C4 B3 A3 .`),
  riff: riff(['A3', 'A3']),
}
const verseB: SongSection = {
  ...backing(['F2', 'E2']),
  snare: drivingBeat, hatDouble: true,
  ...melody(`C4 - . C4 F4 - E4 - C4 - A3 - C4 - D4 -
            B3 - . B3 E4 - F4 - E4 - D4 - B3 G#3 B3 .`),
  riff: riff(['F3', 'E3']),
}
const build: SongSection = {
  ...backing(['D3', 'E3'], true),
  snare: roll, hatDouble: true,
  ...melody(`D4 - E4 - F4 - - . E4 - F4 - A4 - - .
            E4 - F4 - G#4 - A4 - B4 - C5 - B4 - . .`),
  chipArp: melody(`D4 . F4 . A4 . F4 . D4 . F4 . A4 . C5 .
                   E4 G#4 B4 E5 G#4 B4 E5 G#5 B4 E5 G#5 B5 E5 G#5 . .`).lead,
  chipArpVol: 0.06,
}
const chorusA: SongSection = {
  ...backing(['F2', 'G2'], true),
  snare: drivingBeat, hatDouble: true, crash: true,
  riff: riff(['F3', 'G3']), pad: powerPads(['F3', 'G3']),
  ...melody(`A4 - C5 - E5 - - - F5 - E5 - C5 - A4 -
            B4 - D5 - G5 - - - F5 - D5 - B4 - G4 -`),
  arp: melody(`F4 . A4 . C5 . A4 . F4 . A4 . C5 . F5 .
               G4 . B4 . D5 . B4 . G4 . B4 . D5 . G5 .`).lead,
}
const chorusB: SongSection = {
  ...backing(['A2', 'E2'], true),
  snare: drivingBeat, hatDouble: true,
  riff: riff(['A3', 'E3']), pad: powerPads(['A3', 'E3']),
  ...melody(`E5 - E5 - G5 - E5 - C5 - D5 - E5 - - -
            B4 - D5 - E5 - - - G#5 - E5 - D5 - B4 -`),
  arp: melody(`A4 . C5 . E5 . C5 . A4 . C5 . E5 . A5 .
               E4 . G#4 . B4 . G#4 . E4 . G#4 . B4 . E5 .`).lead,
}
const chorusEnd: SongSection = {
  ...backing(['E2', 'A2'], true),
  snare: roll, hatDouble: true,
  riff: riff(['E3', 'A3']), pad: powerPads(['E3', 'A3']),
  ...melody(`B4 - E5 - G#5 - E5 - D5 - B4 - G#4 - B4 -
            A4 - C5 - E5 - A5 - G5 E5 D5 C5 B4 - A4 -`),
  taiko: melody(`. . . . . . . . . . A2 . . . . .
                 . . . . . . A2 . . . C3 . . . A2 .`).lead,
}
// 間奏でも低音リフと和太鼓は残し、ハーフタイムで重く踏み込む。
const bridgeA: SongSection = {
  ...backing(['A1', 'E2']),
  bassDur: 2.6, bassCutoff: 380,
  snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
  riff: riff(['A3', 'E3']), pad: powerPads(['A2', 'E3']),
  ...melody(`A3 - - - C4 - A3 - . . E4 - C4 - B3 -
            G#3 - - - B3 - E4 - . . D4 - B3 - G#3 -`),
}
const bridgeB: SongSection = {
  ...backing(['F2', 'E2']),
  snare: drivingBeat, hatDouble: true,
  riff: riff(['F3', 'E3']),
  ...melody(`A3 - C4 - F4 - - . E4 - C4 - A3 - C4 -
            B3 - E4 - G#4 - - . A4 - B4 - E5 - - .`),
}
const finalBuild: SongSection = {
  ...build,
  ...melody(`F4 - G4 - A4 - - . A4 - C5 - D5 - - .
            B4 - A4 - G#4 - B4 - E5 - F5 - G#5 - . .`),
  chipArpVol: 0.1,
}
// ラストサビだけ、もりプロと共通の8bit音源を対旋律として重ねる。
const finalA: SongSection = {
  ...chorusA,
  chipArp: melody(`F5 . A5 . C6 . A5 . F5 . E5 . C5 . A4 .
                   G5 . B5 . D6 . B5 . G5 . F5 . D5 . B4 .`).lead,
  chipArpVol: 0.075,
}
const finalB: SongSection = {
  ...chorusB,
  chipArp: melody(`A5 . C6 . E6 . C6 . A5 . G5 . E5 . C5 .
                   E5 . G#5 . B5 . G#5 . E5 . D5 . B4 . G#4 .`).lead,
  chipArpVol: 0.075,
}
const finalEnd: SongSection = {
  ...chorusEnd,
  chipArp: melody(`E5 . G#5 . B5 . E6 . D6 . B5 . G#5 . E5 .
                   A5 . E5 . C5 . E5 . A5 . C6 . E6 . A5 .`).lead,
  chipArpVol: 0.075,
}
const turnaround: SongSection = {
  ...backing(['A2', 'E2'], true),
  snare: roll, hatDouble: true, riff: riff(['A3', 'E3']),
  ...melody(`A4 - E4 - C4 - A3 - A3 . A3 C4 E4 - C4 -
            B3 - E4 - F4 - E4 - D4 B3 G#3 B3 E4 - . .`),
}

const kpalBattleBgm: BattleStyle = {
  name: '氷華の激戦',
  replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [intro, verseA, verseB, build, chorusA, chorusB, chorusEnd, bridgeA, bridgeB, finalBuild, finalA, finalB, finalEnd, turnaround],
  // 32小節 / 約55秒。冒頭から戦闘リフ、約14秒でサビ、約38秒でラストサビ。
  seq: [0, 1, 2, 3, 4, 5, 4, 6, 7, 8, 9, 10, 11, 10, 12, 13],
}

export default kpalBattleBgm
