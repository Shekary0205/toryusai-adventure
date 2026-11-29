export type DragonStorySound = 'dragon-fire' | 'dragon-roar' | 'dragon-step' | 'dragon-wall' | 'dragon-memory' | 'dragon-resolve' | 'dragon-paper'

// Uses the existing game's audio context and master bus, including its mute state.
export default function playDragonStorySound(ctx: AudioContext, output: AudioNode, kind: DragonStorySound) {
  const now = ctx.currentTime
  const note = (frequency: number, length: number, volume: number, delay = 0, end = frequency, type: OscillatorType = 'sine') => {
    const oscillator = ctx.createOscillator(), gain = ctx.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, now + delay)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), now + delay + length)
    gain.gain.setValueAtTime(0, now + delay)
    gain.gain.linearRampToValueAtTime(volume, now + delay + .035)
    gain.gain.exponentialRampToValueAtTime(.0001, now + delay + length)
    oscillator.connect(gain); gain.connect(output)
    oscillator.start(now + delay); oscillator.stop(now + delay + length + .05)
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
  }
  const wind = (length: number, volume: number, frequency: number) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
    const values = buffer.getChannelData(0)
    for (let i = 0; i < values.length; i++) values[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / values.length)
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    filter.type = 'lowpass'; filter.frequency.value = frequency
    gain.gain.value = volume; source.buffer = buffer
    source.connect(filter); filter.connect(gain); gain.connect(output); source.start(now)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
  }
  if (kind === 'dragon-fire') {
    wind(2.5, .25, 1600); note(65, 2.4, .14, 0, 32, 'sawtooth')
    note(130, 1.8, .07, .2, 48, 'triangle')
  } else if (kind === 'dragon-roar') {
    note(78, 1.7, .22, 0, 36, 'triangle'); note(116, 1.4, .09, .12, 48)
    wind(1.6, .2, 470)
  } else if (kind === 'dragon-step') {
    note(100, .45, .17, 0, 38, 'triangle'); wind(.22, .09, 600)
  } else if (kind === 'dragon-wall') {
    note(146.83, 1.4, .12); note(220, 1.2, .06, .12); wind(.9, .08, 950)
  } else if (kind === 'dragon-paper') {
    wind(.42, .08, 2600); note(880, .6, .035, .18)
  } else {
    const notes = kind === 'dragon-resolve' ? [196, 293.66, 392, 493.88, 587.33, 783.99] : [392, 587.33, 783.99]
    notes.forEach((frequency, i) => { note(frequency, 1.5, .065, i * .13); note(frequency * 2, .85, .018, i * .13) })
  }
}
