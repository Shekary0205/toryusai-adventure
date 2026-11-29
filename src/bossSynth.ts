// Original synthesized instruments for the dragon's electronic boss arrangement.
// All outputs join the existing music buses, so mute, scene fades and map return
// also silence their releases and echoes. No external samples are required.
export default function createBossSynth(ctx: BaseAudioContext, tonalBus: AudioNode, drumBus: AudioNode) {
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .4), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const drive = new Float32Array(1024)
  for (let i = 0; i < drive.length; i++) drive[i] = Math.tanh(3.6 * (i / (drive.length - 1) * 2 - 1))

  // Two unequal, quiet taps widen the lead without washing out fast phrases.
  const leadSend = ctx.createGain(); leadSend.gain.value = .12
  for (const [time, pan] of [[.10714, -.65], [.16071, .65]]) {
    const delay = ctx.createDelay(.3), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    delay.delayTime.value = time; filter.type = 'lowpass'; filter.frequency.value = 2400; stereo.pan.value = pan
    leadSend.connect(delay); delay.connect(filter); filter.connect(stereo); stereo.connect(tonalBus)
  }

  const envelope = (t: number, dur: number, vol: number, sustain: number, release: number) => {
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(.0001, t)
    amp.gain.linearRampToValueAtTime(vol, t + .006)
    amp.gain.exponentialRampToValueAtTime(Math.max(.0001, vol * sustain), t + Math.max(.015, dur * .6))
    amp.gain.setValueAtTime(Math.max(.0001, vol * sustain), t + dur)
    amp.gain.exponentialRampToValueAtTime(.0001, t + dur + release)
    return amp
  }
  const oscillator = (t: number, freq: number, dur: number, type: OscillatorType, level: number, dest: AudioNode, cents = 0, onEnd?: () => void) => {
    const o = ctx.createOscillator(), gain = ctx.createGain()
    o.type = type; o.frequency.value = freq; o.detune.value = cents; gain.gain.value = level
    o.connect(gain); gain.connect(dest); o.start(t); o.stop(t + dur)
    o.onended = () => { o.disconnect(); gain.disconnect(); onEnd?.() }
  }

  return {
    digital(t: number, freq: number, dur: number, vol: number, mode: 'talk' | 'stutter') {
      const carrier = ctx.createOscillator(), mod = ctx.createOscillator(), index = ctx.createGain()
      const amp = envelope(t, dur, vol, .5, .018), pan = ctx.createStereoPanner()
      const filters: BiquadFilterNode[] = [], gains: GainNode[] = []
      carrier.type = mode === 'talk' ? 'sawtooth' : 'square'
      carrier.frequency.setValueAtTime(freq * (mode === 'talk' ? .94 : 1), t)
      carrier.frequency.exponentialRampToValueAtTime(freq, t + .012)
      mod.frequency.value = freq * (mode === 'talk' ? 2.003 : 1.414)
      index.gain.setValueAtTime(freq * .28, t)
      index.gain.exponentialRampToValueAtTime(freq * .025, t + dur)
      mod.connect(index); index.connect(carrier.frequency)
      if (mode === 'talk') {
        // Moving resonances make vowel-like syllables from oscillators alone.
        for (const [from, to, level] of [[620, 880, .9], [1550, 1120, .6], [2700, 2400, .28]]) {
          const filter = ctx.createBiquadFilter(), gain = ctx.createGain()
          filter.type = 'bandpass'; filter.Q.value = 5; gain.gain.value = level
          filter.frequency.setValueAtTime(from, t)
          filter.frequency.exponentialRampToValueAtTime(to, t + dur)
          carrier.connect(filter); filter.connect(gain); gain.connect(amp)
          filters.push(filter); gains.push(gain)
        }
        pan.pan.value = -.18
      } else {
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 4300
        carrier.connect(filter); filter.connect(amp); filters.push(filter)
        // 1/64-like retriggers with tiny fades; no hard amplitude discontinuities.
        amp.gain.cancelScheduledValues(t)
        for (let k = 0; k * .024 < dur; k++) {
          const at = t + k * .024, length = Math.min(.024, t + dur - at)
          amp.gain.setValueAtTime(.0001, at)
          amp.gain.linearRampToValueAtTime(vol * (k % 3 === 0 ? 1 : .7), at + length * .12)
          amp.gain.exponentialRampToValueAtTime(.0001, at + length * .8)
          carrier.frequency.setValueAtTime(freq * [1, 2, 1, .5][k % 4], at)
          pan.pan.setValueAtTime(k % 2 ? .6 : -.6, at)
        }
      }
      amp.connect(pan); pan.connect(tonalBus)
      carrier.start(t); mod.start(t); carrier.stop(t + dur + .03); mod.stop(t + dur + .03)
      carrier.onended = () => {
        carrier.disconnect(); mod.disconnect(); index.disconnect(); amp.disconnect(); pan.disconnect()
        filters.forEach(node => node.disconnect()); gains.forEach(node => node.disconnect())
      }
    },
    lead(t: number, freq: number, dur: number, vol: number) {
      const filter = ctx.createBiquadFilter(), amp = envelope(t, dur, vol, .64, .045)
      filter.type = 'lowpass'; filter.Q.value = .85
      filter.frequency.setValueAtTime(5200, t); filter.frequency.exponentialRampToValueAtTime(1900, t + Math.max(.04, dur))
      filter.connect(amp); amp.connect(tonalBus); amp.connect(leadSend)
      oscillator(t, freq, dur + .07, 'sawtooth', .42, filter, -7)
      oscillator(t, freq, dur + .07, 'sawtooth', .42, filter, 7)
      oscillator(t, freq, dur + .07, 'square', .32, filter)
      oscillator(t, freq / 2, dur + .07, 'triangle', .18, filter, 0, () => { filter.disconnect(); amp.disconnect() })
    },
    bass(t: number, freq: number, dur: number, vol: number) {
      const filter = ctx.createBiquadFilter(), clip = ctx.createWaveShaper(), amp = envelope(t, dur, vol, .45, .025)
      clip.curve = drive; clip.oversample = '2x'
      filter.type = 'lowpass'; filter.frequency.setValueAtTime(1600, t)
      filter.frequency.exponentialRampToValueAtTime(260, t + Math.max(.035, dur * .7)); filter.Q.value = 1.1
      clip.connect(filter); filter.connect(amp); amp.connect(tonalBus)
      oscillator(t, freq, dur + .05, 'sawtooth', .65, clip)
      oscillator(t, freq, dur + .05, 'square', .25, clip, 4)
      oscillator(t, freq / 2, dur + .05, 'sine', .45, amp, 0, () => { clip.disconnect(); filter.disconnect(); amp.disconnect() })
    },
    power(t: number, root: number, dur: number, vol: number) {
      for (const pan of [-.65, .65]) {
        const clip = ctx.createWaveShaper(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
        const amp = envelope(t, dur, vol * .5, .4, .05)
        clip.curve = drive; clip.oversample = '2x'; filter.type = 'lowpass'; filter.frequency.value = 1750
        stereo.pan.value = pan
        clip.connect(filter); filter.connect(amp); amp.connect(stereo); stereo.connect(tonalBus)
        for (const [ratio, level] of [[1, .55], [1.4983, .36], [2, .2]]) {
          oscillator(t, root * ratio, dur + .075, 'sawtooth', level, clip, pan * 9,
            ratio === 2 ? () => { clip.disconnect(); filter.disconnect(); amp.disconnect(); stereo.disconnect() } : undefined)
        }
      }
    },
    kick(t: number, hard: boolean) {
      const o = ctx.createOscillator(), amp = ctx.createGain()
      o.frequency.setValueAtTime(hard ? 165 : 140, t)
      o.frequency.exponentialRampToValueAtTime(46, t + .07)
      amp.gain.setValueAtTime(hard ? .88 : .61, t)
      amp.gain.exponentialRampToValueAtTime(.0001, t + .23)
      o.connect(amp); amp.connect(drumBus); o.start(t); o.stop(t + .25)
      o.onended = () => { o.disconnect(); amp.disconnect() }
    },
    snare(t: number, velocity: number) {
      const s = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain()
      s.buffer = noise; filter.type = 'highpass'; filter.frequency.value = 1150
      amp.gain.setValueAtTime(.52 * velocity, t)
      amp.gain.exponentialRampToValueAtTime(.0001, t + .19)
      s.connect(filter); filter.connect(amp); amp.connect(drumBus); s.start(t); s.stop(t + .21)
      s.onended = () => { s.disconnect(); filter.disconnect(); amp.disconnect() }
      const body = envelope(t, .075, .24 * velocity, .2, .045); body.connect(drumBus)
      oscillator(t, 185, .14, 'triangle', 1, body, 0, () => body.disconnect())
    },
  }
}
