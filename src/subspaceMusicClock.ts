export type SubspaceMusicMood = 'fall' | 'void' | 'hope' | 'memory' | 'rise' | 'threat' | 'resolve'
export function subspaceMusicMood(sceneTime: number): SubspaceMusicMood {
  return sceneTime < 7 ? 'fall' : sceneTime < 23 ? 'void' : sceneTime < 45 ? 'hope' : sceneTime < 63 ? 'memory' : sceneTime < 75 ? 'rise' : sceneTime < 86 ? 'threat' : 'resolve'
}

// Audio advances only by real elapsed time. Dialogue taps never seek the score.
export function createSubspaceMusicClock() {
  let elapsed = 0, previous: number | null = null, tick = -1
  let previousPlaying = false
  const mix: Record<SubspaceMusicMood, number> = { fall: 0, void: 0, hope: 0, memory: 0, rise: 0, threat: 0, resolve: 0 }
  return { update(sceneTime: number, audioTime: number, playing: boolean) {
    const dt = previous !== null && previousPlaying && playing ? Math.max(0, Math.min(.1, audioTime - previous)) : 0
    previous = audioTime; previousPlaying = playing
    if (playing) elapsed += dt
    const mood = subspaceMusicMood(sceneTime)
    for (const key of Object.keys(mix) as SubspaceMusicMood[]) {
      // A 1.8-second blend, also when several dialogue lines are skipped at once.
      const blend = 1 - Math.exp(-dt / .6)
      mix[key] += ((key === mood ? 1 : 0) - mix[key]) * blend
    }
    const currentTick = Math.floor(elapsed * 4)
    const newTick = playing && currentTick !== tick
    if (newTick) tick = currentTick
    return { elapsed, tick: currentTick, newTick, mix: { ...mix } }
  } }
}
