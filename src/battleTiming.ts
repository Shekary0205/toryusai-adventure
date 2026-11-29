// The ordinary battle marker and every action using that bar share this clock mapping.
export function battleRhythmPosition(beat: number): number {
  const phase = (beat + .5) % 2
  return (phase <= 1 ? phase : 2 - phase) * 100
}

// Splitting at the two ends preserves the total size of both original windows.
export function battleTimingZones(window: number, edges: boolean) {
  return edges ? [{ left: 0, width: window }, { left: 100 - window, width: window }] : [{ left: 50 - window, width: window * 2 }]
}
export function battleTimingQuality(position: number, windows: { perfect: number; good: number }, edges = false) {
  const distance = edges ? Math.min(position, 100 - position) : Math.abs(position - 50)
  if (!Number.isFinite(position) || position < 0 || position > 100) return { quality: 'hit' as const, mult: 1 }
  if (distance <= windows.perfect) return { quality: 'perfect' as const, mult: 2.2 }
  if (distance <= windows.good) return { quality: 'good' as const, mult: 1.4 }
  return { quality: 'hit' as const, mult: 1 }
}
