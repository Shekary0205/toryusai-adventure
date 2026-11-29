// Pick-excited delay-line strings, amp saturation and cabinet filtering.
// Procedural electric guitar; no third-party recordings or samples.
export type GuitarArticulation = 'lead' | 'power' | 'clean'
export default function createUtsuroElectricGuitar(ctx: BaseAudioContext, destination: AudioNode, bpm: number) {
  const delaySend = ctx.createGain(); delaySend.gain.value = .12
  for (const [beats, pan] of [[.75, -.6], [1, .6]]) {
    const delay = ctx.createDelay(1), lowpass = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner()
    delay.delayTime.value = beats * 60 / bpm; lowpass.type = 'lowpass'; lowpass.frequency.value = 2600
    stereo.pan.value = pan; delaySend.connect(delay); delay.connect(lowpass); lowpass.connect(stereo); stereo.connect(destination)
  }
  const curves = { lead: new Float32Array(2048), power: new Float32Array(2048), clean: new Float32Array(2048) }
  for (const kind of ['lead', 'power', 'clean'] as const) {
    for (let i = 0; i < 2048; i++) {
      const x = i / 1023.5 - 1, drive = kind === 'clean' ? 1.4 : kind === 'lead' ? 6.5 : 8
      curves[kind][i] = Math.tanh(drive * (x + .08 * x * x)) / Math.tanh(drive)
    }
  }
  function string(frequency: number, seconds: number, palmMuted: boolean, variation: number) {
    const rate = ctx.sampleRate, period = Math.max(8, Math.floor(rate / frequency - .5))
    const buffer = ctx.createBuffer(1, Math.ceil((seconds + .15) * rate), rate), samples = buffer.getChannelData(0)
    const ring = new Float32Array(period)
    let seed = (Math.round(frequency * 100) + variation * 997 + 431) >>> 0, mean = 0
    for (let i = 0; i < period; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const phase = i / period
      ring[i] = ((seed / 2147483648 - 1) * .55 + Math.sin(phase * Math.PI * 2) * .45) * Math.sin(Math.PI * phase)
      mean += ring[i] / period
    }
    for (let i = 0; i < period; i++) ring[i] -= mean
    const damping = palmMuted ? .986 : .99975
    let peak = 0, previous = ring[period - 1]
    for (let i = 0; i < samples.length; i++) {
      const at = i % period, sample = ring[at]
      ring[at] = (sample + previous) * .5 * damping
      previous = sample
      // A small sustained fundamental keeps long bends singing through the amp.
      const sustain = palmMuted ? 0 : .095 * Math.sin(2 * Math.PI * i / (period + .5)) * Math.exp(-i / rate / 2)
      samples[i] = sample + sustain
      peak = Math.max(peak, Math.abs(samples[i]))
    }
    const level = .72 / Math.max(.01, peak)
    for (let i = 0; i < samples.length; i++) samples[i] *= level
    return { buffer, playbackRate: frequency * (period + .5) / rate }
  }
  function note(kind: GuitarArticulation, t: number, frequency: number, duration: number, volume: number, pan = 0) {
    const muted = kind === 'power' && duration < .19, release = kind === 'lead' ? .14 : kind === 'clean' ? .22 : .05
    const end = t + duration + release
    const pre = ctx.createBiquadFilter(), amp = ctx.createWaveShaper(), body = ctx.createBiquadFilter()
    const cabinet = ctx.createBiquadFilter(), gain = ctx.createGain(), stereo = ctx.createStereoPanner()
    pre.type = 'highpass'; pre.frequency.value = kind === 'power' ? 75 : 120
    amp.curve = curves[kind]; amp.oversample = '2x'
    body.type = 'peaking'; body.frequency.value = kind === 'lead' ? 1400 : 850; body.Q.value = .75; body.gain.value = kind === 'clean' ? 1 : 4
    cabinet.type = 'lowpass'; cabinet.frequency.value = kind === 'clean' ? 6000 : kind === 'lead' ? 4800 : 3700; cabinet.Q.value = .6
    stereo.pan.value = pan
    pre.connect(amp); amp.connect(body); body.connect(cabinet); cabinet.connect(gain); gain.connect(stereo); stereo.connect(destination)
    if (kind !== 'power') gain.connect(delaySend)
    gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(volume, t + .003)
    gain.gain.exponentialRampToValueAtTime(volume * (muted ? .2 : kind === 'clean' ? .38 : .8), t + duration)
    gain.gain.exponentialRampToValueAtTime(.0001, end)
    const sources: AudioBufferSourceNode[] = []
    const strings = kind === 'power' ? [[1, .64], [2 ** (7 / 12), .46], [2, .19]] : [[1, 1]]
    const levels: GainNode[] = []
    for (const [i, [ratio, level]] of strings.entries()) {
      const source = ctx.createBufferSource(), volumeNode = ctx.createGain()
      const picked = string(frequency * ratio, duration + release, muted, Math.round(t * 100) + Math.round(pan * 20) + i)
      source.buffer = picked.buffer; source.playbackRate.value = picked.playbackRate
      // Small pick-to-pick differences give the two rhythm takes their own sound.
      source.detune.setValueAtTime(kind === 'power' ? pan * 5 : kind === 'lead' ? -38 : 0, t)
      if (kind === 'lead') {
        source.detune.linearRampToValueAtTime(0, t + Math.min(.045, duration * .3))
        if (duration > .22) for (let at = .13; at < duration; at += .025) source.detune.setValueAtTime(Math.sin((at - .13) * Math.PI * 2 * 5.8) * 15, t + at)
      }
      volumeNode.gain.value = level; source.connect(volumeNode); volumeNode.connect(pre)
      source.start(t + i * .0015); source.stop(end + .01); sources.push(source); levels.push(volumeNode)
    }
    sources[0].onended = () => {
      for (const node of [...sources, ...levels, pre, amp, body, cabinet, gain, stereo]) node.disconnect()
    }
  }
  return { note }
}
