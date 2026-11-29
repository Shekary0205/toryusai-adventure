import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { MEMORY_CRISIS_IMPACT_MS, MEMORY_RESCUE_ENTRY_MS, MEMORY_DURATION_MS, MEMORY_IMPACT_MS, memoryResultText, type CommitteeMemoryEvent, type CommitteeMemoryResult } from './committeeMemoryRules'
import characters from './committeeMemoryCharacters'
import { createCommitteeMemoryClock } from './committeeMemoryClock'
import drawCommitteeMemory, { type MemoryPoint } from './committeeMemoryRenderer'
import './committeeMemory.css'
import { perfDpr } from './perf'

type Stage = 'charge' | 'devastation' | 'arrival' | 'support'
type Props = {
  event: CommitteeMemoryEvent
  result: CommitteeMemoryResult | null
  enemyRef: RefObject<HTMLDivElement | null>
  partyRefs: RefObject<(HTMLButtonElement | null)[]>
  targets: number[]
  paused: boolean
  onCrisis: (event: CommitteeMemoryEvent) => void
  onImpact: (event: CommitteeMemoryEvent) => void
  onDone: () => void
}
const clamp = (value: number) => Math.max(0, Math.min(1, value))

export default function CommitteeMemoryCinematic(props: Props) {
  const { event, result } = props, { member } = event
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(props), targetIndices = useRef(props.targets)
  current.current = props
  const [stage, setStage] = useState<Stage>(event.rescue ? 'charge' : 'arrival')
  const entering = stage === 'arrival' || stage === 'support'
  useEffect(() => {
    const element = root.current!, node = canvas.current!, ctx = node.getContext('2d')
    const screen = element.parentElement!
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const lead = event.rescue ? MEMORY_RESCUE_ENTRY_MS : 0, duration = lead + MEMORY_DURATION_MS
    const clock = createCommitteeMemoryClock(event.rescue)
    let raf = 0, disposed = false, width = 1, height = 1, dpr = 1, lastDraw = -1
    let source: MemoryPoint = { x: 0, y: 0 }, enemy: MemoryPoint = { x: 0, y: 0 }, allies: MemoryPoint[] = []
    let previousStage: Stage = event.rescue ? 'charge' : 'arrival'
    // Per-frame variables are written only when their text changes; only this effect writes them.
    const written = new Map<string, string>()
    const write = (target: HTMLElement, name: string, value: string) => { if (written.get(name) !== value) { written.set(name, value); target.style.setProperty(name, value) } }
    const measure = () => {
      const box = element.getBoundingClientRect(), target = current.current.enemyRef.current
      const b = target?.getBoundingClientRect(), arena = target?.closest('.battle-stage')?.getBoundingClientRect()
      width = Math.max(1, box.width); height = Math.max(1, box.height); dpr = perfDpr(1.5)
      node.width = Math.round(width * dpr); node.height = Math.round(height * dpr)
      const field = arena ? { x: arena.left - box.left, y: arena.top - box.top, w: arena.width, h: arena.height } : { x: 0, y: 60, w: width, h: height * .6 }
      enemy = b ? { x: b.left + b.width * .58 - box.left, y: b.top + b.height * .42 - box.top } : { x: width / 2, y: height * .35 }
      const feet = Math.min(field.y + field.h - 85, (b ? b.bottom - box.top : enemy.y + field.h * .25) + 12)
      const actorHeight = Math.max(45, Math.min(330, field.h * .72, feet - field.y - 60))
      const actorX = field.x + field.w * .34
      source = { x: actorX, y: feet - actorHeight * .47, groundY: feet }
      const vars: Record<string, number> = {
        '--memory-actor-x': actorX, '--memory-actor-y': feet - actorHeight, '--memory-actor-height': actorHeight,
        '--memory-field-x': field.x, '--memory-field-y': field.y, '--memory-field-width': field.w,
        '--memory-caption-y': field.y + field.h - 65, '--memory-enemy-x': enemy.x, '--memory-enemy-y': enemy.y,
      }
      for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, `${value}px`)
      allies = targetIndices.current.map(index => {
        const a = current.current.partyRefs.current[index]?.getBoundingClientRect()
        return a ? { x: a.left + a.width / 2 - box.left, y: a.top + a.height * .5 - box.top } : { x: width / 2, y: height * .88 }
      })
      lastDraw = -1
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    if (props.enemyRef.current) observer.observe(props.enemyRef.current)
    props.partyRefs.current.forEach(card => { if (card) observer.observe(card) })
    measure()
    const draw = (now: number) => {
      if (disposed) return
      const frame = clock.step(now, !current.current.paused && !document.hidden), t = frame.elapsed
      if (t !== lastDraw) {
        const nextStage: Stage = event.rescue && t < MEMORY_CRISIS_IMPACT_MS ? 'charge'
          : t < lead ? 'devastation' : t < lead + MEMORY_IMPACT_MS ? 'arrival' : 'support'
        if (nextStage !== previousStage) { previousStage = nextStage; setStage(nextStage) }
        const local = t - lead, entry = clamp(local / 530), ease = 1 - (1 - entry) ** 4, exit = clamp((local - 2450) / 450)
        const strikeAge = t - MEMORY_CRISIS_IMPACT_MS
        const shake = event.rescue && strikeAge >= 0 && strikeAge < 550 ? 12 * (1 - strikeAge / 550) : 0
        write(element, '--memory-opacity', `${clamp(Math.min(t / 120, (duration - t) / 300))}`)
        write(element, '--memory-enter', `${local < 0 ? 0 : clamp(local / 160) * (1 - exit)}`)
        write(element, '--memory-dash', `${preference.matches ? 0 : (1 - ease) * -width * .8 + exit * width * .25}px`)
        write(element, '--memory-lift', `${preference.matches ? 0 : -Math.sin(entry * Math.PI) * 45}px`)
        write(element, '--memory-lean', `${preference.matches ? 0 : (1 - ease) * 16 - exit * 12}deg`)
        write(element, '--memory-trail', `${preference.matches ? 0 : (1 - entry) * .55}`)
        write(element, '--memory-crisis', `${event.rescue && t < lead ? clamp(t / 1200) : 0}`)
        write(screen, '--memory-shake-x', `${preference.matches ? 0 : Math.sin(t * .095) * shake}px`)
        write(screen, '--memory-shake-y', `${preference.matches ? 0 : Math.cos(t * .081) * shake * .5}px`)
        if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawCommitteeMemory(ctx, width, height, t, event, source, enemy, allies, preference.matches) }
        lastDraw = t
      }
      if (frame.crisis) current.current.onCrisis(event)
      if (frame.impact) current.current.onImpact(event)
      if (frame.complete) { current.current.onDone(); return }
      raf = requestAnimationFrame(draw)
    }
    const visibility = () => { clock.step(performance.now(), false) }
    const changed = () => { lastDraw = -1 }
    document.addEventListener('visibilitychange', visibility)
    preference.addEventListener('change', changed)
    raf = requestAnimationFrame(draw)
    return () => {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect()
      document.removeEventListener('visibilitychange', visibility); preference.removeEventListener('change', changed)
      screen.style.removeProperty('--memory-shake-x'); screen.style.removeProperty('--memory-shake-y')
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!node.isConnected) node.width = node.height = 0
    }
  }, [event.id])

  return <div ref={root} className="committee-memory" data-department={member.id} data-stage={stage} data-rescue={event.rescue}
    style={{ '--memory-color': member.color } as CSSProperties}>
    <div className="memory-crisis-vignette" aria-hidden="true" />
    <canvas ref={canvas} aria-hidden="true" />
    {entering && <div className="memory-field-actor">
      <div className="memory-arrival-rift" aria-hidden="true" />
      {[2, 1].map(i => <img key={i} className={`memory-actor-trail memory-actor-trail--${i}`} src={characters[member.id]} alt="" aria-hidden="true" />)}
      <img className="memory-leader" src={characters[member.id]} alt={`${member.department}の部門長`} draggable={false} />
      <span className="memory-leader-tag">{member.department} 部門長</span>
      <div className="memory-landing-ring" aria-hidden="true" />
    </div>}
    <div className="memory-field-caption" role="status" aria-live="polite" aria-atomic="true">
      {stage === 'charge' ? <><span className="memory-crisis-label">ウツロが、すべてを呑み込む――</span><strong className="memory-crisis-name">終極・忘却崩壊</strong></>
        : stage === 'devastation' ? <><strong className="memory-critical-result">全員、HP 1</strong><span>まだ……終われない。</span></>
        : <><span>{event.rescue ? '「間に合った！ みんな、立ち上がって！」' : `「${member.quote}」`}</span>
          <strong>{result ? event.rescue ? '全員、完全回復！' : memoryResultText(result) : event.rescue ? '記憶の光が、仲間を包む！' : member.name}</strong></>}
    </div>
  </div>
}
