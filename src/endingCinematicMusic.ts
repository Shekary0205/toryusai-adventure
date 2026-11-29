import { AWAKENING_DURATION } from './festivalAwakeningMotion.ts'
import type { EndingScene } from './festivalEndingSequence'

export type EndingAudioBus = { context: AudioContext; output: AudioNode }
export type GetEndingAudio = () => EndingAudioBus | null
type LoadTrack = (context: AudioContext, url: string) => Promise<AudioBuffer>

const loadTrack: LoadTrack = async (context, url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Ending soundtrack: HTTP ${response.status}`)
  return context.decodeAudioData(await response.arrayBuffer())
}

export function cinematicMusicPosition(scene: EndingScene, elapsed: number): number | null {
  if (scene === 'awakening') return elapsed / 1000
  if (scene === 'seal') return (AWAKENING_DURATION + elapsed) / 1000
  return null
}

// Music, wind and impacts are one non-looping master, locked to visible time.
// The existing gesture-unlocked context is shared by the game and the preview.
export default class EndingCinematicMusic {
  private bus: EndingAudioBus | null = null
  private buffer: AudioBuffer | null = null
  private loading = false
  private failed = false
  private wasPlaying = false
  private disposed = false
  private source: AudioBufferSourceNode | null = null
  private gain: GainNode | null = null
  private startedAt = 0
  private offset = 0
  private url: string
  private getAudio: GetEndingAudio
  private load: LoadTrack

  constructor(url: string, getAudio: GetEndingAudio, load: LoadTrack = loadTrack) {
    this.url = url; this.getAudio = getAudio; this.load = load
  }

  stop() {
    const source = this.source, gain = this.gain, context = this.bus?.context
    this.source = null; this.gain = null
    if (!source) return
    if (gain && context?.state === 'running') {
      gain.gain.setTargetAtTime(0, context.currentTime, .004)
      source.stop(context.currentTime + .02)
    } else {
      source.stop(); source.disconnect(); gain?.disconnect()
    }
  }

  sync(scene: EndingScene, elapsed: number, playing: boolean) {
    if (this.disposed) return
    if (playing && !this.wasPlaying) this.failed = false
    this.wasPlaying = playing
    const bus = this.getAudio()
    if (!bus || bus.context.state === 'closed') { this.stop(); return }
    if (bus.context !== this.bus?.context || bus.output !== this.bus?.output) {
      this.stop(); this.bus = bus; this.buffer = null; this.loading = false; this.failed = false
    }
    if (!this.buffer && !this.loading && !this.failed) {
      this.loading = true
      const current = this.bus
      void this.load(bus.context, this.url).then(buffer => {
        if (!this.disposed && this.bus === current) { this.buffer = buffer; this.loading = false }
      }).catch(error => {
        if (!this.disposed && this.bus === current) {
          this.loading = false; this.failed = true
          console.warn('Ending soundtrack could not be loaded', error)
        }
      })
    }
    const position = cinematicMusicPosition(scene, elapsed)
    if (!playing || position === null || bus.context.state !== 'running') { this.stop(); return }
    if (!this.buffer || position >= this.buffer.duration) { this.stop(); return }
    if (this.source && Math.abs(this.offset + bus.context.currentTime - this.startedAt - position) < .12) return
    this.stop()
    const source = bus.context.createBufferSource(), gain = bus.context.createGain()
    source.buffer = this.buffer; source.loop = false
    gain.gain.setValueAtTime(0, bus.context.currentTime)
    gain.gain.linearRampToValueAtTime(1, bus.context.currentTime + .015)
    source.connect(gain); gain.connect(bus.output)
    this.offset = Math.max(0, position); this.startedAt = bus.context.currentTime
    this.source = source; this.gain = gain
    source.onended = () => {
      source.disconnect(); gain.disconnect()
      if (this.source === source) { this.source = null; this.gain = null }
    }
    source.start(this.startedAt, this.offset)
  }

  dispose() { this.stop(); this.disposed = true; this.buffer = null }
}
