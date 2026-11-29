import { SUBSPACE_DURATION, subspaceFrame } from './subspaceSequence.ts'

// Play the authored film at natural speed. The silent beat before the letter
// holds only the story clock; atmosphere and music continue without a seek.
const PAUSES = [{ at: 22, duration: 4 }, { at: 31, duration: 3 }]

export function createSubspaceDialogueDirector() {
  let time = 0, ambient = 0, memoryWait = 0, memoryReleased = false
  const snapshot = () => ({ time, ambient, line: subspaceFrame(time).line, awaitingInput: time === 44 && !memoryReleased, ended: time >= SUBSPACE_DURATION })
  return {
    get current() { return snapshot() },
    next() { if (time === 44) memoryReleased = true },
    step(delta: number, playing = true) {
      if (!playing || time >= SUBSPACE_DURATION) return snapshot()
      const dt = Math.max(0, Math.min(.05, Number.isFinite(delta) ? delta : 0))
      ambient += dt
      let storyTime = ambient
      for (const pause of PAUSES) {
        storyTime -= Math.max(0, Math.min(pause.duration, storyTime - pause.at))
      }
      storyTime -= memoryWait
      if (!memoryReleased && storyTime >= 44) {
        memoryWait += storyTime - 44
        storyTime = 44
      }
      time = Math.min(SUBSPACE_DURATION, storyTime)
      return snapshot()
    },
    reset() { time = 0; ambient = 0; memoryWait = 0; memoryReleased = false },
    finish() { time = SUBSPACE_DURATION },
  }
}
export type SubspaceDialogueDirector = ReturnType<typeof createSubspaceDialogueDirector>
