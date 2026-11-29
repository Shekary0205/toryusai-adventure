import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'
import PaintSplash from './PaintSplash'

// Anchor the rebound to the sampled bar position and the ally that took damage.
// This layer is visual only; Battle owns the single damage application and timer.
export default function PaintReflectionEffect({ position, target, screenRef, barRef, partyCards, paused }: {
  position: number
  target: number
  screenRef: RefObject<HTMLDivElement | null>
  barRef: RefObject<HTMLDivElement | null>
  partyCards: RefObject<(HTMLButtonElement | null)[]>
  paused: boolean
}) {
  const [geometry, setGeometry] = useState<CSSProperties | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const screen = screenRef.current?.getBoundingClientRect()
      const bar = barRef.current?.getBoundingClientRect()
      const card = partyCards.current[target]?.getBoundingClientRect()
      if (!screen || !bar || !card) return
      const x = bar.left - screen.left + bar.width * position / 100
      const y = bar.top - screen.top + bar.height / 2
      const hitX = card.left - screen.left + card.width / 2
      const hitY = card.top - screen.top + card.height / 2
      setGeometry({ '--paint-x': `${x}px`, '--paint-y': `${y}px`, '--paint-hit-x': `${hitX}px`, '--paint-hit-y': `${hitY}px`, '--paint-dx': `${hitX - x}px`, '--paint-dy': `${hitY - y}px`, '--paint-hit-size': `${Math.min(card.width * 1.7, 200)}px` } as CSSProperties)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [position, target, screenRef, barRef, partyCards])

  if (!geometry) return null
  return <div className="paint-reflection-effect" data-paused={paused} style={geometry} aria-hidden="true">
    <div className="paint-reflection-vignette" />
    <PaintSplash className="paint-reflection-source" />
    {Array.from({ length: 8 }, (_, i) => <div className="paint-reflection-flight" key={i} style={{ '--i': i, '--scatter': `${(i % 2 ? -1 : 1) * (8 + i * 4)}px` } as CSSProperties}>
      <PaintSplash variant={i} />
    </div>)}
    <div className="paint-reflection-impact">
      <i className="paint-reflection-ring" />
      <PaintSplash variant={1} className="paint-reflection-splat" />
      {Array.from({ length: 10 }, (_, i) => <i className="paint-reflection-drop" key={i} style={{ '--i': i, '--drop-x': `${Math.cos(i * Math.PI / 5) * (40 + i % 3 * 12)}px`, '--drop-y': `${Math.sin(i * Math.PI / 5) * (30 + i % 3 * 10)}px` } as CSSProperties} />)}
    </div>
  </div>
}
