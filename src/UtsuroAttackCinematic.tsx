import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { createUtsuroAttackClock, UTSURO_ATTACKS, type UtsuroAttackEvent } from './utsuroAttacks'
import drawUtsuroAttack, { type AttackPoint } from './utsuroAttackRenderer'
import { perfDpr } from './perf'
import './utsuroAttacks.css'

type Props = {
  attack: UtsuroAttackEvent
  sourceRef: RefObject<HTMLDivElement | null>
  targetRefs: RefObject<(HTMLButtonElement | null)[]>
  targets: number[]
  targetLabel: string
  paused: boolean
  onImpact: (attack: UtsuroAttackEvent) => void
  onDone: () => void
}

export default function UtsuroAttackCinematic(props: Props) {
  const { attack, targetLabel } = props
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const targetIndices = useRef(props.targets)
  const current = useRef(props)
  current.current = props
  const [impacted, setImpacted] = useState(false)
  useEffect(() => {
    const node = canvas.current!, element = root.current!, ctx = node.getContext('2d')
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clock = createUtsuroAttackClock(attack.move.impactMs, attack.move.durationMs)
    let raf = 0, width = 1, height = 1, dpr = 1, disposed = false, lastDraw = -1
    let origin: AttackPoint = { x: 0, y: 0 }, targets: AttackPoint[] = []
    const measure = () => {
      const box = element.getBoundingClientRect()
      width = Math.max(1, box.width); height = Math.max(1, box.height); dpr = perfDpr(1.5)
      node.width = Math.round(width * dpr); node.height = Math.round(height * dpr)
      const point = (el: HTMLElement | null | undefined, fallback: AttackPoint) => {
        const b = el?.getBoundingClientRect()
        return b && b.width ? { x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top } : fallback
      }
      origin = point(current.current.sourceRef.current, { x: width / 2, y: height * .3 })
      targets = targetIndices.current.map(index => point(current.current.targetRefs.current[index], { x: width / 2, y: height * .88 }))
      lastDraw = -1
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    // Reflow of the command panel can move the enemy without resizing the screen.
    if (props.sourceRef.current) observer.observe(props.sourceRef.current)
    measure()
    const draw = (now: number) => {
      if (disposed) return
      const active = !current.current.paused && !document.hidden
      const frame = clock.step(now, active)
      const t = frame.elapsed, move = attack.move
      if (lastDraw !== t) {
        const fade = Math.min(1, t / 180, (move.durationMs - t) / 350)
        element.style.setProperty('--attack-opacity', `${Math.max(0, fade)}`)
        element.style.setProperty('--attack-progress', `${Math.min(1, t / move.impactMs)}`)
        element.dataset.stage = t >= move.impactMs ? 'impact' : 'charge'
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawUtsuroAttack(ctx, width, height, t, attack, origin, targets, preference.matches)
        }
        lastDraw = t
      }
      if (frame.impact) { setImpacted(true); current.current.onImpact(attack) }
      if (frame.complete) { current.current.onDone(); return }
      raf = requestAnimationFrame(draw)
    }
    // Record pauses immediately; requestAnimationFrame can be suspended in a hidden tab.
    const visibility = () => { clock.step(performance.now(), false) }
    const motionChanged = () => { lastDraw = -1 }
    document.addEventListener('visibilitychange', visibility)
    preference.addEventListener('change', motionChanged)
    raf = requestAnimationFrame(draw)
    return () => {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); preference.removeEventListener('change', motionChanged)
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!node.isConnected) node.width = node.height = 0
    }
  }, [attack.id])

  return <div ref={root} className="utsuro-attack-cinematic" data-attack={attack.move.kind} data-guarded={attack.guarded}
    style={{ '--attack-color': attack.move.color, '--attack-light': attack.move.light } as CSSProperties}>
    <div className="utsuro-attack-shade" aria-hidden="true" />
    <canvas ref={canvas} className="utsuro-attack-canvas" aria-hidden="true" />
    <div className="utsuro-attack-heading" role="status" aria-live="polite" aria-atomic="true">
      <div className="utsuro-attack-eyebrow"><i />ウツロの攻撃<span>TURN {String(attack.turn).padStart(2, '0')}</span><i /></div>
      <div className="utsuro-attack-name"><span aria-hidden="true">{attack.move.glyph}</span><strong>{attack.move.name}</strong></div>
      <p>{attack.move.subtitle}</p>
      <div className="utsuro-attack-rule"><i /></div>
      <span className="utsuro-attack-target">{attack.move.all ? '全体攻撃' : '単体攻撃'}<b>／</b>{targetLabel}</span>
    </div>
    <div className="utsuro-attack-result" role="status" aria-live="polite" aria-atomic="true">
      {impacted ? <><strong>{attack.guarded ? '記憶の守り' : '影が襲いかかる！'}</strong><span>{attack.guarded ? '正解の力で、ダメージ軽減！' : '次の問いに答えて、反撃しよう。'}</span></> : <><strong>{attack.guarded ? '記憶の守り、展開' : '忘却の力が集まる…'}</strong><span>{attack.guarded ? '仲間との記憶が、盾になる。' : '正解すると、次の攻撃を軽減できる。'}</span></>}
    </div>
    <div className="utsuro-attack-signatures" aria-hidden="true">{UTSURO_ATTACKS.map(move => <span key={move.kind} data-current={move.kind === attack.move.kind}>{move.glyph}</span>)}</div>
  </div>
}
