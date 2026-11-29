import type { BattleStyle, SongSection } from './battleMusic'

// 地球版 魔法学園「星降る魔法劇場」— B minor / D major, 140 BPM, 42 bars.
// The existing square lead, driven bass, taiko and triangle/pulse arpeggios
// accompany the whole show. One row is one bar of sixteenths; '-' ties a note.
function pitch(token: string) {
  const match = /^([A-G])([#b]?)([1-7])$/.exec(token)
  if (!match) throw new Error(`Invalid magic-show note: ${token}`)
  const semitone: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  const midi = (Number(match[3]) + 1) * 12 + semitone[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0)
  return 440 * 2 ** ((midi - 69) / 12)
}
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Magic-show phrases must contain two bars')
  const lead = Array<number>(32).fill(0), leadDurations = [...lead]
  let onset = -1
  tokens.forEach((token, i) => {
    if (token === '.') { onset = -1; return }
    if (token === '-') {
      if (onset < 0) throw new Error('A magic-show tie must follow a note')
      leadDurations[onset]++
    } else {
      lead[i] = pitch(token)
      leadDurations[i] = 0.9
      onset = i
    }
  })
  return { lead, leadDurations }
}
const notes = (score: string) => phrase(score).lead
const hits = (deep: number[], soft: number[]) => Array.from({ length: 32 }, (_, i) => deep.includes(i) ? 2 : soft.includes(i) ? 1 : 0)
const light = hits([0, 16], [8, 24, 30])
const dance = hits([0, 8, 16, 24], [6, 14, 22, 28, 30])
const march = hits([0, 8, 16, 24], [4, 12, 20, 28, 30])
const snare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
const half = [0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0, 0, 0, 0, 0, 0, 0]
const roll = [...snare, 0, 0, 0, 0, 0.8, 0, 0, 0, 0.7, 0, 0.8, 0, 0.85, 0.9, 1, 0]
const bass = (roots: [string, string], full = false) => ({
  bass: roots.flatMap(root => Array.from({ length: 16 }, (_, i) =>
    (full ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 8, 11, 14]).includes(i)
      ? pitch(root) * (full && i % 4 === 2 ? 2 : i === 14 ? 1.4983 : 1) : 0)),
  bassDur: full ? 1.85 : 1.5, bassCutoff: full ? 570 : 460,
})
const pad = (roots: [string, string]) => roots.flatMap(root => Array.from({ length: 16 }, (_, i) => i === 0 ? pitch(root) : 0))

const curtain: SongSection = {
  bass: notes(`B2 . . . . . . . F#2 . . . . . . .
               G2 . . . . . . . F#2 . . . . . . .`),
  bassDur: 5, bassCutoff: 400, snare: half, drums: light,
  pad: pad(['B3', 'G3']),
  ...phrase(`B3 - - - . . D4 - F#4 - - - E4 - D4 -
             B3 - - - . . D4 - A#3 - C#4 - F#4 - . .`),
  arp: notes(`. . B4 . . . F#5 . . . D5 . . . F#5 .
              . . G4 . . . D5 . . . A#4 . . . C#5 .`),
}
const invitation: SongSection = {
  ...bass(['B2', 'F#2']), snare, drums: light,
  ...phrase(`D4 - F#4 - B4 - - - A4 - F#4 - D4 - C#4 -
             A#3 - C#4 - F#4 - - - G4 - F#4 - C#4 - A#3 -`),
  arp: notes(`. . B4 . . . D5 . . . F#5 . . . D5 .
              . . F#4 . . . A#4 . . . C#5 . . . E5 .`),
}
// The short-short-long call and its falling answer are the show's own motif.
const cardsA: SongSection = {
  ...bass(['B2', 'G2']), snare, drums: dance,
  ...phrase(`B3 - D4 - F#4 - - . E4 - D4 - . . C#4 B3
             B3 - D4 - G4 - - . F#4 - E4 - D4 - B3 -`),
  arp: notes(`. . F#4 . . . B4 . . . D5 . . . B4 .
              . . D4 . . . G4 . . . B4 . . . G4 .`),
}
const cardsB: SongSection = {
  ...bass(['E2', 'F#2']), snare, drums: dance,
  ...phrase(`G4 - B4 - E5 - - . D5 - B4 - G4 - F#4 -
             A#4 - C#5 - F#5 - - . E5 - C#5 - A#4 - F#4 -`),
  arp: notes(`. . E4 . . . G4 . . . B4 . . . G4 .
              . . F#4 . . . A#4 . . . C#5 . . . A#4 .`),
}
const levitation: SongSection = {
  ...bass(['G2', 'A2']), snare, drums: march,
  ...phrase(`D4 - - - G4 - A4 - B4 - - - A4 - G4 -
             E4 - - - A4 - B4 - C#5 - - - B4 - A4 -`),
  arp: notes(`G4 . B4 . D5 . B4 . G4 . B4 . D5 . G5 .
              A4 . C#5 . E5 . C#5 . A4 . C#5 . E5 . A5 .`),
}
const raiseCurtain: SongSection = {
  ...bass(['E2', 'F#2'], true), snare: roll, drums: march, hatDouble: true,
  ...phrase(`B4 - D5 - E5 - - - D5 - B4 - G4 - B4 -
             A#4 - C#5 - F#5 - - - E5 - C#5 - A#4 - . .`),
  chipArp: notes(`E4 . G4 . B4 . E5 . G4 . B4 . E5 . G5 .
                  F#4 A#4 C#5 F#5 A#4 C#5 F#5 A#5 C#5 F#5 A#5 C#6 F#5 . . .`),
  chipArpVol: 0.045,
}

const chorusA: SongSection = {
  ...bass(['G2', 'D2'], true), snare, drums: march, hatDouble: true, crash: true,
  pad: pad(['G3', 'D3']),
  ...phrase(`B4 - - - D5 - - - G5 - F#5 - E5 - D5 -
             F#5 - - - - - E5 - D5 - A4 - F#4 - A4 -`),
  arp: notes(`. . G4 . . . B4 . . . D5 . . . B4 .
              . . D4 . . . F#4 . . . A4 . . . F#4 .`),
}
const chorusB: SongSection = {
  ...bass(['E2', 'F#2'], true), snare, drums: march, hatDouble: true,
  pad: pad(['E3', 'F#3']),
  ...phrase(`G4 - B4 - E5 - - - F#5 - E5 - D5 - B4 -
             C#5 - - - F#5 - - - E5 - C#5 - A#4 - C#5 -`),
  arp: notes(`. . E4 . . . G4 . . . B4 . . . G4 .
              . . F#4 . . . A#4 . . . C#5 . . . A#4 .`),
}
const chorusC: SongSection = {
  ...bass(['B2', 'A2'], true), snare, drums: march, hatDouble: true,
  pad: pad(['B3', 'A3']),
  ...phrase(`D5 - F#5 - B5 - - - A5 - F#5 - E5 - D5 -
             C#5 - E5 - A5 - - - G5 - E5 - D5 - C#5 -`),
  arp: notes(`. . B4 . . . D5 . . . F#5 . . . D5 .
              . . A4 . . . C#5 . . . E5 . . . C#5 .`),
}
const chorusD: SongSection = {
  ...bass(['G2', 'F#2'], true), snare: roll, drums: march, hatDouble: true,
  pad: pad(['G3', 'F#3']),
  ...phrase(`B4 - D5 - G5 - F#5 - E5 - D5 - B4 - G4 -
             A#4 - C#5 - F#5 - E5 - C#5 - A#4 - F#4 - . .`),
  arp: notes(`. . G4 . . . B4 . . . D5 . . . B4 .
              . . F#4 . . . A#4 . . . C#5 . . . E5 .`),
}

// A small, suspended interlude lets the final tutti feel larger.
const stardust: SongSection = {
  bass: notes(`B2 . . . . . . . F#2 . . . . . . .
               G2 . . . . . . . D3 . . . . . . .`),
  bassDur: 4.8, bassCutoff: 370, snare: half, drums: light,
  pad: pad(['B3', 'G3']),
  ...phrase(`F#4 - - - . . D4 - B3 - - - . . D4 -
             G4 - - - . . F#4 - D4 - - - . . B3 -`),
  arp: notes(`. . B4 . D5 . F#5 . B5 . F#5 . D5 . B4 .
              . . G4 . B4 . D5 . G5 . D5 . B4 . G4 .`),
}
const mirror: SongSection = {
  ...bass(['C#2', 'F#2']), snare: half, drums: light,
  bass: bass(['C#2', 'F#2']).bass.map((n, i) => i === 14 ? pitch('G2') : n),
  ...phrase(`E4 - G4 - C#5 - - . B4 - G4 - E4 - C#4 -
             A#3 - C#4 - E4 - G4 - F#4 - E4 - C#4 - A#3 -`),
  arp: notes(`. . C#5 . . . E5 . . . G5 . . . E5 .
              . . A#4 . . . C#5 . . . E5 . . . G5 .`),
}
const staircase: SongSection = {
  ...raiseCurtain,
  ...phrase(`G4 - B4 - D5 - E5 - G5 - F#5 - E5 - D5 -
             C#5 - A#4 - C#5 - F#5 - A#5 - G5 - F#5 - . .`),
}
const counterA = notes(`. . B3 . . . D4 . G4 . . . D4 . B3 .
                        . . F#3 . . . A3 . D4 . . . A3 . F#3 .`)
const counterB = notes(`. . G3 . . . B3 . E4 . . . B3 . G3 .
                        . . A#3 . . . C#4 . F#4 . . . E4 . C#4 .`)
const finalA: SongSection = { ...chorusA, riff: counterA }
const finalB: SongSection = { ...chorusB, riff: counterB }
const finalC: SongSection = {
  ...chorusC, crash: true,
  chipArp: notes(`. . D5 . . . F#5 . . . B5 . . . F#5 .
                  . . C#5 . . . E5 . . . A5 . . . E5 .`),
  chipArpVol: 0.045,
}
const finalD: SongSection = { ...chorusD, riff: [...counterA.slice(0, 16), ...counterB.slice(16)] }
const curtainCall: SongSection = {
  ...bass(['G2', 'B2'], true), snare, drums: march, crash: true,
  pad: pad(['G3', 'B3']),
  ...phrase(`D5 - B4 - G4 - B4 - D5 - E5 - F#5 - G5 -
             F#5 - - - D5 - B4 - F#4 - D4 - B3 - - -`),
}
const returnToStage: SongSection = {
  ...bass(['E2', 'F#2']), snare: half, drums: light,
  ...phrase(`E4 - G4 - B4 - - . A4 - G4 - E4 - C#4 -
             A#3 - C#4 - F#4 - E4 - C#4 - A#3 - . . . .`),
  arp: notes(`. . E4 . . . G4 . . . B4 . . . G4 .
              . . F#4 . . . A#4 . . . C#5 . . . . .`),
}

const magicBattleBgm: BattleStyle = {
  name: '星降る魔法劇場', replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [curtain, invitation, cardsA, cardsB, levitation, raiseCurtain,
    chorusA, chorusB, chorusC, chorusD, stardust, mirror, staircase,
    finalA, finalB, finalC, finalD, curtainCall, returnToStage],
  // 24 seconds: main chorus; 48 seconds: final chorus; 72 seconds: loop.
  seq: [0, 1, 2, 3, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 15, 17, 18],
}

export default magicBattleBgm
