import type { UtsuroFinaleSound } from './utsuroFinaleSequence'
import type { EndingSound } from './festivalEndingSequence'

// A noise buffer is replayed only after its last play has ended, so overlapping plays still sum independent noise as before.
// Every caller starts at ctx.currentTime with no delay; the small margin covers a late start on a busy main thread.
const noisePools = new WeakMap<BaseAudioContext, Map<string, { buffer: AudioBuffer; until: number }[]>>()
function cachedNoise(ctx: AudioContext, key: string, render: () => AudioBuffer) {
  let pools = noisePools.get(ctx)
  if (!pools) noisePools.set(ctx, pools = new Map())
  let pool = pools.get(key)
  if (!pool) pools.set(key, pool = [])
  let slot = pool.find(item => item.until <= ctx.currentTime)
  if (!slot) pool.push(slot = { buffer: render(), until: 0 })
  slot.until = ctx.currentTime + slot.buffer.duration + .25
  return slot.buffer
}

export default function playUtsuroFinaleSound(ctx: AudioContext, output: AudioNode, cue: UtsuroFinaleSound | EndingSound) {
  const now = ctx.currentTime
  const tone = (from: number, to: number, seconds: number, volume: number, delay = 0, type: OscillatorType = 'triangle') => {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.type = type; osc.frequency.setValueAtTime(from, now + delay)
    osc.frequency.exponentialRampToValueAtTime(to, now + delay + seconds)
    gain.gain.setValueAtTime(0, now + delay); gain.gain.linearRampToValueAtTime(volume, now + delay + .018)
    gain.gain.exponentialRampToValueAtTime(.0001, now + delay + seconds)
    osc.connect(gain); gain.connect(output); osc.start(now + delay); osc.stop(now + delay + seconds + .03)
    osc.onended = () => { osc.disconnect(); gain.disconnect() }
  }
  const noise = (seconds: number, rising: boolean, volume: number, frequency: number) => {
    const buffer = cachedNoise(ctx, `noise:${seconds}:${rising}`, () => {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        const u = i / samples.length
        samples[i] = (Math.random() * 2 - 1) * (rising ? u * u : (1 - u) ** 2) * Math.min(1, u * 80, (1 - u) * 80)
      }
      return buffer
    })
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = frequency; gain.gain.value = volume
    source.connect(filter); filter.connect(gain); gain.connect(output); source.start(now)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
  }
  if (cue === 'ending-bloom' || cue === 'ending-return') {
    // Light has an airy swell, not a rising chime melody competing with the score.
    noise(cue === 'ending-return' ? 1.8 : 1.2, true, .075, 1800)
  } else if (cue === 'ending-storm') {
    // Short overlapping gusts follow visible-time cues without an unbounded loop.
    const seconds = 2.4, buffer = cachedNoise(ctx, 'storm', () => {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        const p = i / samples.length
        samples[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) ** 2
      }
      return buffer
    })
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner()
    source.buffer = buffer; filter.type = 'bandpass'; filter.Q.value = .5
    filter.frequency.setValueAtTime(180, now); filter.frequency.exponentialRampToValueAtTime(1700, now + 1.3); filter.frequency.exponentialRampToValueAtTime(320, now + seconds)
    gain.gain.value = .18; pan.pan.setValueAtTime(-.7, now); pan.pan.linearRampToValueAtTime(.7, now + seconds)
    source.connect(filter); filter.connect(gain); gain.connect(pan); pan.connect(output); source.start(now)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); pan.disconnect() }
    tone(48, 65, seconds, .045, 0, 'sine')
  } else if (cue === 'ending-impact') {
    tone(90, 30, 2.8, .18, 0, 'sine'); tone(146.83, 73.42, 1.6, .07, .02)
    noise(1.7, false, .14, 1400)
    ;[196, 293.66, 392, 587.33].forEach((frequency, i) => tone(frequency, frequency, 3.2, .035, .12 + i * .08, 'sine'))
  } else if (cue === 'ending-root') {
    tone(55, 36, 2.5, .12, 0, 'sine'); tone(82.41, 110, 2.8, .06, .15, 'sine')
    noise(2.2, false, .1, 600)
    ;[196, 293.66, 392].forEach((f, i) => tone(f, f, 2.5, .035, .5 + i * .22, 'sine'))
  } else if (cue === 'ending-seal') {
    tone(130.81, 65.41, 2.7, .16); noise(1.8, false, .12, 2100)
    ;[261.63, 392, 523.25, 659.25, 1046.5].forEach((f, i) => tone(f, f, 3, .045, i * .06, 'sine'))
  } else if (cue === 'ending-applause') {
    const length = 4.5, buffer = cachedNoise(ctx, 'applause', () => {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate), samples = buffer.getChannelData(0)
      for (let clap = 0; clap < 125; clap++) {
        const start = Math.floor(Math.random() * (length - .1) * ctx.sampleRate), volume = .1 + Math.random() * .22
        for (let j = 0; j < ctx.sampleRate * .065; j++) samples[start + j] += (Math.random() * 2 - 1) * Math.exp(-j / (ctx.sampleRate * .013)) * volume
      }
      return buffer
    })
    const source = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter()
    source.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = 650
    gain.gain.setValueAtTime(.38, now); gain.gain.linearRampToValueAtTime(.001, now + length)
    source.connect(filter); filter.connect(gain); gain.connect(output); source.start(now)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
  } else if (cue === 'utsuro-break') {
    tone(155, 32, 1.1, .2); noise(.8, false, .2, 1900)
  } else if (cue === 'utsuro-shatter') {
    noise(1.5, false, .18, 3400); tone(90, 24, 1.8, .15)
    for (let i = 0; i < 7; i++) tone(1200 + i * 173, 330 + i * 35, .6, .022, i * .09, 'sine')
  } else if (cue === 'utsuro-rewind') {
    noise(1.7, true, .15, 1200); tone(42, 190, 1.7, .13)
  } else if (cue === 'utsuro-rebuild') {
    for (let i = 0; i < 8; i++) { tone(90 + i * 28, 55 + i * 18, .17, .07, i * .2); tone(600 + i * 40, 180, .12, .018, i * .2, 'square') }
  } else {
    tone(120, 26, 2.5, .22); tone(180, 48, 2.3, .08, .05, 'sawtooth'); noise(1.8, false, .19, 1700)
    tone(330, 82, 2, .06, .2)
  }
}
