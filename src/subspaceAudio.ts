import { PRESENT_MEMORY } from './utsuroBgm'
import { FALL_CONTACT } from './subspaceFallMotion'
import { createSubspaceMusicClock } from './subspaceMusicClock'

/** Independent musical playhead; only fall impacts follow the picture clock. */
export default function createSubspaceAudio(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = .65
  master.connect(ctx.destination)
  const voices = new Set<AudioScheduledSourceNode>()
  const air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .6), ctx.sampleRate)
  const samples = air.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const clock = createSubspaceMusicClock()
  let lastTime = -1, audible = false
  master.gain.value = 0
  const tone = (hz: number, duration: number, volume: number, type: OscillatorType = 'sine', endHz = hz) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime
    osc.type = type; osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(endHz, now + duration)
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(volume, now + Math.min(.1, duration * .15))
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration)
    osc.connect(gain); gain.connect(master); voices.add(osc)
    osc.start(now); osc.stop(now + duration + .05)
    osc.onended = () => { voices.delete(osc); osc.disconnect(); gain.disconnect() }
  }
  const noise = (duration: number, volume: number, frequency: number) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), now = ctx.currentTime
    source.buffer = air; source.loop = true; filter.type = 'lowpass'; filter.frequency.value = frequency
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(volume, now + .015)
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration)
    source.connect(filter); filter.connect(gain); gain.connect(master); voices.add(source)
    source.start(now); source.stop(now + duration)
    source.onended = () => { voices.delete(source); source.disconnect(); filter.disconnect(); gain.disconnect() }
  }
  const stop = () => {
    for (const voice of voices) { voice.stop(); voice.disconnect() }
    voices.clear(); lastTime = -1
  }
  return {
    update(time: number, playing: boolean) {
      const running = playing && ctx.state === 'running'
      const score = clock.update(time, ctx.currentTime, running)
      if (audible !== running) {
        audible = running
        master.gain.cancelScheduledValues(ctx.currentTime)
        master.gain.setTargetAtTime(running ? .65 : 0, ctx.currentTime, running ? .12 : .045)
      }
      if (!running) { lastTime = time; return }
      if (lastTime >= 0 && time - lastTime < .5) for (const contact of Object.values(FALL_CONTACT)) {
        if (lastTime < contact && time >= contact) {
          tone(92, .42, .22, 'sine', 28); noise(.28, .15, 620)
        }
      }
      lastTime = time
      const { tick, mix } = score
      if (!score.newTick) return
      if (mix.fall > .005) {
        if (time < 5 && tick % 2 === 0) noise(.55, .022 + time * .006, 650 + time * 270)
        if (time < 3.8 && tick % 8 === 0) { tone(68, 1.8, .15 * mix.fall, 'sine', 25); tone(340, 1.6, .016 * mix.fall, 'triangle', 65) }
      }
      if (mix.void > .005 && tick % 12 === 0) { tone(48, .24, .13 * mix.void); tone(44, .5, .07 * mix.void) }
      const hopeful = mix.hope + mix.memory + mix.rise + mix.resolve
      if (hopeful > .005) {
        const bright = mix.rise + mix.resolve, remembering = mix.memory + bright
        const index = tick % PRESENT_MEMORY.length
        const note = PRESENT_MEMORY[index]
        if (note) {
          tone(note, 1.25, .06 * mix.hope, 'triangle')
          tone(note * 2, 1, .07 * remembering, 'triangle')
          tone(note * 4, 1.6, .018 * hopeful)
        }
        const chords = [[130.81, 164.81, 220], [130.81, 174.61, 220], [130.81, 164.81, 196], [146.83, 196, 246.94]]
        if (tick % 8 === 0) {
          const chord = chords[Math.floor(tick / 8) % chords.length]
          chord.forEach(hz => tone(hz, 2.1, .024 * hopeful + .023 * bright, 'triangle'))
        }
        if (tick % 4 === 0) tone(110, .28, .1 * remembering + .1 * bright, 'sine', 38)
        else if (tick % 2 === 0 && bright > .005) tone(110, .28, .2 * bright, 'sine', 38)
        if (bright > .005) tone([440, 523.25, 659.25, 880][tick % 4], .22, .028 * bright, 'triangle')
      }
      if (mix.threat > .005) {
        if (tick % 8 === 0) { tone(55, 2, .16 * mix.threat); tone(82.41, 2, .065 * mix.threat, 'triangle'); tone(116.54, 1.8, .025 * mix.threat) }
        if (tick % 2 === 0) tone(73.42, .24, .13 * mix.threat, 'sine', 35)
      }
    },
    dispose() { stop(); master.disconnect() },
  }
}
