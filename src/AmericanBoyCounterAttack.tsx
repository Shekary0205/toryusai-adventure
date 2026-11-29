import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import americanBoy from './assets/american-boy.png'
import shadowBoxes from './assets/oni-smoke/american-boy-shadows.json'
import { AMERICAN_BOY_PUNCH, type AmericanBoyCounter } from './americanBoyCounter'
import './americanBoyCounter.css'

type Props = {
  attack: AmericanBoyCounter
  targetLabel: string
  sourceRef: RefObject<HTMLDivElement | null>
  targetRefs: RefObject<(HTMLButtonElement | null)[]>
  onLaunch: () => void
  onImpact: (attack: AmericanBoyCounter) => void
  onDone: () => void
}

// The body, arm and close-up fist all sample the original illustration. No
// substitute glove, emoji, or recoloured drawing is used for the punch.
// The art's dark shadow and warm glow are pre-rendered per part (tools/make_oni_smoke.py) and
// laid under it, the arm's turning with the arm, so no drop-shadow is recomputed while it swings.
// They stretch with the fighter, so they come for a few fighter widths (CSS px) and the nearest is used.
// Boxes are [left, top, width, height] in % of the art, as written by the tool.
type ShadowWidth = keyof typeof shadowBoxes
const shadowArt = import.meta.glob<string>('./assets/oni-smoke/american-boy-*-shadow.webp', { eager: true, import: 'default', query: '?url' })
const shadowSrc = (width: ShadowWidth, side: 'left' | 'right', part: 'body' | 'arm') => shadowArt[`./assets/oni-smoke/american-boy-${width}-${side}-${part}-shadow.webp`]
const SHADOW_WIDTHS = Object.keys(shadowBoxes) as ShadowWidth[]
const nearestShadow = (width: number) => SHADOW_WIDTHS.reduce((best, key) => Math.abs(Math.log(+key / width)) < Math.abs(Math.log(+best / width)) ? key : best)
const ARM_ORIGIN = { left: '30.018% 44.168%', right: '72.744% 45.549%' }
const shadowBox = ([left, top, width, height]: number[]): CSSProperties => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` })
// The fighter's width as americanBoyCounter.css lays it out, known before the counter is on screen.
const expectedFighterWidth = () => window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches ? .43 * window.innerHeight : Math.min(.72 * window.innerWidth, .46 * window.innerHeight, 420)
// Fetch this screen's shadow images (about 100KB) ahead of the battle, so the glow never pops in mid-punch.
const fetchedShadows = new Set<ShadowWidth>()
const prefetchShadows = () => {
  const width = nearestShadow(expectedFighterWidth())
  if (fetchedShadows.has(width)) return
  fetchedShadows.add(width)
  for (const side of ['left', 'right'] as const) for (const part of ['body', 'arm'] as const) new Image().src = shadowSrc(width, side, part)
}
if (typeof window !== 'undefined') { prefetchShadows(); window.addEventListener('resize', prefetchShadows) }
export default function AmericanBoyCounterAttack(props: Props) {
  const { attack, targetLabel } = props
  const id = useId().replace(/:/g, '')
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  latest.current = props
  const [landed, setLanded] = useState(false)
  const fighter = useRef<HTMLDivElement>(null)
  const [shadowWidth, setShadowWidth] = useState(() => nearestShadow(expectedFighterWidth()))
  const left = attack.side === 'left'
  const shadow = shadowBoxes[shadowWidth][attack.side]
  const arm = left ? 'M0 380H240V546L312 553L344 601L348 755H0Z' : 'M1086 404H870V567L795 579L778 628L773 774H1086Z'

  useEffect(() => {
    const element = root.current!
    let frame = 0, elapsed = 0, last: number | null = null, launched = false, impacted = false
    const measure = () => {
      // Layout width, which the lunge's scale does not change.
      const fighterWidth = fighter.current?.offsetWidth
      if (fighterWidth) setShadowWidth(nearestShadow(fighterWidth))
      const box = element.getBoundingClientRect()
      const source = latest.current.sourceRef.current?.getBoundingClientRect()
      const target = latest.current.targetRefs.current[attack.target]?.getBoundingClientRect()
      if (source) {
        element.style.setProperty('--ab-origin-x', `${source.left + source.width / 2 - box.left}px`)
        element.style.setProperty('--ab-origin-y', `${source.top + source.height / 2 - box.top}px`)
      }
      if (target) {
        element.style.setProperty('--ab-target-x', `${target.left + target.width / 2 - box.left}px`)
        element.style.setProperty('--ab-target-y', `${target.top + target.height / 2 - box.top}px`)
        element.style.setProperty('--ab-target-width', `${target.width + 12}px`)
        element.style.setProperty('--ab-target-height', `${target.height + 12}px`)
      }
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    if (props.sourceRef.current) observer.observe(props.sourceRef.current)
    const card = props.targetRefs.current[attack.target]
    if (card) observer.observe(card)
    measure()
    const tick = (now: number) => {
      if (last !== null && !document.hidden) elapsed += now - last
      last = document.hidden ? null : now
      element.style.setProperty('--ab-delay', `${-elapsed}ms`)
      element.dataset.stage = elapsed >= AMERICAN_BOY_PUNCH.impact ? 'impact' : elapsed >= AMERICAN_BOY_PUNCH.launch ? 'punch' : 'charge'
      if (!launched && elapsed >= AMERICAN_BOY_PUNCH.launch) { launched = true; latest.current.onLaunch() }
      if (!impacted && elapsed >= AMERICAN_BOY_PUNCH.impact) {
        impacted = true
        setLanded(true)
        latest.current.onImpact(attack)
      }
      if (elapsed >= AMERICAN_BOY_PUNCH.finish) { latest.current.onDone(); return }
      frame = requestAnimationFrame(tick)
    }
    // Backgrounding must not skip the wind-up or silently apply damage.
    const visibility = () => { last = null }
    document.addEventListener('visibilitychange', visibility)
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility) }
  }, [attack.id])

  return <div ref={root} className="american-counter" data-side={attack.side} data-stage="charge"
    style={{ '--ab-duration': `${AMERICAN_BOY_PUNCH.finish}ms`, '--ab-direction': left ? -1 : 1 } as CSSProperties}>
    <div className="american-counter-shade" aria-hidden="true" />
    <div className="american-counter-speed" aria-hidden="true" />
    <div className="american-counter-banner" aria-hidden="true"><span>アメリカンボーイの反撃！</span><strong>マッスルパンチ!!</strong></div>
    <div ref={fighter} className="american-counter-fighter" aria-hidden="true">
      <div className="american-counter-afterimage"><img src={americanBoy} alt="" /></div>
      <div className="american-counter-art">
        <img className="american-counter-shadow" src={shadowSrc(shadowWidth, attack.side, 'body')} alt="" style={shadowBox(shadow.body)} />
        <div className="american-counter-arm" style={{ transformOrigin: ARM_ORIGIN[attack.side] }}><img className="american-counter-shadow" src={shadowSrc(shadowWidth, attack.side, 'arm')} alt="" style={shadowBox(shadow.arm)} /></div>
        <svg viewBox="0 0 1086 1449">
          <defs>
            <mask id={`${id}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width="1086" height="1449">
              <rect width="1086" height="1449" fill="white" /><path d={arm} fill="black" />
            </mask>
          </defs>
          <image href={americanBoy} width="1086" height="1449" mask={`url(#${id}-body)`} />
        </svg>
        {/* The arm turns as an HTML layer (same origin, in % of the art), so the SVG never repaints. */}
        <div className="american-counter-arm" style={{ transformOrigin: ARM_ORIGIN[attack.side] }}>
          <svg viewBox="0 0 1086 1449">
            <defs><clipPath id={`${id}-arm`}><path d={arm} /></clipPath></defs>
            <image href={americanBoy} width="1086" height="1449" clipPath={`url(#${id}-arm)`} />
          </svg>
        </div>
      </div>
    </div>
    <div className="american-counter-contact" aria-hidden="true">
      <div className="american-counter-burst" />
      <div className="american-counter-ring" />
      <div className="american-counter-ring american-counter-ring--second" />
      <div className="american-counter-fist">
        <svg viewBox={left ? '96 405 138 126' : '881 429 138 126'}>
          <defs><clipPath id={`${id}-fist`}><path d={left
            ? 'M106 480Q104 449 143 424Q170 402 192 414Q216 425 225 448Q230 466 219 479Q233 492 219 506Q202 522 181 514Q165 507 153 495L124 521L104 505Z'
            : 'M888 503Q884 482 901 459Q924 432 951 439Q980 445 995 467Q1008 485 1005 512L977 541L948 527Q928 541 911 528Q884 530 888 503Z'} /></clipPath></defs>
          <image href={americanBoy} width="1086" height="1449" clipPath={`url(#${id}-fist)`} />
        </svg>
      </div>
      <strong className="american-counter-impact-word">ドンッ!</strong>
      {Array.from({ length: 10 }, (_, index) => <i className="american-counter-spark" key={index} style={{ '--ab-angle': `${index * 36}deg` } as CSSProperties} />)}
    </div>
    <div className="american-counter-target" aria-hidden="true"><span>−{attack.damage}</span></div>
    <div className="american-counter-report" role="status" aria-live="polite" aria-atomic="true">
      {landed ? <><strong>{targetLabel}に {attack.damage} ダメージ！</strong><span>アメリカンボーイのマッスルパンチ！</span></>
        : <><strong>アメリカンボーイの反撃！</strong><span>{targetLabel}をねらって、拳を振りかぶる…！</span></>}
    </div>
  </div>
}
