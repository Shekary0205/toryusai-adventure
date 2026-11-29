import type { BattleStyle, SongSection } from './battleMusic'
import { pastMapBgm, pastBattleBgm } from './pastBgm.ts'

// The same 24 bars, harmony and 140 BPM clock as 紫祭の残響.
// Enter anywhere: the map's melody continues while the darker parts fade in.
const pastSmokeBgm: BattleStyle = {
  name: '紫祭の残響 — 黒煙の底で',
  syncToMap: true, replaceBase: false, mapMelodyGain: .58, fadeSeconds: .35,
  seq: pastMapBgm.seq,
  sections: pastMapBgm.sections.map((map, index): SongSection => {
    const rise = index >= 4 && index <= 7
    const release = index >= 10
    const rootAt = (step: number) => map.bass[step - step % 16]
    const response = pastBattleBgm.sections[index].riff!
    return {
      bossSynth: true, smokeTexture: true,
      bass: Array.from({ length: 32 }, (_, step) => {
        const n = step % 16
        return (rise ? [0, 3, 6, 8, 11, 14] : [0, 3, 8, 11, 14]).includes(n)
          ? rootAt(step) * (n === 14 ? 1.4983 : 1) : 0
      }),
      bassDur: rise ? 1.35 : 2.1, bassCutoff: 380, bassVol: rise ? .27 : .22,
      drums: Array.from({ length: 32 }, (_, step) => step % 16 === 0 ? 2 : [6, 8, ...(rise ? [14] : [])].includes(step % 16) ? 1 : 0),
      snare: Array.from({ length: 32 }, (_, step) => [4, 12].includes(step % 16) ? rise ? .7 : .48 : rise && [29, 31].includes(step) ? .25 : 0),
      hatDouble: rise,
      lead: map.lead!.map((note, step) => step % 8 === 0 ? note / 2 : 0),
      leadDurations: map.leadDurations, leadVol: release ? .035 : rise ? .075 : .055,
      riff: response.map((note, step) => release && step % 8 !== 2 ? 0 : note / 2),
      riffVol: rise ? .065 : .045,
      arp: map.arp!.map((note, step) => step % 16 === 6 || rise && step % 16 === 14 ? note / 2 : 0),
      arpVol: .035,
      pad: map.pad, padVol: rise ? .024 : .019,
      power: Array.from({ length: 32 }, (_, step) => (rise ? [0, 11] : [8]).includes(step % 16) ? rootAt(step) : 0),
      powerDur: 2.8, powerVol: rise ? .085 : .055,
      // A distant broken answer, kept behind the recognizable map melody.
      digital: Array.from({ length: 32 }, (_, step) => rise && [15, 31].includes(step) ? rootAt(step) * 2 : 0),
      digitalMode: 'stutter', digitalVol: .035,
    }
  }),
}
export default pastSmokeBgm
