import createBossSynth from './bossSynth'

export type DragonVoice = 'lead' | 'bass' | 'power' | 'arp' | 'pad' | 'riff'
export type DragonPercussion = 'kick' | 'snare' | 'hat' | 'crash'

// Reuse the exact lead, bass, stereo fifths and drum kit from 逆鱗の王冠.
// Supporting tones match the shared FestivalAudio triangle/square/pad voices.
export default function createUtsuroDragonSynth(ctx: BaseAudioContext, tonalBus: AudioNode, _bpm = 180, drumBus: AudioNode = tonalBus) {
  const boss = createBossSynth(ctx, tonalBus, drumBus)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), samples = noise.getChannelData(0)
  let seed = 731
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  const tone = (t: number, frequency: number, duration: number, volume: number, type: OscillatorType, cutoff: number) => {
    const gain = ctx.createGain(), filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'; filter.frequency.value = cutoff
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(.001, t + duration)
    filter.connect(gain); gain.connect(tonalBus)
    const sources = [1, 1.006].map(detune => {
      const oscillator = ctx.createOscillator(); oscillator.type = type; oscillator.frequency.value = frequency * detune
      oscillator.connect(filter); oscillator.start(t); oscillator.stop(t + duration + .02); return oscillator
    })
    sources[0].onended = () => { sources.forEach(source => source.disconnect()); filter.disconnect(); gain.disconnect() }
  }
  return {
    note(voice: DragonVoice, t: number, frequency: number, duration: number, volume: number, _pan = 0) {
      if (voice === 'lead') boss.lead(t, frequency, duration, volume)
      else if (voice === 'bass') boss.bass(t, frequency, duration, volume)
      else if (voice === 'power') boss.power(t, frequency, duration, volume)
      else tone(t, frequency, duration, volume, voice === 'arp' ? 'triangle' : voice === 'pad' ? 'sawtooth' : 'square', voice === 'arp' ? 3200 : voice === 'pad' ? 300 : 2200)
    },
    drum(kind: DragonPercussion, t: number, volume = 1) {
      if (kind === 'kick') { boss.kick(t, volume >= .85); return }
      if (kind === 'snare') { boss.snare(t, volume); return }
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
      const duration = kind === 'crash' ? .65 : .03
      source.buffer = noise; filter.type = 'highpass'; filter.frequency.value = kind === 'crash' ? 5600 : 8000
      gain.gain.setValueAtTime((kind === 'crash' ? .16 : .08) * volume, t)
      gain.gain.exponentialRampToValueAtTime(.001, t + duration)
      source.connect(filter); filter.connect(gain); gain.connect(tonalBus)
      source.start(t); source.stop(t + duration + .02)
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
    },
  }
}
