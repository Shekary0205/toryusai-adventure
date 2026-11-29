import createUtsuroElectricGuitar from './utsuroElectricGuitar'
// Original instruments for the corrupted core. No sampled voices or recordings.
export type CoreVoice = 'pop' | 'pluck' | 'brass' | 'vowel' | 'bell' | 'organ' | 'bass' | 'reverse' | 'data' | 'strings' | 'horn' | 'guitar' | 'guitarLead' | 'guitarClean' | 'piano' | 'koto'
export type CorePercussion = 'kick' | 'snare' | 'hat' | 'tear' | 'taiko' | 'crash'
export default function createUtsuroCoreSynth(ctx: BaseAudioContext, destination: AudioNode, bpm = 180) {
  const guitar = createUtsuroElectricGuitar(ctx, destination, bpm)
  const echo = ctx.createGain(); echo.gain.value = .17
  for (const [seconds, pan] of [[60 / bpm / 2, -.75], [60 / bpm * .75, .75]]) {
    const delay = ctx.createDelay(1), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    delay.delayTime.value = seconds; filter.type = 'lowpass'; filter.frequency.value = 2100; stereo.pan.value = pan
    echo.connect(delay); delay.connect(filter); filter.connect(stereo); stereo.connect(destination)
  }
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  let seed = 7291
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1 }
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = random()
  function note(voice: CoreVoice, t: number, frequency: number, duration: number, volume: number, pan = 0) {
    if (voice === 'guitar' || voice === 'guitarLead' || voice === 'guitarClean') {
      guitar.note(voice === 'guitar' ? 'power' : voice === 'guitarLead' ? 'lead' : 'clean', t, frequency, duration, volume, pan)
      return
    }
    const amp = ctx.createGain(), stereo = ctx.createStereoPanner(), filter = ctx.createBiquadFilter()
    const release = voice === 'bell' || voice === 'piano' ? .35 : voice === 'organ' || voice === 'strings' ? .15 : voice === 'bass' ? .065 : .045
    const end = t + duration + release
    stereo.pan.value = pan; filter.type = 'lowpass'; filter.frequency.value = voice === 'bass' ? 900 : 5600
    filter.connect(amp); amp.connect(stereo); stereo.connect(destination)
    if (voice !== 'bass' && voice !== 'data') amp.connect(echo)
    amp.gain.setValueAtTime(.0001, t)
    if (voice === 'reverse') {
      amp.gain.exponentialRampToValueAtTime(volume, t + duration * .92)
      amp.gain.exponentialRampToValueAtTime(.0001, end)
    } else {
      amp.gain.linearRampToValueAtTime(volume, t + .006)
      amp.gain.exponentialRampToValueAtTime(Math.max(.0001, volume * (voice === 'bell' ? .09 : .6)), t + Math.max(.02, duration))
      amp.gain.exponentialRampToValueAtTime(.0001, end)
    }
    const nodes: AudioNode[] = [amp, stereo, filter]
    const sources: (OscillatorNode | AudioBufferSourceNode)[] = []
    const osc = (freq: number, type: OscillatorType, gain: number, output: AudioNode = filter) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = gain
      o.connect(g); g.connect(output); nodes.push(o, g); sources.push(o); return o
    }
    if (voice === 'strings' || voice === 'horn') {
      const attack = Math.min(duration * .25, voice === 'strings' ? .023 : .017)
      amp.gain.cancelScheduledValues(t)
      amp.gain.setValueAtTime(.0001, t); amp.gain.linearRampToValueAtTime(volume, t + attack)
      amp.gain.linearRampToValueAtTime(volume * .78, t + duration)
      amp.gain.exponentialRampToValueAtTime(.0001, end)
      filter.Q.value = voice === 'horn' ? .8 : .5
      filter.frequency.setValueAtTime(voice === 'horn' ? 750 : 3600, t)
      filter.frequency.exponentialRampToValueAtTime(voice === 'horn' ? 3800 : 2200, t + Math.max(.025, duration * .45))
      osc(frequency * .997, 'sawtooth', .31)
      osc(frequency * 1.003, 'sawtooth', .31)
      osc(frequency, voice === 'horn' ? 'square' : 'triangle', .18)
      if (voice === 'horn') osc(frequency / 2, 'triangle', .14)
    } else if (voice === 'piano' || voice === 'koto') {
      osc(frequency, 'triangle', .75)
      osc(frequency * 2, 'sine', .24); osc(frequency * 3, 'sine', .09)
      filter.frequency.setValueAtTime(6200, t); filter.frequency.exponentialRampToValueAtTime(1200, t + duration)
      amp.gain.cancelScheduledValues(t); amp.gain.setValueAtTime(.0001, t)
      amp.gain.linearRampToValueAtTime(volume, t + .003)
      amp.gain.exponentialRampToValueAtTime(volume * .14, t + duration * .8)
      amp.gain.exponentialRampToValueAtTime(.0001, end)
      if (voice === 'koto') osc(frequency * 4, 'sine', .075)
    } else if (voice === 'pop' || voice === 'pluck') {
      // Rounded, consonant chiptune colors; no metallic FM sidebands.
      osc(frequency, 'triangle', .75)
      osc(frequency * 1.002, 'square', voice === 'pop' ? .16 : .07)
      osc(frequency * 2, 'sine', voice === 'pop' ? .16 : .3)
      filter.frequency.setValueAtTime(voice === 'pop' ? 6500 : 4800, t)
      filter.frequency.exponentialRampToValueAtTime(voice === 'pop' ? 2800 : 1100, t + duration)
      if (voice === 'pluck') {
        amp.gain.cancelScheduledValues(t)
        amp.gain.setValueAtTime(.0001, t); amp.gain.linearRampToValueAtTime(volume, t + .004)
        amp.gain.exponentialRampToValueAtTime(.0001, end)
      }
    } else if (voice === 'bass') {
      // Clean mono sub under an independently saturated, moving synth layer.
      // Keep the sub out of the resonant filter and delay to retain a firm floor.
      stereo.pan.value = 0
      const drive = ctx.createWaveShaper(), curve = new Float32Array(512)
      for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(3.8 * (i / 255.5 - 1))
      drive.curve = curve; drive.oversample = '2x'; drive.connect(filter); nodes.push(drive)
      filter.Q.value = 1.5
      filter.frequency.setValueAtTime(1500, t)
      filter.frequency.exponentialRampToValueAtTime(260, t + Math.max(.02, duration * .65))
      filter.frequency.linearRampToValueAtTime(410, t + duration)
      osc(frequency * .996, 'sawtooth', .28, drive)
      osc(frequency * 1.004, 'sawtooth', .28, drive)
      const carrier = osc(frequency, 'sine', .2, drive), modulator = ctx.createOscillator(), index = ctx.createGain()
      modulator.frequency.value = frequency * 2
      index.gain.setValueAtTime(frequency * 1.5, t)
      index.gain.exponentialRampToValueAtTime(frequency * .15, t + duration)
      modulator.connect(index); index.connect(carrier.frequency); nodes.push(modulator, index); sources.push(modulator)
      osc(frequency / 2, 'sine', 1.05, amp)
      osc(frequency, 'triangle', .16, amp)
      amp.gain.cancelScheduledValues(t)
      amp.gain.setValueAtTime(.0001, t)
      amp.gain.linearRampToValueAtTime(volume * .55, t + .009)
      amp.gain.linearRampToValueAtTime(volume, t + Math.min(.037, duration * .45))
      amp.gain.linearRampToValueAtTime(volume * .82, t + duration)
      amp.gain.exponentialRampToValueAtTime(.0001, end)
    } else if (voice === 'data') {
      // Sample-and-hold waveform: crunchy upper harmonics, with a clean sub below.
      const buffer = ctx.createBuffer(1, Math.ceil((duration + release) * ctx.sampleRate), ctx.sampleRate)
      const samples = buffer.getChannelData(0), hold = 9
      for (let i = 0; i < samples.length; i += hold) {
        const phase = i / ctx.sampleRate * frequency * Math.PI * 2
        const value = Math.round(Math.tanh(2 * Math.sin(phase) + .5 * Math.sin(phase * 2.01)) * 15) / 15
        samples.fill(value * .48, i, Math.min(samples.length, i + hold))
      }
      const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(filter); sources.push(source); nodes.push(source)
    } else if (voice === 'vowel') {
      const source = osc(frequency, 'sawtooth', .65)
      // Replace the initial connection with two moving vowel resonances.
      source.disconnect()
      for (const [a, b, level] of [[520, 830, .65], [1800, 1180, .4], [2700, 2400, .15]]) {
        const formant = ctx.createBiquadFilter(), gain = ctx.createGain()
        formant.type = 'bandpass'; formant.Q.value = 7; formant.frequency.setValueAtTime(a, t)
        formant.frequency.exponentialRampToValueAtTime(b, t + duration); gain.gain.value = level
        source.connect(formant); formant.connect(gain); gain.connect(filter); nodes.push(formant, gain)
      }
      for (let k = 0; k < duration / .075; k++) {
        const at = t + k * .075, length = Math.min(.075, end - at)
        amp.gain.setValueAtTime(.0001, at); amp.gain.linearRampToValueAtTime(volume, at + .006)
        amp.gain.exponentialRampToValueAtTime(.0001, at + length * .85)
      }
    } else if (voice === 'brass' || voice === 'bell') {
      const carrier = osc(frequency, 'sine', .9), modulator = ctx.createOscillator(), index = ctx.createGain()
      modulator.frequency.value = frequency * (voice === 'bell' ? 2 : 1)
      index.gain.setValueAtTime(frequency * (voice === 'bell' ? .75 : 1.2), t)
      index.gain.exponentialRampToValueAtTime(frequency * .08, t + duration)
      modulator.connect(index); index.connect(carrier.frequency); nodes.push(modulator, index); sources.push(modulator)
      if (voice === 'brass') {
        carrier.frequency.setValueAtTime(frequency * .975, t); carrier.frequency.exponentialRampToValueAtTime(frequency, t + .04)
        osc(frequency * 1.003, 'triangle', .25)
      }
    } else {
      for (const [ratio, gain] of [[1, .48], [2.002, .2], [3, .09]]) osc(frequency * ratio, 'triangle', gain)
      filter.frequency.value = voice === 'organ' ? 2200 : 3500
    }
    for (const source of sources) { source.start(t); source.stop(end + .01) }
    sources[0].onended = () => nodes.forEach(node => node.disconnect())
  }
  function drum(kind: CorePercussion, t: number, volume = 1) {
    const amp = ctx.createGain(), filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    const duration = kind === 'crash' ? .85 : kind === 'taiko' ? .38 : kind === 'tear' ? .32 : kind === 'snare' ? .16 : kind === 'hat' ? .045 : .24
    const low = kind === 'kick' || kind === 'taiko'
    const source = low ? ctx.createOscillator() : ctx.createBufferSource()
    if (source instanceof OscillatorNode) {
      source.frequency.setValueAtTime(kind === 'taiko' ? 185 : 145, t); source.frequency.exponentialRampToValueAtTime(kind === 'taiko' ? 78 : 42, t + .09)
    } else { source.buffer = noise; source.playbackRate.value = kind === 'tear' ? .35 : 1 }
    filter.type = low ? 'lowpass' : 'highpass'; filter.frequency.value = kind === 'hat' ? 7400 : kind === 'crash' ? 4200 : low ? 700 : 1300
    stereo.pan.value = kind === 'hat' ? .25 : kind === 'tear' ? -.45 : 0
    amp.gain.setValueAtTime(volume * (low ? .8 : kind === 'snare' ? .46 : kind === 'crash' ? .22 : .12), t)
    amp.gain.exponentialRampToValueAtTime(.0001, t + duration)
    source.connect(filter); filter.connect(amp); amp.connect(stereo); stereo.connect(destination)
    source.start(t); source.stop(t + duration + .01)
    source.onended = () => { source.disconnect(); filter.disconnect(); amp.disconnect(); stereo.disconnect() }
    if (kind === 'snare') note('bell', t, 175, .045, .08 * volume)
    if (kind === 'taiko') note('piano', t, 118, .12, .13 * volume)
  }
  return { note, drum }
}
