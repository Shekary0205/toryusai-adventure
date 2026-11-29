import type { SongSection } from './battleMusic'

// Slow beating sub tones and an inharmonic bell add unease without changing
// the map's chord roots. Every release stays on the fading battle bus.
export default function createPastSmokeSynth(ctx: BaseAudioContext, destination: AudioNode) {
  function drone(t: number, root: number, duration: number) {
    const filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    filter.type = 'lowpass'; filter.frequency.value = 310; filter.Q.value = .8
    filter.connect(gain); gain.connect(destination)
    gain.gain.setValueAtTime(.0001, t)
    gain.gain.linearRampToValueAtTime(.085, t + .12)
    gain.gain.linearRampToValueAtTime(.06, t + duration * .8)
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration + .12)
    const voices = [-11, 11].map(detune => {
      const oscillator = ctx.createOscillator()
      oscillator.type = 'triangle'; oscillator.frequency.value = root / 2; oscillator.detune.value = detune
      oscillator.connect(filter); oscillator.start(t); oscillator.stop(t + duration + .15)
      return oscillator
    })
    voices[0].onended = () => { voices.forEach(node => node.disconnect()); filter.disconnect(); gain.disconnect() }
  }
  function bell(t: number, frequency: number, duration: number, pan: number) {
    const carrier = ctx.createOscillator(), modulator = ctx.createOscillator(), depth = ctx.createGain()
    const gain = ctx.createGain(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    carrier.frequency.value = frequency; modulator.frequency.value = frequency * 2.713
    depth.gain.setValueAtTime(frequency * 1.3, t); depth.gain.exponentialRampToValueAtTime(frequency * .04, t + duration)
    modulator.connect(depth); depth.connect(carrier.frequency)
    filter.type = 'lowpass'; filter.frequency.value = 2600
    stereo.pan.value = pan
    carrier.connect(filter); filter.connect(gain); gain.connect(stereo); stereo.connect(destination)
    gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(.075, t + .005)
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration)
    carrier.start(t); modulator.start(t); carrier.stop(t + duration + .02); modulator.stop(t + duration + .02)
    carrier.onended = () => [carrier, modulator, depth, gain, filter, stereo].forEach(node => node.disconnect())
  }
  return {
    schedule(section: SongSection, step: number, t: number, sixteenth: number) {
      const root = section.bass[step - step % 16]
      if (!root) return
      if (step % 8 === 0) drone(t, root, sixteenth * 7.7)
      if (step % 16 === 2 || step % 16 === 10) {
        bell(t, root * (step % 16 === 2 ? 4 : 5.9932), sixteenth * 5.5, step % 16 === 2 ? -.55 : .55)
      }
    },
  }
}
