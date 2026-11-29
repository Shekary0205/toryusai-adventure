import type { BattleStyle, SongSection } from './battleMusic'

// 試聴用オリジナル「反撃の鼓動」— E minor / 164 BPM / 48小節。
// 独立した試聴曲。ゲームへの割り当てはせず、音源は既存の戦闘用シンセを使う。
export const OVERDRIVE_BPM = 164

// 1行=16分音符で1小節、.=休符、-=直前の音を伸ばす。
function phrase(score: string) {
  const tokens = score.trim().split(/\s+/)
  if (tokens.length !== 32) throw new Error('Overdrive phrases must contain exactly two bars')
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
    if (!note) throw new Error(`Invalid overdrive note: ${token}`)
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
const rockBeat = drums([0, 8, 10, 16, 22, 24], [4, 12, 20, 28, 30])
const pushBeat = drums([0, 6, 8, 16, 22, 24, 26], [4, 12, 14, 20, 28, 30])
const backbeat = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
const fill = [...backbeat, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0.65, 0, 1, 0, 0.8, 0.9]
const roll = [...backbeat, 0, 0, 0, 0, 0.8, 0, 0.8, 0, 0.85, 0, 0.9, 0.95, 1, 1, 0, 0]

// 主題は上昇する分散音と裏拍の切れ目を組み合わせた独自の2小節リフ。
const mainRiff = phrase(`E4 - G4 B4 . A4 - G4 D5 - B4 A4 . G4 F#4 -
                         E4 - B4 A4 . G4 - E4 F#4 G4 A4 . B4 - D5 -`)
const riffBass = notes(`E2 . B2 . E3 . E2 . G2 . B2 . D3 . B2 .
                       E2 . E3 . B2 . G2 . E2 . F#2 . G2 . B2 .`)
const rhythmRiff = notes(`E3 . . . B3 . E3 . . . G3 . B3 . . .
                         E3 . . . B3 . G3 . . . E3 . F#3 . . .`)
const ignition: SongSection = {
  bass: notes(`. . . . . . . . . . . . . . . .
               E2 . . . B2 . E2 . . . G2 . B2 . . .`),
  bassDur: 1.7, bassCutoff: 620,
  snare: [...empty().slice(0, 24), 0, 0, 0.65, 0, 1, 0, 0.8, 0.9],
  drums: drums([0, 16, 24], [20, 28, 30]),
  ...phrase(`E3 - G3 B3 . A3 - G3 D4 - B3 A3 . G3 F#3 -
             E3 - B3 A3 . G3 - E3 F#3 G3 A3 . B3 - D4 -`),
}
const riffBand: SongSection = {
  bass: riffBass, bassDur: 1.6, bassCutoff: 620,
  snare: backbeat, drums: rockBeat, hatDouble: true, crash: true,
  ...mainRiff, riff: rhythmRiff,
}
const riffAnswer: SongSection = {
  ...riffBand, crash: false, snare: fill,
  bass: notes(`C2 . G2 . C3 . C2 . E2 . G2 . B2 . G2 .
               B1 . F#2 . B2 . A2 . F#2 . D#2 . F#2 . B2 .`),
  ...phrase(`E4 - G4 C5 . B4 - G4 E5 - D5 C5 . B4 A4 -
             F#4 - A4 B4 . D#5 - F#5 E5 D#5 B4 . A4 - F#4 -`),
  riff: notes(`C3 . . . G3 . C3 . . . E3 . G3 . . .
               B2 . . . F#3 . B2 . . . D#3 . F#3 . . .`),
}
const verseCall: SongSection = {
  bass: notes(`E2 . E3 . B2 . G2 . E2 . B2 . D3 . B2 .
               G2 . G3 . D3 . B2 . G2 . D3 . F#3 . D3 .`),
  bassDur: 1.7, bassCutoff: 580, snare: backbeat, drums: rockBeat, hatDouble: true,
  ...phrase(`G4 - - - B4 - A4 - G4 . E4 . F#4 G4 A4 .
             B4 - - - D5 - B4 - A4 . G4 . B4 - D5 -`),
  riff: notes(`E3 . G3 B3 . A3 . G3 E3 . . . B3 . . .
               G3 . B3 D4 . C4 . B3 G3 . . . D4 . . .`),
}
const verseReply: SongSection = {
  ...verseCall, snare: fill,
  bass: notes(`C3 . G2 . E3 . G2 . C3 . E3 . G3 . E3 .
               B2 . F#2 . D#3 . F#2 . B2 . D#3 . F#3 . A3 .`),
  ...phrase(`E5 - D5 - C5 - B4 - G4 . A4 . B4 C5 D5 .
             D#5 - F#5 - E5 - D#5 - B4 . A4 . F#4 - B4 -`),
  riff: notes(`C3 . E3 G3 . F#3 . E3 C3 . . . G3 . . .
               B2 . D#3 F#3 . E3 . D#3 B2 . . . F#3 . . .`),
}
const climb: SongSection = {
  bass: notes(`A2 . E3 . A2 . C3 . A2 . E3 . A2 . G3 .
               C3 . G3 . C3 . E3 . C3 . G3 . C3 . B3 .`),
  bassDur: 1.6, bassCutoff: 620, snare: fill, drums: pushBeat, hatDouble: true,
  ...phrase(`E4 - A4 - C5 - - - B4 - A4 - G4 - E4 -
             G4 - C5 - E5 - - - D5 - C5 - B4 - G4 -`),
  arp: notes(`A3 . E4 . C4 . E4 . A4 . E4 . C4 . E4 .
              C4 . G4 . E4 . G4 . C5 . G4 . E4 . G4 .`),
}
const launch: SongSection = {
  ...climb, snare: roll,
  bass: notes(`D3 . A3 . D3 . F#3 . D3 . A3 . D3 . C4 .
               B2 . F#3 . B2 . D#3 . F#3 . A3 . B3 . . .`),
  ...phrase(`A4 - D5 - F#5 - - - E5 - D5 - C5 - A4 -
             B4 - D#5 - F#5 - A5 - F#5 E5 D#5 B4 A4 - . .`),
  arp: notes(`D4 . A4 . F#4 . A4 . D5 . A4 . F#4 . A4 .
              B3 D#4 F#4 A4 B4 D#5 F#5 A5 F#5 E5 D#5 B4 A4 . . .`),
}

// サビではリフの短い音型を長い旋律へ展開し、低音側で主題を受け渡す。
const chorusCall: SongSection = {
  bass: notes(`A2 . E3 . A3 . E3 . A2 . C3 . E3 . G3 .
               C3 . G3 . C4 . G3 . C3 . E3 . G3 . B3 .`),
  bassDur: 1.9, bassCutoff: 680, snare: backbeat, drums: pushBeat, hatDouble: true, crash: true,
  ...phrase(`E5 - - - C5 - A4 - B4 - C5 - E5 - G5 -
             G5 - - - E5 - D5 - C5 - B4 - G4 - C5 -`),
  pad: notes(`A3 . . . . . . . . . . . . . . .
              C4 . . . . . . . . . . . . . . .`),
  riff: notes(`A3 . C4 E4 . D4 . C4 G4 . E4 D4 . C4 B3 .
               C4 . E4 G4 . F#4 . E4 B4 . G4 F#4 . E4 D4 .`),
}
const chorusReply: SongSection = {
  ...chorusCall, crash: false,
  bass: notes(`E2 . B2 . E3 . B2 . E2 . G2 . B2 . D3 .
               D2 . A2 . D3 . A2 . D2 . F#2 . A2 . C3 .`),
  ...phrase(`G5 - F#5 - E5 - B4 - D5 - E5 - G5 - - -
             F#5 - E5 - D5 - A4 - C5 - D5 - F#5 - - -`),
  pad: notes(`E3 . . . . . . . . . . . . . . .
              D3 . . . . . . . . . . . . . . .`),
  riff: notes(`E3 . G3 B3 . A3 . G3 D4 . B3 A3 . G3 F#3 .
               D3 . F#3 A3 . G3 . F#3 C4 . A3 G3 . F#3 E3 .`),
}
const chorusLift: SongSection = {
  ...chorusCall, crash: false,
  ...phrase(`A5 - - - G5 - E5 - C5 - E5 - G5 - A5 -
             G5 - E5 - G5 - B5 - C6 - - - B5 - G5 -`),
  arp: notes(`. . A4 . . . E5 . . . C5 . . . E5 .
              . . C5 . . . G5 . . . E5 . . . G5 .`),
}
const chorusClose: SongSection = {
  ...chorusReply, snare: fill,
  bass: notes(`B2 . F#3 . B3 . F#3 . B2 . D#3 . F#3 . A3 .
               E2 . B2 . E3 . G3 . E3 . B2 . G2 . F#2 .`),
  ...phrase(`F#5 - A5 - B5 - F#5 - E5 - D#5 - B4 - A4 -
             G4 - B4 - E5 - - - D5 B4 A4 G4 E4 - - .`),
  pad: notes(`B3 . . . . . . . . . . . . . . .
              E3 . . . . . . . . . . . . . . .`),
  riff: notes(`B2 . D#3 F#3 . E3 . D#3 A3 . F#3 E3 . D#3 C#3 .
               E3 . G3 B3 . A3 . G3 E3 . . . B3 . . .`),
}
const soloCall: SongSection = {
  ...riffBand, crash: false,
  ...phrase(`E5 G5 B5 A5 G5 E5 D5 B4 A4 B4 D5 E5 G5 F#5 E5 .
             B4 D5 E5 G5 A5 Bb5 B5 . A5 G5 E5 D5 B4 A4 G4 .`),
  riff: rhythmRiff,
}
const soloReply: SongSection = {
  ...riffAnswer,
  ...phrase(`G4 B4 C5 E5 G5 E5 D5 C5 B4 C5 D5 E5 F#5 G5 A5 .
             F#5 A5 B5 A5 F#5 E5 D#5 B4 A4 F#4 D#4 F#4 B4 - . .`),
}
const heartbeat: SongSection = {
  bass: notes(`E2 . . . . . . . B2 . . . . . . .
               C2 . . . . . . . B1 . . . . . . .`),
  bassDur: 5, bassCutoff: 380, snare: empty(), drums: drums([0, 16], [8, 24]),
  ...phrase(`E4 - G4 B4 . . . . D5 - B4 A4 . . . .
             E4 - G4 C5 . . . . D#5 - B4 A4 . . . .`),
  pad: notes(`E3 . . . . . . . . . . . . . . .
              C3 . . . . . . . B2 . . . . . . .`),
}
const comeback: SongSection = {
  ...launch,
  bass: notes(`A2 . A3 . E3 . C3 . C3 . C4 . G3 . E3 .
               B2 . F#3 . B2 D#3 F#3 A3 B3 . F#3 . B2 . . .`),
  ...phrase(`E4 - A4 - C5 - E5 - G4 - C5 - E5 - G5 -
             F#5 - A5 - B5 - - - A5 F#5 E5 D#5 B4 - . .`),
}
const finalCall: SongSection = {
  ...chorusCall,
  chipArp: notes(`. . A5 . . . E5 . C5 . . . E5 . G5 .
                  . . C6 . . . G5 . E5 . . . G5 . B5 .`),
  chipArpVol: 0.065,
}
const finalReply: SongSection = {
  ...chorusReply,
  chipArp: notes(`. . E5 . . . B4 . G4 . . . B4 . D5 .
                  . . D5 . . . A4 . F#4 . . . A4 . C5 .`),
  chipArpVol: 0.065,
}
const finalLift: SongSection = {
  ...chorusLift, crash: true,
  chipArp: notes(`A4 C5 E5 G5 A5 . E5 . C5 E5 G5 A5 E5 . C5 .
                  C5 E5 G5 B5 C6 . G5 . E5 G5 B5 C6 G5 . E5 .`),
  chipArpVol: 0.065,
}
const finalClose: SongSection = {
  ...chorusClose,
  ...phrase(`F#5 - A5 - B5 - F#5 - E5 - D#5 - B4 - D#5 -
             E5 - G5 - B5 - - - A5 G5 F#5 E5 D5 - E5 -`),
  chipArp: notes(`B4 . F#5 . D#5 . F#5 . A5 . F#5 . D#5 . B4 .
                  E5 . B5 . G5 . B5 . E6 . B5 . G5 . E5 .`),
  chipArpVol: 0.06,
}
const riffDuel: SongSection = {
  ...riffBand,
  ...phrase(`E4 - G4 B4 . A4 - G4 D5 - B4 A4 . G4 F#4 -
             E5 - B5 A5 . G5 - E5 F#5 G5 A5 . B5 - D6 -`),
}
const riffDuelReply: SongSection = {
  ...riffAnswer,
  ...phrase(`E5 - G5 C6 . B5 - G5 E6 - D6 C6 . B5 A5 -
             F#4 - A4 B4 . D#5 - F#5 E5 D#5 B4 . A4 - F#4 -`),
}
const returnRiff: SongSection = { ...riffBand, snare: fill }
const turnaround: SongSection = {
  ...riffAnswer, snare: roll,
  ...phrase(`E4 - G4 C5 . B4 - G4 E5 - D5 C5 . B4 A4 -
             B4 - F#4 - D#4 - B3 - A3 . B3 . D#4 - . .`),
}

const overdriveBattleBgm: BattleStyle = {
  name: '反撃の鼓動',
  replaceBase: true, mapMelodyGain: 0, restartOnEntry: true,
  sections: [ignition, riffBand, riffAnswer, verseCall, verseReply, climb, launch, chorusCall, chorusReply, chorusLift, chorusClose, soloCall, soloReply, heartbeat, comeback, finalCall, finalReply, finalLift, finalClose, riffDuel, riffDuelReply, returnRiff, turnaround],
  // 約70秒。23秒でサビ、35秒でソロ、41秒で間奏、47秒で最終サビ。
  seq: [0, 1, 2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
}

export default overdriveBattleBgm
