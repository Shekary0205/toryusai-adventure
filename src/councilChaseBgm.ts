import type { BattleStyle, SongSection } from './battleMusic'

// 黒煙の螺旋 — D minor, 140 BPM, 24 bars / 41.14 seconds.
// Short climbing calls, a chromatic pursuer and an open-register refrain.
// Uses the same taiko, driven bass and square/triangle voices as the battles.
function pitch(note: string) {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(note)
  if (!m) throw new Error(`Invalid stair-chase note: ${note}`)
  const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  return 440 * 2 ** (((Number(m[3]) + 1) * 12 + semitones[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) - 69) / 12)
}
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Stair-chase phrases must contain two bars')
  const lead = Array<number>(32).fill(0), leadDurations = [...lead]
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A stair-chase tie must follow a note')
      leadDurations[onset]++
    } else { lead[i] = pitch(token); leadDurations[i] = .85; onset = i }
  })
  return { lead, leadDurations }
}
interface Passage {
  roots: [string, string]
  thirds: [string, string]
  melody: string
  lift?: boolean
  sparse?: boolean
}
const passages: Passage[] = [
  {
    roots: ['D2', 'Bb1'], thirds: ['F4', 'D4'],
    melody: `A4 . D5 F5 E5 - D5 . A4 . C5 D5 F5 - E5 D5
             Bb4 . D5 F5 E5 - D5 . F4 . A4 Bb4 D5 - C5 Bb4`,
  },
  {
    roots: ['G2', 'A1'], thirds: ['Bb3', 'C#4'],
    melody: `G4 . Bb4 D5 C5 - Bb4 . D4 . F4 G4 Bb4 - A4 G4
             A4 . C#5 E5 D5 - C#5 . E4 F4 G4 G#4 A4 - C#5 -`,
  },
  {
    roots: ['D2', 'C2'], thirds: ['F4', 'E4'],
    melody: `D5 - A4 D5 F5 - E5 D5 A4 . D5 E5 F5 - A5 -
             G5 - E5 C5 G4 - C5 E5 G5 . F5 E5 D5 - C5 -`,
  },
  {
    roots: ['Bb1', 'A1'], thirds: ['D4', 'C#4'],
    melody: `Bb4 - F5 D5 Bb4 - A4 G4 F4 . Bb4 C5 D5 - F5 -
             E5 - C#5 A4 G4 - E4 C#4 A4 Bb4 A4 G#4 A4 - . .`,
  },
  {
    roots: ['G2', 'D2'], thirds: ['Bb3', 'F4'], lift: true,
    melody: `Bb4 - D5 - G5 - F5 D5 Bb4 - C5 D5 G5 - A5 -
             F5 - - - E5 D5 A4 D5 F5 - E5 D5 A4 - D5 -`,
  },
  {
    roots: ['Bb1', 'A1'], thirds: ['D4', 'C#4'], lift: true,
    melody: `D5 - F5 - Bb5 - A5 F5 D5 - E5 F5 A5 - G5 -
             E5 - C#5 E5 A5 - G5 E5 C#5 D5 E5 G5 A5 - - -`,
  },
  {
    roots: ['D2', 'Bb1'], thirds: ['F4', 'D4'], sparse: true,
    melody: `A4 - - . D5 - - . F5 - E5 D5 A4 - . .
             F4 - - . Bb4 - - . D5 - C5 Bb4 F4 - . .`,
  },
  {
    roots: ['Eb2', 'A1'], thirds: ['G4', 'C#4'],
    melody: `G4 . Bb4 Eb5 D5 . Bb4 G4 F4 . G4 Bb4 Eb5 - D5 -
             C#5 D5 E5 F5 E5 F5 G5 G#5 A5 - E5 - C#5 - . .`,
  },
  {
    roots: ['D2', 'C2'], thirds: ['F4', 'E4'], lift: true,
    melody: `F5 - A5 - D6 - - - C6 - A5 G5 F5 - E5 -
             E5 - G5 - C6 - - - Bb5 - G5 F5 E5 - D5 -`,
  },
  {
    roots: ['Bb1', 'A1'], thirds: ['D4', 'C#4'], lift: true,
    melody: `D5 - F5 - Bb5 - A5 F5 D5 - F5 G5 A5 - Bb5 -
             A5 - - - G5 - E5 - C#5 D5 E5 G5 A5 - - -`,
  },
  {
    roots: ['G2', 'D2'], thirds: ['Bb3', 'F4'], lift: true,
    melody: `G5 - D5 G5 Bb5 - A5 G5 F5 - D5 F5 G5 - Bb5 -
             A5 - F5 E5 D5 - A4 D5 F5 - E5 D5 A4 - D5 -`,
  },
  {
    roots: ['Bb1', 'A1'], thirds: ['D4', 'C#4'],
    melody: `F5 - D5 Bb4 F4 - Bb4 D5 F5 - E5 D5 C5 - Bb4 -
             A4 . C#5 E5 G5 - E5 C#5 A4 . G4 G#4 A4 - . .`,
  },
]

const councilChaseBgm: BattleStyle = {
  name: '黒煙の螺旋', replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: passages.map((p, index): SongSection => ({
    ...phrase(p.melody),
    bass: p.roots.flatMap(root => Array.from({ length: 16 }, (_, i) => {
      if (p.sparse) return i % 8 === 0 ? pitch(root) : 0
      return i % 2 === 0 ? pitch(root) * (i % 4 === 2 ? 2 : i === 12 ? 1.4983 : 1) : 0
    })),
    bassDur: p.sparse ? 5 : 1.35, bassCutoff: p.lift ? 620 : 510,
    drums: Array.from({ length: 32 }, (_, i) => i % 8 === 0 ? 2 : !p.sparse && (i % 8 === 6 || i % 16 === 12) ? 1 : 0),
    snare: Array.from({ length: 32 }, (_, i) => i % 16 === 12 || !p.sparse && i % 16 === 4 ? 1 : p.lift && i >= 29 ? .55 : 0),
    hatDouble: !p.sparse, crash: [0, 4, 8].includes(index),
    arp: p.roots.flatMap((root, bar) => Array.from({ length: 16 }, (_, i) =>
      i === 2 || i === 10 ? pitch(p.thirds[bar]) : i === 6 ? pitch(root) * 11.9865 : i === 14 ? pitch(root) * 8 : 0)),
    ...(p.lift ? {
      pad: p.roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i === 0 ? pitch(root) * 2 : 0)),
      chipArp: p.roots.flatMap((root, bar) => Array.from({ length: 16 }, (_, i) =>
        i % 4 === 1 ? pitch(root) * 8 : i % 4 === 3 ? pitch(p.thirds[bar]) * 2 : 0)),
      chipArpVol: .035,
    } : {}),
  })),
  seq: passages.map((_, i) => i),
}

export default councilChaseBgm
