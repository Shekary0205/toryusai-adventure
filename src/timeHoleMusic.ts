import { SUBSPACE_START, UTSURO_FALL_IMPACT } from './subspaceSequence.ts'

/** The impact starts the fade; the last note disappears into the void. */
export function timeHoleFallMusicGain(fallTime: number | null) {
  if (fallTime === null) return 1
  const p = Math.max(0, Math.min(1, (fallTime - UTSURO_FALL_IMPACT) / (SUBSPACE_START - UTSURO_FALL_IMPACT)))
  return 1 - p * p * (3 - 2 * p)
}

// Keep the outgoing track audible until the incoming player is actually ready.
// A short equal-power crossfade bridges the two different tempos.
export class TimeHoleMusic {
  private players: [HTMLAudioElement, HTMLAudioElement]
  private onError: (failed: boolean) => void
  private generation = 0
  private frame = 0
  private mix = 0
  private gain = 1
  private disposed = false

  constructor(flight: HTMLAudioElement, utsuro: HTMLAudioElement, onError: (failed: boolean) => void) {
    this.players = [flight, utsuro]
    this.onError = onError
    this.applyVolumes()
  }

  private applyVolumes() {
    this.players[0].volume = .8 * this.gain * Math.cos(this.mix * Math.PI / 2)
    this.players[1].volume = .8 * this.gain * Math.sin(this.mix * Math.PI / 2)
  }

  setGain(gain: number) {
    this.gain = Math.max(0, Math.min(1, gain))
    this.applyVolumes()
  }

  reset(utsuro: boolean) {
    this.stop()
    for (const player of this.players) player.currentTime = 0
    this.mix = utsuro ? 1 : 0
    this.gain = 1
    this.applyVolumes()
  }

  stop() {
    ++this.generation
    cancelAnimationFrame(this.frame)
    for (const player of this.players) player.pause()
  }

  async sync(utsuro: boolean, playing: boolean) {
    if (this.disposed) return
    if (!playing) { this.stop(); return }
    const generation = ++this.generation
    cancelAnimationFrame(this.frame)
    const target = utsuro ? 1 : 0
    // Enabling sound for the first time during the boss should play that song
    // directly, without briefly starting the flight theme.
    if (this.players.every(player => player.paused) && (this.mix === 0 || this.mix === 1)) {
      this.mix = target
      this.applyVolumes()
    }
    const incoming = this.players[target], outgoing = this.players[1 - target]
    for (const player of this.players) player.muted = false
    try {
      // Resume both sides of an interrupted fade without moving either playhead.
      if (outgoing.volume > .001) void outgoing.play().catch(() => {})
      await incoming.play()
      if (this.disposed || generation !== this.generation) return
      this.onError(false)
      const from = this.mix, began = performance.now()
      const tick = (now: number) => {
        if (this.disposed || generation !== this.generation) return
        const progress = Math.min(1, (now - began) / 1200)
        this.mix = from + (target - from) * progress
        this.applyVolumes()
        if (progress < 1 && from !== target) this.frame = requestAnimationFrame(tick)
        else { outgoing.pause(); outgoing.volume = 0 }
      }
      tick(began)
    } catch (error) {
      if (!this.disposed && generation === this.generation && (error as Error).name !== 'AbortError') this.onError(true)
    }
  }

  dispose() { this.disposed = true; this.stop() }
}
