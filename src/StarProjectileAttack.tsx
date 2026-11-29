import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { STAR_THROW, starFlightPoint, type StarThrowSound } from './starProjectileRules'
import './starProjectileAttack.css'

type Point = { x: number; y: number }
type Shot = { id: number; order: number; target: number; launch: number; from: Point; hit: boolean; launched: boolean; damage: number; impactAt: number; end: Point }
type Props = {
  active: boolean; paused: boolean
  screenRef: RefObject<HTMLDivElement | null>; enemyRef: RefObject<HTMLDivElement | null>
  partyCards: RefObject<(HTMLButtonElement | null)[]>
  getTarget: (preferred: number) => number
  onHit: (target: number) => { damage: number; defeated: boolean }
  onSound: (sound: StarThrowSound) => void
}
function StarArt() {
  return <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3 40 22 61 24 45 38 50 59 32 48 14 59 19 38 3 24 24 22Z" fill="currentColor" stroke="#fff8d1" strokeWidth="2" strokeLinejoin="round"/><path d="M32 3 32 32 3 24 24 22ZM32 32 50 59 32 48ZM32 32 61 24 45 38Z" fill="#a364ec" opacity=".3"/><path d="m32 17 4 11 12 1-9 7 3 12-10-6-10 6 3-12-9-7 12-1Z" fill="#fff9d2" opacity=".55"/></svg>
}
// The thrown stars' glow and shadow, pre-rendered from their old drop-shadow filters (tools/make_star_glow.py)
// and turned and scaled with the star. The body is clamp(29px, 6vw, 43px) wide; images exist for 29, 36 and 43px.
const glowArt = import.meta.glob<string>('./assets/star-glow/*.webp', { eager: true, import: 'default', query: '?url' })
const TINTS = [['#ffd76a', 'gold'], ['#d4afff', 'violet'], ['#91e7ff', 'cyan']] as const
const glowFor = (order: number) => {
  const width = Math.min(43, Math.max(29, window.innerWidth * .06))
  return glowArt[`./assets/star-glow/${TINTS[order][1]}-${width < 32.5 ? 29 : width < 39.5 ? 36 : 43}.webp`]
}

// A separate battle clock: quiz resolution and the spotlight do not restart or block the barrage.
export default function StarProjectileAttack(props: Props) {
  const { active, paused, screenRef, enemyRef, partyCards } = props
  const root = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<number, HTMLDivElement>())
  const shots = useRef<Shot[]>([])
  const [visible, setVisible] = useState<Shot[]>([])
  const [charging, setCharging] = useState(false)
  const [hidden, setHidden] = useState(() => document.hidden)
  const [report, setReport] = useState('')
  const callbacks = useRef(props)
  const clock = useRef({ value: 0, epoch: performance.now(), running: active && !paused && !document.hidden })
  const nextVolley = useRef<number>(STAR_THROW.first)
  const cursor = useRef(0), serial = useRef(0), chargeUntil = useRef(0)
  const marked = useRef(new Map<HTMLButtonElement, number>())
  const geometry = useRef({ width: 1, from: { x: 0, y: 0 }, targets: [] as Point[] })
  const stopped = useRef(false)
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  // Last value written per element and property: a value is only written when it changes.
  const written = useRef(new WeakMap<HTMLElement, Record<string, string>>())
  const write = (element: HTMLElement, name: string, value: string) => {
    let last = written.current.get(element)
    if (!last) written.current.set(element, last = {})
    if (last[name] === value) return
    last[name] = value
    if (name.startsWith('--')) element.style.setProperty(name, value)
    else element.style[name as 'transform' | 'opacity'] = value
  }
  useLayoutEffect(() => { callbacks.current = props })
  const sample = () => clock.current.value + (clock.current.running ? performance.now() - clock.current.epoch : 0)
  const freeze = () => { const latest = callbacks.current; clock.current = { value: sample(), epoch: performance.now(), running: latest.active && !latest.paused && !document.hidden } }
  useLayoutEffect(freeze, [active, paused])
  const clearMarks = () => { marked.current.forEach((_, card) => { delete card.dataset.starHit }); marked.current.clear() }
  const measure = () => {
    const screen = screenRef.current, enemy = enemyRef.current
    if (!screen || !enemy) return
    const outer = screen.getBoundingClientRect(), body = enemy.getBoundingClientRect()
    const point = (rect: DOMRect, x: number, y: number) => ({ x: rect.left + rect.width * x - outer.left + screen.scrollLeft, y: rect.top + rect.height * y - outer.top + screen.scrollTop })
    geometry.current = { width: outer.width, from: point(body, .72, .38), targets: partyCards.current.map(card => card ? point(card.getBoundingClientRect(), .5, .38) : { x: outer.width / 2, y: outer.height }) }
    if (source.current) source.current.style.transform = `translate(${geometry.current.from.x}px, ${geometry.current.from.y}px)`
  }
  useLayoutEffect(measure)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure)
    if (screenRef.current) observer.observe(screenRef.current)
    partyCards.current.forEach(card => { if (card) observer.observe(card) })
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [screenRef, enemyRef, partyCards])
  // Load the glows before the first volley, so no star flies without one.
  useEffect(() => { TINTS.forEach((_, order) => { new Image().src = glowFor(order) }) }, [])
  useEffect(() => {
    if (active) return
    shots.current = []; setVisible([]); setCharging(false); clearMarks()
  }, [active])

  useEffect(() => {
    let frame = 0
    const tick = () => {
      const latest = callbacks.current, now = sample()
      if (latest.active && !latest.paused && !document.hidden && !stopped.current) {
        if (now >= nextVolley.current) {
          const target = latest.getTarget(cursor.current)
          if (target >= 0) {
            measure()
            shots.current.push(...Array.from({ length: STAR_THROW.count }, (_, order): Shot => ({ id: ++serial.current, order, target, launch: now + STAR_THROW.charge + order * STAR_THROW.stagger, from: { ...geometry.current.from }, hit: false, launched: false, damage: 0, impactAt: 0, end: { ...geometry.current.targets[target] } })))
            chargeUntil.current = now + STAR_THROW.charge
            setCharging(true); setVisible([...shots.current]); setReport('')
            cursor.current = target + 1
          }
          // Do not catch up with a burst after a delayed frame or a suspended tab.
          nextVolley.current = now + STAR_THROW.interval
        }
        if (chargeUntil.current && now >= chargeUntil.current) { chargeUntil.current = 0; setCharging(false) }
        for (const shot of shots.current) {
          if (shot.hit || now < shot.launch) continue
          const target = latest.getTarget(shot.target)
          if (target < 0) { stopped.current = true; break }
          shot.target = target
          if (!shot.launched) { shot.launched = true; latest.onSound('star-throw') }
          if (now >= shot.launch + STAR_THROW.flight) {
            // Resolve once before notifying the parent, including on the defeat frame.
            shot.hit = true; shot.impactAt = now
            shot.end = { ...geometry.current.targets[target] }
            const result = latest.onHit(target)
            shot.damage = result.damage
            if (result.damage) {
              latest.onSound('star-impact')
              const card = latest.partyCards.current[target]
              if (card) { card.dataset.starHit = String(shot.id); marked.current.set(card, now + STAR_THROW.impact) }
              setReport(`星が命中！ HP −${result.damage}`)
            }
            setVisible([...shots.current])
            if (result.defeated) { stopped.current = true; break }
          }
        }
        const remaining = shots.current.filter(shot => !shot.hit || now < shot.impactAt + STAR_THROW.impact)
        if (remaining.length !== shots.current.length) { shots.current = remaining; setVisible([...remaining]) }
        marked.current.forEach((until, card) => { if (now >= until) { delete card.dataset.starHit; marked.current.delete(card) } })
      }
      if (source.current) write(source.current, '--star-charge', String(chargeUntil.current ? Math.max(0, 1 - (chargeUntil.current - now) / STAR_THROW.charge) : 0))
      for (const shot of shots.current) {
        const node = nodes.current.get(shot.id)
        if (!node) continue
        const t = Math.min(1, Math.max(0, (now - shot.launch) / STAR_THROW.flight))
        const to = shot.hit ? shot.end : geometry.current.targets[shot.target] ?? shot.end
        const bend = to.x < geometry.current.width / 2 ? 14 + shot.order * 20 : geometry.current.width - 14 - shot.order * 20
        const point = shot.hit ? to : starFlightPoint(shot.from, to, bend, t)
        const hitProgress = shot.hit ? Math.min(1, (now - shot.impactAt) / STAR_THROW.impact) : 0
        write(node, 'transform', `translate3d(${point.x}px, ${point.y}px, 0)`)
        write(node, 'opacity', String(now < shot.launch ? 0 : 1 - hitProgress))
        const dx = 2 * (1 - t) * (bend - shot.from.x) + 2 * t * (to.x - bend)
        const dy = to.y - shot.from.y - Math.cos(t * Math.PI) * 35 * Math.PI
        write(node, '--star-trail-angle', `${Math.atan2(dy, dx) * 180 / Math.PI - 90}deg`)
        write(node, '--star-spin', `${reduced.current ? 15 : shot.order * 45 + t * 600}deg`)
        write(node, '--star-burst', String(hitProgress))
        write(node, '--star-size', String(.7 + t * .5))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const visibility = () => { freeze(); setHidden(document.hidden) }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const changeMotion = () => { reduced.current = motion.matches }
    document.addEventListener('visibilitychange', visibility); motion.addEventListener('change', changeMotion)
    return () => { cancelAnimationFrame(frame); clearMarks(); document.removeEventListener('visibilitychange', visibility); motion.removeEventListener('change', changeMotion) }
  }, [])

  return <div ref={root} className="star-projectile-attack" data-active={active} data-paused={paused || hidden} data-charging={charging}>
    <div ref={source} className="star-throw-charge" aria-hidden="true"><StarArt/><i/><i/><i/></div>
    {visible.map(shot => <div key={shot.id} ref={el => { if (el) nodes.current.set(shot.id, el); else nodes.current.delete(shot.id) }} className="thrown-star" data-hit={shot.hit} data-target={shot.target} style={{ '--star-tint': TINTS[shot.order][0], '--star-glow': `url(${glowFor(shot.order)})` } as CSSProperties} aria-hidden="true">
      <div className="thrown-star-trail"/><div className="thrown-star-body"><StarArt/></div>
      {shot.hit && <div className="thrown-star-impact"><strong>−{shot.damage}</strong>{Array.from({ length: 6 }, (_, i) => <i key={i} style={{ '--spark-x': `${Math.cos(i * Math.PI / 3) * 42}px`, '--spark-y': `${Math.sin(i * Math.PI / 3) * 34}px` } as CSSProperties}/>)}</div>}
    </div>)}
    <span className="sr-only" role="status" aria-live="polite">{report}</span>
  </div>
}
