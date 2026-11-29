import type { BattleStyle, SongSection } from './battleMusic'

// 学友会の鬼「鬼門の咆哮」— D minor / 140 BPM。
// 3+3+2の踏み込み → 雄大なサビ → 太鼓の応酬 → 対旋律を伴う最終サビ。
// 音源は共通の和太鼓・歪んだベース・矩形波・琴。各行は16分音符で1小節。
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Oni phrases must contain exactly two bars')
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
    if (!note) throw new Error(`Invalid oni note: ${token}`)
    const midi = (Number(note[3]) + 1) * 12 + semitones[note[1]] + (note[2] === 'b' ? -1 : note[2] === '#' ? 1 : 0)
    lead[i] = 440 * 2 ** ((midi - 69) / 12)
    leadDurations[i] = 0.9
    onset = i
  })
  return { lead, leadDurations }
}

const notes = (score: string) => phrase(score).lead
// 2 = 深い「ドン」、1 = 軽い「ドン」。既存の実録サンプルの叩く位置だけを変える。
const drums = (deep: number[], soft: number[]) => Array.from({ length: 32 }, (_, i) => deep.includes(i) ? 2 : soft.includes(i) ? 1 : 0)
const stomp = drums([0, 6, 12, 16, 22, 28], [4, 10, 14, 20, 26, 30])
const march = drums([0, 8, 16, 24], [4, 12, 14, 20, 28, 30])
const charge = drums([0, 8, 16, 24], [4, 12, 20, 26, 28, 30, 31])
const halfTime = [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]
const backbeat = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
const roll = [...backbeat, 0, 0, 0, 0, 0.7, 0, 0, 0, 0.8, 0, 0.85, 0, 0.9, 0.95, 1, 0]

const challenge: SongSection = {
  bass: notes(`D2 . . . . . . . D2 . . . . . A2 .
               D2 . . . . . . . Eb2 . . . A1 . . .`),
  bassDur: 4.5, bassCutoff: 420, snare: halfTime,
  drums: drums([0, 8, 16, 28], [6, 12, 14, 20, 22, 24, 26, 30]),
  pad: notes(`D3 . . . . . . . . . . . . . . .
              D3 . . . . . . . . . . . . . . .`),
  ...phrase(`. . . . D4 - Eb4 - A3 - - - D4 - - -
             . . F4 - Eb4 - D4 - A3 - - - C4 - D4 -`),
}
const advance: SongSection = {
  bass: notes(`D2 . . . . . D2 . . . . . A2 . C3 .
               Eb2 . . . . . Eb2 . . . . . Bb2 . A2 .`),
  bassDur: 2.7, bassCutoff: 480, snare: halfTime, drums: stomp,
  riff: notes(`D3 . . . . . D3 . . . . . A3 . . .
               Eb3 . . . . . Eb3 . . . . . Bb3 . . .`),
  ...phrase(`D4 - - . Eb4 - D4 - A3 - - . C4 - D4 -
             G4 - - . F4 - Eb4 - Bb3 - - . D4 - Eb4 -`),
}
const answer: SongSection = {
  bass: notes(`D2 . . . . . D2 . . . . . A2 . F2 .
               C2 . . . . . C2 . . . . . G2 . A2 .`),
  bassDur: 2.7, bassCutoff: 480, snare: halfTime, drums: stomp,
  riff: notes(`D3 . . . . . F3 . . . . . A3 . . .
               C3 . . . . . E3 . . . . . G3 . . .`),
  ...phrase(`A4 - - . G4 - F4 - D4 - - . F4 - A4 -
             G4 - - . E4 - D4 - C4 - - . E4 - G4 -`),
}
const lift: SongSection = {
  bass: notes(`G2 . . . D3 . . . G2 . . . D3 . F3 .
               Bb2 . . . F3 . . . Bb2 . . . F3 . A3 .`),
  bassDur: 2.8, bassCutoff: 490, snare: backbeat, drums: march,
  ...phrase(`D4 - - - G4 - A4 - Bb4 - - - A4 - G4 -
             F4 - - - Bb4 - C5 - D5 - - - C5 - Bb4 -`),
  arp: notes(`. . G4 . . . D5 . . . Bb4 . . . A4 .
              . . Bb4 . . . F5 . . . D5 . . . C5 .`),
}
const breakGate: SongSection = {
  bass: notes(`C3 . G3 . C3 . G3 . C3 . G3 . Bb2 . G2 .
               A2 . E3 . A2 . E3 . A2 . E3 . A2 . . .`),
  bassDur: 1.7, bassCutoff: 520, snare: roll, drums: charge, hatDouble: true,
  ...phrase(`G4 - - - C5 - D5 - E5 - - - D5 - C5 -
             C#5 - - - E5 - F5 - E5 - C#5 - A4 - . .`),
  // ドミナント上で音を詰め、最後の8分休符をサビの踏み込みにつなげる。
  arp: notes(`C4 . E4 . G4 . C5 . E5 . G5 . E5 . C5 .
              A3 C#4 E4 A4 C#5 E5 A5 E5 C#5 A4 E4 C#4 A3 . . .`),
}

// サビの核: 長いD → 短いA → C、下降する応答。4小節で一つの旋律。
const chorusCall: SongSection = {
  bass: notes(`D2 . D3 . A2 . D3 . D2 . D3 . A2 . C3 .
               Bb1 . Bb2 . F2 . Bb2 . Bb1 . Bb2 . F2 . A2 .`),
  bassDur: 1.85, bassCutoff: 560, snare: backbeat, drums: march, hatDouble: true, crash: true,
  pad: notes(`D3 . . . . . . . . . . . . . . .
              Bb2 . . . . . . . . . . . . . . .`),
  ...phrase(`D5 - - - - - A4 - C5 - - - Bb4 - A4 -
             F5 - - - - - E5 - D5 - - - C5 - A4 -`),
  arp: notes(`. . D4 . . . F4 . . . A4 . . . D5 .
              . . Bb3 . . . D4 . . . F4 . . . Bb4 .`),
}
const chorusReply: SongSection = {
  bass: notes(`G2 . G3 . D3 . G3 . G2 . G3 . Bb2 . D3 .
               A2 . A3 . E3 . A3 . A2 . A3 . C#3 . E3 .`),
  bassDur: 1.85, bassCutoff: 560, snare: backbeat, drums: march, hatDouble: true,
  pad: notes(`G3 . . . . . . . . . . . . . . .
              A3 . . . . . . . . . . . . . . .`),
  ...phrase(`Bb4 - - - D5 - - - G5 - F5 - D5 - Bb4 -
             A4 - C#5 - E5 - - - C#5 - Bb4 - A4 - - -`),
  arp: notes(`. . G4 . . . Bb4 . . . D5 . . . Bb4 .
              . . A4 . . . C#5 . . . E5 . . . C#5 .`),
}
const chorusRise: SongSection = {
  ...chorusCall, crash: false,
  ...phrase(`D5 - - - - - F5 - A5 - - - G5 - F5 -
             D5 - F5 - Bb5 - - - A5 - F5 - D5 - - -`),
}
const chorusClose: SongSection = {
  bass: notes(`G2 . G3 . D3 . G3 . A2 . A3 . E3 . C#3 .
               D2 . D3 . A2 . F2 . D2 . A2 . D3 . . .`),
  bassDur: 1.85, bassCutoff: 560, snare: roll, drums: march, hatDouble: true,
  pad: notes(`G3 . . . . . . . A3 . . . . . . .
              D3 . . . . . . . . . . . . . . .`),
  ...phrase(`G5 - F5 - D5 - Bb4 - A4 - C#5 - E5 - C#5 -
             D5 - - - A4 - F4 - D4 - - - - - . .`),
}

const drumDuel: SongSection = {
  bass: notes(`D2 . . . . . . . . . . . D2 . . .
               Eb2 . . . . . . . . . . . A1 . . .`),
  bassDur: 5.5, bassCutoff: 400, snare: halfTime,
  drums: drums([0, 12, 16, 28], [4, 20]),
  taiko: notes(`. . . . . . D3 . . . A2 . . . D3 .
                . . . . . . Eb3 . . . Bb2 . . . A2 .`),
  ...phrase(`D4 - - - . . . . . . . . A3 - - -
             Eb4 - - - . . . . . . . . A3 - - -`),
}
const rally: SongSection = {
  ...advance, snare: backbeat,
  ...phrase(`D4 - F4 - A4 - - . G4 - F4 - D4 - - .
             Eb4 - G4 - Bb4 - - . A4 - G4 - Eb4 - - .`),
  taiko: notes(`. . . . . . . . . . D3 . . . A2 .
                . . . . . . . . . . Eb3 . . . Bb2 .`),
}
const finalCharge: SongSection = {
  ...breakGate,
  bass: notes(`G2 . D3 . G2 . D3 . Bb2 . F3 . Bb2 . F3 .
               A2 . E3 . A2 . E3 . A2 . E3 . A2 . . .`),
  ...phrase(`D5 - - - G5 - - - F5 - D5 - Bb4 - D5 -
             C#5 - E5 - A5 - - - G5 F5 E5 C#5 A4 - . .`),
}
// 最終サビは主旋律と中音の対旋律の二声。共通のロック音色のまま厚みを増す。
const finalCall: SongSection = {
  ...chorusCall,
  riff: notes(`. . F4 . . . A4 . D4 . . . F4 . E4 .
               . . D4 . . . F4 . Bb3 . . . D4 . C4 .`),
}
const finalReply: SongSection = {
  ...chorusReply,
  riff: notes(`. . D4 . . . G4 . Bb4 . . . G4 . F4 .
               E4 . . . A4 . G4 . E4 . . . C#4 . E4 .`),
}
const finalRise: SongSection = {
  ...chorusRise, crash: true,
  riff: notes(`F4 . A4 . D5 . . . . . A4 . F4 . D4 .
               D4 . F4 . Bb4 . . . . . F4 . D4 . Bb3 .`),
}
const finalClose: SongSection = {
  ...chorusClose,
  ...phrase(`G5 - F5 - D5 - Bb4 - A4 - C#5 - E5 - A5 -
             D5 - - - - - F5 - A5 - - - D5 - - -`),
  riff: notes(`D4 . . . G4 . . . E4 . . . C#4 . . .
               F4 . . . A4 . . . D4 . . . F4 . E4 .`),
}
const returnToGate: SongSection = {
  ...advance,
  bass: notes(`D2 . . . . . D2 . . . . . A2 . C3 .
               A1 . . . . . A1 . . . . . E2 . A2 .`),
  drums: drums([0, 6, 12, 16, 24], [4, 10, 14, 20, 28, 30]),
  riff: notes(`D3 . . . . . F3 . . . . . D3 . . .
               A2 . . . . . C#3 . . . . . E3 . . .`),
  ...phrase(`D4 - - . Eb4 - D4 - A3 - - . C4 - D4 -
             C#4 - - . Bb3 - A3 - E3 - - - A3 - . .`),
}

const oniBattleBgm: BattleStyle = {
  name: '鬼門の咆哮',
  replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [challenge, advance, answer, lift, breakGate, chorusCall, chorusReply, chorusRise, chorusClose, drumDuel, rally, finalCharge, finalCall, finalReply, finalRise, finalClose, returnToGate],
  // 34小節 / 約58秒。約17秒でサビ、約31秒で太鼓の応酬、約41秒で最終サビ。
  seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
}

export default oniBattleBgm
