import { useEffect, useRef, useState, type RefObject } from 'react'
import { createUtsuroAttackClock } from './utsuroAttacks'
import { UTSURO_SUPPORT, type UtsuroSupportEvent } from './utsuroStoryRules'
import drawUtsuroSupport from './utsuroSupportRenderer'
import oni from './assets/gakuyukai-oni-hd.png'
import dragon from './assets/gyoretsu-dragon-standing.png'
import './utsuroSupport.css'
import { perfDpr } from './perf'

type Props = {
  event: UtsuroSupportEvent
  damage: number | null
  enemyRef: RefObject<HTMLDivElement | null>
  onImpact: (event: UtsuroSupportEvent) => void
  onDone: () => void
  onSound: (stage: 'charge' | 'launch' | 'impact') => void
}

export default function UtsuroSupportCinematic(props: Props) {
  const { event, damage } = props, move = UTSURO_SUPPORT[event.kind]
  const root = useRef<HTMLDivElement>(null), portrait = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(props)
  current.current = props
  const [impacted, setImpacted] = useState(false)
  useEffect(() => {
    const element = root.current!, image = portrait.current!, surface = canvas.current!, ctx = surface.getContext('2d')
    const enemy = current.current.enemyRef.current, originalTranslate = enemy?.style.translate ?? ''
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clock = createUtsuroAttackClock(move.impactMs, move.durationMs)
    let raf = 0, disposed = false, charged = false, launched = false
    element.focus({ preventScroll: true })
    const frame = (now: number) => {
      if (disposed) return
      const tick = clock.step(now, !document.hidden), t = tick.elapsed
      const reduced = preference.matches, after = Math.max(0, t - move.impactMs)
      const enter = Math.min(1, t / 450), fade = Math.max(0, Math.min(1, t / 200, (move.durationMs - t) / 500))
      element.style.setProperty('--support-opacity', String(fade))
      element.style.setProperty('--support-enter', String(reduced ? 1 : enter))
      const fireLight = event.kind === 'dragon' ? Math.min(1, t / 900) * Math.max(0, Math.min(1, (move.durationMs - t) / 950)) : 0
      element.style.setProperty('--support-fire-light', String(fireLight * (reduced ? .45 : .88 + Math.sin(t / 85) * .12)))
      element.dataset.stage = t < 900 ? 'charge' : t < move.impactMs ? 'launch' : 'impact'
      if (enemy) enemy.style.translate = reduced || !after ? originalTranslate : `${Math.sin(after / 24) * Math.max(0, 1 - after / 650) * 8}px ${Math.cos(after / 33) * Math.max(0, 1 - after / 650) * 5}px`
      if (ctx) {
        const box = element.getBoundingClientRect(), targetBox = current.current.enemyRef.current?.getBoundingClientRect()
        const imageBox = image.getBoundingClientRect(), dpr = perfDpr(1.5)
        if (surface.width !== Math.round(box.width * dpr) || surface.height !== Math.round(box.height * dpr)) {
          surface.width = Math.round(box.width * dpr); surface.height = Math.round(box.height * dpr)
        }
        const fit = Math.min(imageBox.width / (image.naturalWidth || 1), imageBox.height / (image.naturalHeight || 1))
        const w = (image.naturalWidth || 1) * fit, h = (image.naturalHeight || 1) * fit
        // Portrait orientation changes in landscape; keep fire attached to its mouth.
        const transform = getComputedStyle(image).transform
        const mirrored = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform).a < 0
        const source = { x: imageBox.left - box.left + imageBox.width / 2 + w * (event.kind === 'dragon' ? mirrored ? .163 : -.163 : .08),
          y: imageBox.top - box.top + imageBox.height - h + h * (event.kind === 'dragon' ? .191 : .42) }
        const target = targetBox ? { x: targetBox.left + targetBox.width / 2 - box.left, y: targetBox.top + targetBox.height * .4 - box.top }
          : { x: box.width / 2, y: box.height * .3 }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawUtsuroSupport(ctx, box.width, box.height, t, event.kind, source, target, reduced)
      }
      if (!charged && t >= 200) { charged = true; current.current.onSound('charge') }
      if (!launched && t >= 900) { launched = true; current.current.onSound('launch') }
      if (tick.impact) { setImpacted(true); current.current.onImpact(event); current.current.onSound('impact') }
      if (tick.complete) { current.current.onDone(); return }
      raf = requestAnimationFrame(frame)
    }
    const visibility = () => { clock.step(performance.now(), false) }
    document.addEventListener('visibilitychange', visibility)
    raf = requestAnimationFrame(frame)
    return () => {
      disposed = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', visibility)
      if (enemy) enemy.style.translate = originalTranslate
      // Unmounted (already detached): release the backing store now rather than at GC.
      if (!surface.isConnected) surface.width = surface.height = 0
    }
  }, [event.id, event.kind, move.impactMs, move.durationMs])

  return <div ref={root} tabIndex={-1} className="utsuro-support" data-support={event.kind} data-stage="charge" aria-label={`${event.kind === 'oni' ? '学友会の鬼' : '大行列ドラゴン'}の援護攻撃`}>
    <div className="utsuro-support-vignette" aria-hidden="true" />
    <div className="utsuro-support-heading" role="status" aria-live="polite"><span>仲間の援護</span><h2>{move.name}</h2></div>
    <div className="utsuro-support-guest"><img ref={portrait} src={event.kind === 'oni' ? oni : dragon} alt={event.kind === 'oni' ? '学友会の鬼' : '大行列ドラゴン'} /></div>
    <canvas ref={canvas} aria-hidden="true" />
    <div className="utsuro-support-result" role="status" aria-live="polite" aria-atomic="true">
      <span>{event.kind === 'oni' ? '祭りを守る、墨煙の一撃。' : 'つながった想いが、炎になる。'}</span>
      <strong>{impacted && damage !== null ? `ウツロに ${damage} ダメージ！` : event.kind === 'oni' ? '学友会の鬼が追撃！' : '大行列ドラゴンが炎を放つ！'}</strong>
    </div>
  </div>
}
