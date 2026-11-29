import type { BattleStyle, SongSection } from './battleMusic'

// Scores share instruments, not melodies. Each booth supplies its own verse,
// four-bar chorus, harmony and groove. One token = an eighth note; a/b splits
// it into sixteenths, '-' sustains, '.' rests. Numbers are scale degrees.
export type Groove = 'drive' | 'gallop' | 'stomp' | 'offbeat' | 'breaks' | 'taiko' | 'motor'
export interface BoothScore {
  id: string
  name: string
  key: string
  mode: 'minor' | 'major' | 'dorian' | 'phrygian' | 'harmonic' | 'mixolydian'
  groove: Groove
  form: 'anthem' | 'chase' | 'duel' | 'rondo'
  color: 'riff' | 'bells' | 'taiko' | 'chip'
  verse: [string, string]
  chorus: [string, string, string, string]
  bridge: [string, string]
  chords: [number, number, number, number, number, number]
}

const scales = {
  minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
}
const roots: Record<string, number> = { C: 60, 'C#': 61, D: 62, Eb: 63, E: 64, F: 53, 'F#': 54, G: 55, Ab: 56, A: 57, Bb: 58, B: 59 }
const bassSteps: Record<Groove, number[]> = {
  drive: [0, 2, 4, 6, 8, 10, 12, 14], gallop: [0, 3, 4, 6, 7, 8, 11, 12, 14, 15],
  stomp: [0, 6, 8, 12], offbeat: [0, 3, 6, 10, 12, 14],
  breaks: [0, 2, 7, 8, 11, 14], taiko: [0, 6, 10, 12], motor: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
}
const kickSteps: Record<Groove, number[]> = {
  drive: [0, 8, 10], gallop: [0, 6, 8, 14], stomp: [0, 6, 12],
  offbeat: [0, 6, 10], breaks: [0, 7, 10, 14], taiko: [0, 6, 10], motor: [0, 4, 8, 12],
}
const sequences = {
  anthem: [0, 1, 2, 1, 3, 4, 5, 6, 5, 6, 7, 4, 8, 9, 8, 10],
  chase: [0, 1, 2, 3, 5, 6, 2, 4, 5, 6, 7, 4, 8, 9, 10],
  duel: [0, 1, 2, 1, 3, 4, 5, 6, 7, 2, 4, 8, 9, 8, 9, 10],
  rondo: [0, 5, 6, 1, 2, 3, 4, 5, 6, 7, 2, 4, 8, 9, 10],
}

export function composeBoothBgm(score: BoothScore): BattleStyle {
  const scale = scales[score.mode]
  const note = (degree: number, octave = 0) => {
    const d = degree - 1
    const midi = roots[score.key] + scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + octave)
    return 440 * 2 ** ((midi - 69) / 12)
  }
  const phrase = (bars: readonly string[]) => {
    const lead: number[] = [], leadDurations: number[] = []
    let onset = -1
    for (const bar of bars) {
      const beats = bar.trim().split(/\s+/)
      if (beats.length !== 8) throw new Error(`${score.id}: bar needs eight eighth-note tokens: ${bar}`)
      for (const beat of beats) {
        const parts = beat.split('/')
        if (parts.length > 2) throw new Error(`${score.id}: invalid subdivision ${beat}`)
        for (const token of parts) {
          const duration = 2 / parts.length
          if (token === '-') {
            if (onset < 0) throw new Error(`${score.id}: orphan tie`)
            leadDurations[onset] += duration
          } else if (token === '.') onset = -1
          else {
            const degree = Number(token)
            if (!Number.isInteger(degree) || degree < 1 || degree > 15) throw new Error(`${score.id}: invalid degree ${token}`)
            onset = lead.length
          }
          lead.push(token === '.' || token === '-' ? 0 : note(Number(token)))
          leadDurations.push(token === '.' || token === '-' ? 0 : duration - 0.1)
          if (duration === 2) { lead.push(0); leadDurations.push(0) }
        }
      }
    }
    return { lead, leadDurations }
  }
  const backing = (chords: number[], energy: 'verse' | 'build' | 'chorus' | 'break'): SongSection => {
    const full = energy === 'chorus'
    const quiet = energy === 'break'
    const bass = Array<number>(32).fill(0), drums = [...bass], snare = [...bass], pad = [...bass], arp = [...bass]
    chords.forEach((chord, bar) => {
      const start = bar * 16
      const positions = quiet ? [0, 8, 14] : full ? bassSteps[score.groove].concat([2, 10]) : bassSteps[score.groove]
      for (const i of positions) bass[start + i] = note(chord + (full && i % 4 === 2 ? 7 : i === 14 ? 4 : 0), -2)
      for (const i of quiet ? [0, 12] : kickSteps[score.groove]) drums[start + i] = i === 0 || i === 8 ? 2 : 1
      for (const i of full ? [4, 12] : score.groove === 'stomp' || quiet ? [8] : [4, 12]) snare[start + i] = 1
      if (full || energy === 'build') { drums[start + 4] ||= 1; drums[start + 12] ||= 1 }
      if (full || quiet) pad[start] = note(chord, -1)
      for (const [j, i] of (full ? [2, 6, 10, 14] : [6, 14]).entries()) arp[start + i] = note(chord + [0, 2, 4, 6][j], full ? 1 : 0)
    })
    return {
      bass, bassDur: quiet ? 3.4 : score.groove === 'stomp' ? 2.3 : 1.55,
      bassCutoff: quiet ? 380 : full ? 580 : 470,
      snare, drums, hatDouble: full || score.groove === 'motor' || score.groove === 'gallop',
      ...(full || quiet ? { pad } : {}),
      ...(score.color === 'bells' ? { arp } : {}),
      ...(score.color === 'chip' && full ? { chipArp: arp, chipArpVol: 0.045 } : {}),
      ...(score.color === 'taiko' ? { taiko: drums.map((hit, i) => hit && i % 8 === 6 ? note(chords[Math.floor(i / 16)], -2) : 0) } : {}),
    }
  }
  const verseChords = score.chords.slice(0, 2)
  const chorusChords = score.chords.slice(2)
  const verse: SongSection = { ...backing(verseChords, 'verse'), ...phrase(score.verse) }
  const reply: SongSection = { ...backing([...verseChords].reverse(), 'verse'), ...phrase([...score.verse].reverse()) }
  const intro: SongSection = { ...backing(verseChords, 'break'), ...phrase(score.verse), crash: true }
  // Leave space after the opening call before the full rhythm section enters.
  intro.lead = intro.lead!.map((n, i) => i >= 12 && i < 16 || i >= 28 ? 0 : n)
  intro.leadDurations = intro.leadDurations!.map((d, i) => Math.min(d, i < 12 ? 12 - i : i < 28 ? 28 - i : 0))
  const build: SongSection = { ...backing([4, 5], 'build'), ...phrase(score.bridge) }
  const launch: SongSection = {
    ...backing([4, 5], 'build'), ...phrase(score.bridge), hatDouble: true,
    snare: Array.from({ length: 32 }, (_, i) => i >= 24 ? (i % 2 === 0 ? 0.8 : 0.5) : i % 16 === 4 || i % 16 === 12 ? 1 : 0),
  }
  const chorusA: SongSection = { ...backing(chorusChords.slice(0, 2), 'chorus'), ...phrase(score.chorus.slice(0, 2)), crash: true }
  const chorusB: SongSection = { ...backing(chorusChords.slice(2), 'chorus'), ...phrase(score.chorus.slice(2)) }
  const breakdown: SongSection = { ...backing([6, 4], 'break'), ...phrase(score.bridge) }
  const finale = (section: SongSection, chords: number[]) => ({
    ...section, crash: true,
    // Answer the held melody with a middle-register counterline in the final chorus.
    riff: Array.from({ length: 32 }, (_, i) => [3, 7, 11, 15].includes(i % 16) ? note(chords[Math.floor(i / 16)] + [2, 4, 0, 4][Math.floor(i % 16 / 4)], -1) : 0),
  })
  const turn: SongSection = { ...backing([verseChords[0], 5], 'build'), ...phrase([score.verse[0], score.bridge[1]]) }
  // A short pickup leaves room for the opening downbeat on every loop.
  turn.bass = turn.bass.map((n, i) => i >= 30 ? 0 : n)
  turn.lead = turn.lead!.map((n, i) => i >= 30 ? 0 : n)
  turn.leadDurations = turn.leadDurations!.map((d, i) => Math.max(0, Math.min(d, 30 - i)))
  return {
    name: score.name, replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
    sections: [intro, verse, reply, build, launch, chorusA, chorusB, breakdown, finale(chorusA, chorusChords.slice(0, 2)), finale(chorusB, chorusChords.slice(2)), turn],
    seq: sequences[score.form],
  }
}
