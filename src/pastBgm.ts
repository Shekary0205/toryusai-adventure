import type { BattleStyle, SongSection } from './battleMusic'

export type MapMusicTheme = 'present' | 'past'

// 紫祭の残響 — G minor / Bb major, 140 BPM, 24 bars (41.14 seconds).
// Both arrangements share the same bars and harmony. The map melody keeps
// playing when the battle rhythm section fades in; neither timeline restarts.
function pitch(note: string) {
  const m = /^([A-G])([b#]?)([1-7])$/.exec(note)
  if (!m) throw new Error(`Invalid past-theme note: ${note}`)
  const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  const midi = (Number(m[3]) + 1) * 12 + semitones[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0)
  return 440 * 2 ** ((midi - 69) / 12)
}
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Past-theme phrases must contain two bars')
  const lead = Array<number>(32).fill(0), leadDurations = [...lead]
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A past-theme tie must follow a note')
      leadDurations[onset]++
    } else {
      lead[i] = pitch(token); leadDurations[i] = 0.9; onset = i
    }
  })
  return { lead, leadDurations }
}
interface Passage {
  roots: [string, string]
  thirds: [string, string]
  melody: string
  response: string
  lift?: boolean
}
const passages: Passage[] = [
  {
    roots: ['G2', 'Eb2'], thirds: ['Bb3', 'G3'],
    melody: `D4 - - - G4 - - - Bb4 - A4 - G4 - D4 -
             Eb4 - - - G4 - - - Bb4 - - - A4 - G4 -`,
    response: `. . Bb3 . . . D4 . . . G4 . . . F4 .
               . . G3 . . . Bb3 . . . Eb4 . . . D4 .`,
  },
  {
    roots: ['Bb2', 'F2'], thirds: ['D4', 'A3'],
    melody: `F4 - - - Bb4 - D5 - C5 - - - Bb4 - A4 -
             G4 - A4 - C5 - - - A4 - - - F4 - - -`,
    response: `. . D4 . . . F4 . . . Bb4 . . . A4 .
               . . A3 . . . C4 . . . F4 . . . Eb4 .`,
  },
  {
    roots: ['C3', 'D2'], thirds: ['Eb4', 'F#3'],
    melody: `Eb4 - G4 - C5 - - - Bb4 - G4 - Eb4 - G4 -
             F#4 - - - A4 - - - C5 - Bb4 - A4 - F#4 -`,
    response: `. . G3 . . . C4 . . . Eb4 . . . G4 .
               . . A3 . . . D4 . . . F#4 . . . C4 .`,
  },
  {
    roots: ['G2', 'D2'], thirds: ['Bb3', 'F#3'],
    melody: `G4 - - - D4 - G4 - Bb4 - A4 - G4 - - -
             A4 - - - F#4 - D4 - . . D4 - F#4 - A4 -`,
    response: `. . D4 . . . Bb3 . . . G3 . . . D4 .
               . . D4 . . . A3 . . . F#3 . . . A3 .`,
  },
  {
    roots: ['Eb2', 'Bb2'], thirds: ['G3', 'D4'], lift: true,
    melody: `G4 - Bb4 - Eb5 - - - D5 - - - Bb4 - G4 -
             F4 - Bb4 - D5 - - - F5 - Eb5 - D5 - Bb4 -`,
    response: `. . Eb4 . . . G4 . . . Bb4 . . . G4 .
               . . Bb3 . . . D4 . . . F4 . . . D4 .`,
  },
  {
    roots: ['C3', 'F2'], thirds: ['Eb4', 'A3'], lift: true,
    melody: `G4 - - - C5 - Eb5 - D5 - C5 - Bb4 - G4 -
             A4 - - - C5 - F5 - Eb5 - D5 - C5 - A4 -`,
    response: `. . C4 . . . Eb4 . . . G4 . . . Eb4 .
               . . F4 . . . A4 . . . C5 . . . A4 .`,
  },
  {
    roots: ['Bb2', 'G2'], thirds: ['D4', 'Bb3'], lift: true,
    melody: `D5 - - - F5 - - - D5 - C5 - Bb4 - A4 -
             Bb4 - - - D5 - - - C5 - Bb4 - A4 - G4 -`,
    response: `. . F4 . . . Bb4 . . . D5 . . . C5 .
               . . D4 . . . G4 . . . Bb4 . . . A4 .`,
  },
  {
    roots: ['C3', 'D2'], thirds: ['Eb4', 'F#3'], lift: true,
    melody: `Eb5 - D5 - C5 - Bb4 - G4 - - - C5 - Bb4 -
             A4 - C5 - D5 - - - C5 - A4 - F#4 - - -`,
    response: `. . G4 . . . Eb4 . . . C4 . . . G4 .
               . . A3 . . . D4 . . . F#4 . . . A4 .`,
  },
  {
    roots: ['G2', 'Eb2'], thirds: ['Bb3', 'G3'],
    melody: `D4 - G4 - Bb4 - - - A4 - G4 - D4 - F4 -
             G4 - - - Bb4 - - - A4 - G4 - Eb4 - - -`,
    response: `. . Bb3 . . . D4 . . . F4 . . . D4 .
               . . G3 . . . Bb3 . . . D4 . . . Bb3 .`,
  },
  {
    roots: ['Bb2', 'F2'], thirds: ['D4', 'A3'],
    melody: `D4 - F4 - Bb4 - - - D5 - C5 - Bb4 - F4 -
             A4 - C5 - F5 - - - Eb5 - C5 - A4 - F4 -`,
    response: `. . Bb3 . . . D4 . . . F4 . . . D4 .
               . . F3 . . . A3 . . . C4 . . . A3 .`,
  },
  {
    roots: ['C3', 'D2'], thirds: ['Eb4', 'F#3'],
    melody: `G4 - - - Eb4 - G4 - C5 - - - Bb4 - G4 -
             F#4 - A4 - D5 - - - C5 - A4 - F#4 - D4 -`,
    response: `. . Eb4 . . . G4 . . . C5 . . . Bb4 .
               . . D4 . . . F#4 . . . A4 . . . C5 .`,
  },
  {
    roots: ['G2', 'D2'], thirds: ['Bb3', 'F#3'],
    melody: `G4 - - - Bb4 - A4 - G4 - D4 - Bb3 - D4 -
             F#4 - - - A4 - G4 - F#4 - D4 - . . . .`,
    response: `. . D4 . . . Bb3 . . . G3 . . . D4 .
               . . A3 . . . F#3 . . . D3 . . . . .`,
  },
]

export const pastMapBgm: BattleStyle = {
  name: '紫祭の残響',
  sections: passages.map(p => ({
    ...phrase(p.melody),
    bass: p.roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i === 0 || i === 8 ? pitch(root) : 0)),
    bassDur: 7, bassCutoff: 520, snare: Array(16).fill(0),
    arp: p.roots.flatMap((root, bar) => Array.from({ length: 16 }, (_, i) =>
      i === 2 || i === 10 ? pitch(p.thirds[bar]) : i === 6 ? pitch(root) * 5.9932 : i === 14 ? pitch(root) * 4 : 0)),
    pad: p.roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i === 0 ? pitch(root) * 2 : 0)),
  })),
  seq: passages.map((_, i) => i),
}

export const pastBattleBgm: BattleStyle = {
  name: '紫祭の残響 — 灯を継ぐ戦い', replaceBase: false, syncToMap: true,
  // The scheduler uses the map's start step, not the encounter's start step.
  sections: passages.map((p, index): SongSection => ({
    bass: p.roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i % 2 === 0
      ? pitch(root) * (i % 4 === 2 ? 2 : i === 12 ? 1.4983 : 1) : 0)),
    bassDur: 1.65, bassCutoff: p.lift ? 560 : 480,
    drums: Array.from({ length: 32 }, (_, i) => i % 8 === 0 ? 2 : i % 4 === 0 || p.lift && i % 16 === 14 ? 1 : 0),
    snare: Array.from({ length: 32 }, (_, i) => i % 16 === 4 || i % 16 === 12 ? 1 : p.lift && i === 30 ? .7 : 0),
    hatDouble: true, crash: index === 0 || index === 4 || index === 8,
    riff: phrase(p.response).lead,
    ...(p.lift ? { chipArp: pastMapBgm.sections[index].arp!.map(n => n * 2), chipArpVol: .035 } : {}),
  })),
  seq: pastMapBgm.seq,
}

export default pastMapBgm
