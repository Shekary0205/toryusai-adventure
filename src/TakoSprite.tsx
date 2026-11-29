import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import TakoTentacles from './TakoTentacles'
import { takoBeatPose, TAKO_ACTION_MS, type TakoAction } from './takoMotion'
import './takoMotion.css'

export default function TakoSprite({ getBeat, action, paused = false }: { getBeat: () => number; action?: TakoAction; paused?: boolean }) {
  const body = useRef<HTMLDivElement>(null)
  const actionBody = useRef<HTMLDivElement>(null)
  const [motion, setMotion] = useState<TakoAction | null>(null)
  const kind = action?.kind
  const id = action?.id

  useEffect(() => {
    if (!kind || id === undefined) { setMotion(null); return }
    setMotion({ kind, id })
    const timer = setTimeout(() => setMotion(null), TAKO_ACTION_MS[kind])
    return () => clearTimeout(timer)
  }, [kind, id])

  useLayoutEffect(() => {
    if (motion) actionBody.current?.getAnimations().forEach(animation => { animation.cancel(); animation.play() })
  }, [motion])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const animate = () => {
      if (body.current) {
        const pose = takoBeatPose(getBeat())
        body.current.style.transform = `translateY(${pose.y}px) rotate(${pose.rotate}deg) scale(${pose.scaleX}, ${pose.scaleY})`
      }
      frame = requestAnimationFrame(animate)
    }
    const update = () => {
      cancelAnimationFrame(frame)
      if (paused || preference.matches) {
        if (body.current) body.current.style.transform = 'none'
      } else frame = requestAnimationFrame(animate)
    }
    update()
    preference.addEventListener('change', update)
    return () => { cancelAnimationFrame(frame); preference.removeEventListener('change', update) }
  }, [getBeat, paused])

  return <div className="tako-sprite" data-motion={motion?.kind ?? 'idle'} data-paused={paused}>
    <div className="tako-sprite-beat" ref={body}>
      <div ref={actionBody} className="tako-sprite-action" data-action-id={motion?.id}
        style={motion ? { animationDuration: `${TAKO_ACTION_MS[motion.kind]}ms` } : undefined}>
        <TakoTentacles getBeat={getBeat} paused={paused} />
      </div>
    </div>
    {motion?.kind === 'attack' && <div key={motion.id} className="tako-attack-strokes" aria-hidden="true"><i /><i /><i /></div>}
    {motion?.kind === 'hurt' && <span key={motion.id} className="tako-hurt-star" aria-hidden="true">✦</span>}
  </div>
}
