// The rumble is random noise either way, so each context renders it once and replays the same buffer.
const rumbles = new WeakMap<BaseAudioContext, AudioBuffer>()

// A bass-heavy explosion with a sustained sub impact and rolling low rumble.
export default function playTimeHoleImpact(ctx: AudioContext) {
  const at = ctx.currentTime
  const master = ctx.createGain()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -10; compressor.knee.value = 8
  compressor.ratio.value = 6; compressor.attack.value = .003; compressor.release.value = .3
  master.gain.value = .85
  master.connect(compressor); compressor.connect(ctx.destination)
  const tone = (type: OscillatorType, from: number, to: number, volume: number, duration: number) => {
    const oscillator = ctx.createOscillator(), envelope = ctx.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, at)
    oscillator.frequency.exponentialRampToValueAtTime(to, at + .22)
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(volume, at + .006)
    envelope.gain.exponentialRampToValueAtTime(volume * .65, at + .32)
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration)
    oscillator.connect(envelope); envelope.connect(master)
    oscillator.start(at); oscillator.stop(at + duration + .02)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
  }
  tone('sine', 105, 42, .85, 2.8)
  // Upper bass gives the impact weight even on smaller speakers.
  tone('triangle', 190, 78, .32, 2.1)

  const duration = 3.4
  let buffer = rumbles.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel)
      let rumble = 0
      for (let i = 0; i < samples.length; i++) {
        const white = Math.random() * 2 - 1
        rumble = .985 * rumble + .015 * white
        const seconds = i / ctx.sampleRate
        const roll = .8 + .2 * Math.sin(seconds * 17 + channel * .7)
        samples[i] = (rumble * 5 + white * .18 * Math.exp(-seconds * 12)) * roll
      }
    }
    rumbles.set(ctx, buffer)
  }
  const noise = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), envelope = ctx.createGain()
  noise.buffer = buffer; filter.type = 'lowpass'; filter.Q.value = .7
  filter.frequency.setValueAtTime(1600, at)
  filter.frequency.exponentialRampToValueAtTime(380, at + .25)
  filter.frequency.exponentialRampToValueAtTime(90, at + duration)
  envelope.gain.setValueAtTime(0, at)
  envelope.gain.linearRampToValueAtTime(1.1, at + .008)
  envelope.gain.exponentialRampToValueAtTime(.65, at + .45)
  envelope.gain.exponentialRampToValueAtTime(.2, at + 1.7)
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration)
  noise.connect(filter); filter.connect(envelope); envelope.connect(master)
  noise.start(at); noise.stop(at + duration + .02)
  noise.onended = () => { noise.disconnect(); filter.disconnect(); envelope.disconnect(); master.disconnect(); compressor.disconnect() }
}
