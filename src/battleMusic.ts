export interface SongSection {
  smokeTexture?: boolean // beating sub drone and distant metallic bell
  bossSynth?: boolean  // biting layered lead, sub bass and electronic drum kit
  power?: number[]     // 32 steps: stereo distorted fifth-chord roots
  powerDur?: number    // chord length in sixteenths
  powerVol?: number
  digital?: number[]  // formant-like electronic calls / rapid pitch-gated glitches
  digitalDurations?: number[] // duration per onset, in sixteenths
  digitalMode?: 'talk' | 'stutter'
  digitalVol?: number
  bass: number[]        // 32 × 16th-note steps
  bassDur: number       // bass note length in 16ths
  bassCutoff: number
  bassVol?: number     // per-section dynamics; defaults to the shared 0.4
  snare: number[]       // 16 or 32 steps; nonzero values are hit velocities
  drums?: number[]      // 32 steps — taiko heartbeat override: 0=rest, 1=soft, 2=deep
  hatDouble?: boolean   // extra offbeat ticks for drive
  leadDurations?: number[] // optional note lengths in 16ths; supports tied melody notes
  leadVol?: number     // square lead level (default 0.15)
  arpVol?: number      // triangle arpeggio level (default 0.07)
  padVol?: number      // pad root level; fifth follows at 80% (default 0.05)
  crash?: boolean       // cymbal at the start of this 2-bar section
  lead?: number[]       // 32 steps — battle-own melody (square)
  arp?: number[]        // 32 steps — koto-like arpeggio (triangle)
  pad?: number[]        // 32 steps — chord swell root (root + fifth, sawtooth)
  taiko?: number[]      // 32 steps — pitched taiko strikes carrying a melody
  chipNoise?: number[]  // 16 steps — chip noise channel (1=hat, 2=snare, 3=kick)
  chip?: boolean        // render THIS section on the 8-bit chip voices (pulse + noise)
  chipArp?: number[]    // 32 steps — chip arp layered over a ROCK section (pre-chorus tease/riser)
  chipArpVol?: number   // volume for chipArp (default 0.07 — raise for risers)
  riff?: number[]       // 32 steps — rock counter-riff, always rock-rendered (fills under chip leads)
  riffVol?: number
}
export interface BattleStyle {
  name: string
  recording?: string // rendered full-song loop, replacing all sequenced layers
  bpm?: number // recording tempo for the rhythm-game clock
  restartOnEntry?: boolean // start from the intro on the next shared beat
  syncToMap?: boolean // follow the map's section and beat without restarting
  fadeSeconds?: number // arrangement fade time constant, on entry and return
  mapMelodyGain?: number // defaults to the original ducking level (0.12)
  replaceBase?: boolean // duck the map melody: this style carries the whole song
  sections: SongSection[]
  seq: number[]         // section index per 2-bar pass, loops
}
