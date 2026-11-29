import type { SongSection } from './battleMusic'
import createBossSynth from './bossSynth.ts'

// Additive stems follow the existing map's chord and clock. Routing through
// leadBus preserves the map/battle crossfade, music fades and the mute setting.
export default function createPastCorruptionAudio(ctx: BaseAudioContext, destination: AudioNode) {
  const output = ctx.createGain(); output.gain.value = 0; output.connect(destination)
  const stems = Array.from({ length: 3 }, () => {
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(output); return gain
  })
  // These are the exact bass / distorted fifths used in the dragon theme.
  // Instantiate only when that stage is reached; the original map stays light.
  let bassSynth: ReturnType<typeof createBossSynth> | null = null
  let powerSynth: ReturnType<typeof createBossSynth> | null = null
  let level = 0, active = false
  const fade = (param: AudioParam, value: number, seconds: number) => {
    const now = ctx.currentTime, current = param.value
    param.cancelScheduledValues(now); param.setValueAtTime(current, now)
    param.setTargetAtTime(value, now, seconds)
  }
  const drone = (t: number, root: number, dur: number) => {
    const amp = ctx.createGain(), filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'; filter.frequency.value = 240; filter.Q.value = 1.1
    amp.gain.setValueAtTime(.0001, t)
    amp.gain.linearRampToValueAtTime(.1, t + .16)
    amp.gain.linearRampToValueAtTime(.075, t + dur - .1)
    amp.gain.exponentialRampToValueAtTime(.0001, t + dur + .12)
    filter.connect(amp); amp.connect(stems[0])
    const voices = [-7, 7].map(detune => {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'; osc.frequency.value = root / 2; osc.detune.value = detune
      osc.connect(filter); osc.start(t); osc.stop(t + dur + .15)
      return osc
    })
    voices[voices.length - 1].onended = () => { voices.forEach(o => o.disconnect()); filter.disconnect(); amp.disconnect() }
  }
  return {
    setLevel(next: number) {
      next = Number.isFinite(next) ? Math.max(0, Math.min(3, Math.floor(next))) : 0
      if (next === level) return
      level = next
      // Four time constants ≈ the map's 1.8-second darkening transition.
      stems.forEach((stem, i) => fade(stem.gain, level > i ? 1 : 0, .45))
    },
    setActive(next: boolean) {
      if (next === active) return
      active = next
      // Quickly clear sustained map harmony before a standalone boss song.
      fade(output.gain, active ? 1 : 0, active ? .16 : .045)
    },
    schedule(section: SongSection, step: number, t: number, sixteenth: number) {
      if (!active || !level) return
      const n = step % 16, root = section.bass[step - n]
      if (!root) return
      if (n % 8 === 0) drone(t, root, sixteenth * 8)
      if (level >= 2 && [0, 3, 6, 8, 10, 14].includes(n)) {
        bassSynth ??= createBossSynth(ctx, stems[1], stems[1])
        bassSynth.bass(t, root * (n === 3 || n === 10 ? 2 : 1), sixteenth * .85, .18)
      }
      if (level >= 3 && [0, 3, 8, 11].includes(n)) {
        powerSynth ??= createBossSynth(ctx, stems[2], stems[2])
        // The dragon intro's offbeat chord rhythm foreshadows the encounter.
        powerSynth.power(t, root, sixteenth * 1.35, .24)
      }
    },
  }
}
