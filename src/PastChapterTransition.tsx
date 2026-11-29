import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import ryuryuImg from './assets/ryuryu-hd.png'
import sukettoImg from './assets/suketto-hd.png'
import ellieImg from './assets/ellie-hd.png'
import { perfDpr } from './perf'
import './pastJourney.css'

const DEPARTURE_YEAR = 2026
const ARRIVAL_YEAR = 2002
const REWIND_LEAD_IN_MS = 500
const REWIND_DURATION_MS = 3700
const REWIND_ARRIVAL_HOLD_MS = 900
const RING_PERIOD_MS = 2880
const RING_COUNT = 9
const SEAM_OPEN_MS = 1500
const RAYS_SPREAD_MS = 3000
const SEAM_GLOW_REACH = 130 // px from the seam's centre: the 70px glow (35px sigma) x3, its 9px spread and the 1px half line

// Rounded square of side `size`, inset by `inset`, with a 30% corner radius measured on the outer box.
function ringPath(ctx: CanvasRenderingContext2D, size: number, inset: number) {
  const half = size / 2 - inset
  ctx.beginPath()
  ctx.roundRect(-half, -half, half * 2, half * 2, Math.max(0, size * .3 - inset))
}

// The time tunnel's nine rings on one canvas. As CSS layers each ring was rasterized at its largest animated size (4x,
// past the screen's edge), about 25MB apiece, which overran Android Chrome's 256MB tile budget and made the rewind flicker.
// Same look: a 1px #dcc59e70 border with a 25px #c8a4cf15 glow outside and a 30px #ccaec217 glow inside, per ring
// scale .1 -> 4 and rotate 0 -> -80deg over 2.88s, opacity 0 -> .55 (25%) -> 0, each ring .32s ahead of the next.
function TimeTunnel() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const glow = document.createElement('canvas')
    let raf = 0, width = 0, height = 0, ratio = 1, size = 0, margin = 0
    const start = performance.now()
    const resize = () => {
      const box = canvas.getBoundingClientRect()
      width = Math.max(1, box.width); height = Math.max(1, box.height); ratio = perfDpr(3)
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
      size = Math.min(window.innerWidth * .72, window.innerHeight * .7); margin = 40
      // The two glows are blurry, so they are drawn once and scaled with each ring; the border stays a vector line.
      const span = size + margin * 2, g = glow.getContext('2d')!
      glow.width = glow.height = Math.ceil(span * ratio)
      g.setTransform(ratio, 0, 0, ratio, span / 2 * ratio, span / 2 * ratio)
      const far = span * 4 // draw the shape off-canvas so only its shadow lands here
      g.save(); g.shadowColor = '#c8a4cf15'; g.shadowBlur = 25 * ratio; g.shadowOffsetX = far * ratio
      g.translate(-far, 0); ringPath(g, size, 0); g.fill(); g.restore()
      g.save(); g.globalCompositeOperation = 'destination-out'; ringPath(g, size, 0); g.fill(); g.restore()
      g.save(); ringPath(g, size, 1); g.clip()
      g.shadowColor = '#ccaec217'; g.shadowBlur = 30 * ratio; g.shadowOffsetX = far * ratio; g.translate(-far, 0)
      g.beginPath(); g.rect(-span, -span, span * 2, span * 2); g.roundRect(-size / 2 + 1, -size / 2 + 1, size - 2, size - 2, size * .3 - 1)
      g.fill('evenodd'); g.restore()
    }
    const frame = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < RING_COUNT; i++) {
        const p = ((now - start + i * 320) % RING_PERIOD_MS) / RING_PERIOD_MS
        const alpha = p < .25 ? .55 * p / .25 : .55 * (1 - (p - .25) / .75)
        if (alpha <= 0) continue
        const scale = .1 + 3.9 * p
        ctx.setTransform(ratio * scale, 0, 0, ratio * scale, width / 2 * ratio, height * .47 * ratio)
        ctx.rotate(-80 * p * Math.PI / 180)
        ctx.globalAlpha = alpha
        ctx.drawImage(glow, -size / 2 - margin, -size / 2 - margin, size + margin * 2, size + margin * 2)
        ctx.strokeStyle = '#dcc59e70'; ctx.lineWidth = 1
        ringPath(ctx, size, .5); ctx.stroke()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    resize()
    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize); canvas.addEventListener('contextrestored', resize)
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', resize); canvas.removeEventListener('contextrestored', resize)
      glow.width = glow.height = 0
      if (!canvas.isConnected) canvas.width = canvas.height = 0
    }
  }, [])
  return <canvas ref={ref} className="past-time-tunnel" />
}

// CSS timing functions, so the canvas below follows the same curves as the door keyframes.
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0, hi = 1
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (at(mid, x1, x2) < x) lo = mid; else hi = mid }
    return at((lo + hi) / 2, y1, y2)
  }
}
const ease = cubicBezier(.25, .1, .25, 1)
const easeOut = cubicBezier(0, 0, .58, 1)

// The light between the doors: the seam's glowing line and the rays that spread from it, on one canvas.
// As CSS layers the seam (scaleX up to 100) was rasterized at 4x and the rays box was 220% of the screen, about 90MB of
// tiles while the doors opened, which overran Android Chrome's tile budget and made the opening flicker.
// Same look: the seam is a 2px #e8d1a0 line with 0 0 18px 3px #e8c4856b and 0 0 70px 9px #bba17833 glows; opening, it
// widens scaleX 1 -> 18 (30%) -> 100 and fades after 30% (ease, 1.5s). The rays are repeating-conic-gradient(from 15deg,
// transparent 0 13deg, #eed6a856 16deg, transparent 22deg 38deg) on a 220% box masked by radial-gradient(ellipse, #000,
// transparent 60%); opening, scale .3 -> 1.4 and rotate -10 -> 8deg, opacity 0 -> .9 (40%) -> 0 (ease-out, 3s).
function DoorLight({ opening }: { opening: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const paint = useRef<(elapsed: number) => void>(() => {})
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const glow = document.createElement('canvas')
    let width = 0, height = 0, ratio = 1, shown = -1
    const mask = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    mask.addColorStop(0, '#000'); mask.addColorStop(.6, 'rgba(0, 0, 0, 0)')
    // Canvas gradients interpolate unpremultiplied, so "transparent" keeps the ray colour to match CSS.
    let rays: CanvasGradient | null = null
    if ('createConicGradient' in ctx) {
      rays = ctx.createConicGradient(-75 * Math.PI / 180, 0, 0) // CSS angles start at 12 o'clock, canvas ones at 3
      const ray = (alpha: number) => `rgba(238, 214, 168, ${alpha})`
      let last = [0, 0]
      for (let from = 0; from < 360; from += 38) for (const stop of [[from + 13, 0], [from + 16, 86 / 255], [from + 22, 0]]) {
        // Like CSS, the last repeat is cut off at 360deg.
        if (stop[0] > 360) { rays.addColorStop(1, ray(last[1] + (stop[1] - last[1]) * (360 - last[0]) / (stop[0] - last[0]))); break }
        rays.addColorStop(stop[0] / 360, ray(stop[1])); last = stop
      }
    }
    const draw = (elapsed: number) => {
      shown = elapsed
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const x = width / 2 * ratio, y = height / 2 * ratio
      const spread = Math.min(1, elapsed / RAYS_SPREAD_MS)
      const raysAlpha = elapsed < 0 ? 0 : spread < .4 ? .9 * easeOut(spread / .4) : .9 * (1 - easeOut((spread - .4) / .6))
      if (rays && raysAlpha > 0) {
        const grow = easeOut(spread), scale = (.3 + 1.1 * grow) * ratio, turn = (-10 + 18 * grow) * Math.PI / 180
        // The mask ellipse is farthest-corner on the 220% box, so its radii are 1.1 * sqrt(2) times the screen.
        const rx = width * 1.1 * Math.SQRT2, ry = height * 1.1 * Math.SQRT2
        ctx.setTransform(scale * Math.cos(turn), scale * Math.sin(turn), -scale * Math.sin(turn), scale * Math.cos(turn), x, y)
        ctx.globalAlpha = raysAlpha
        ctx.fillStyle = rays
        ctx.fillRect(-.6 * rx, -.6 * ry, 1.2 * rx, 1.2 * ry)
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'destination-in'
        ctx.scale(rx, ry)
        ctx.fillStyle = mask
        ctx.fillRect(-.6, -.6, 1.2, 1.2)
      }
      const open = elapsed < 0 ? 0 : elapsed / SEAM_OPEN_MS
      if (open >= 1) return
      const widen = open < .3 ? ease(open / .3) : ease((open - .3) / .7)
      // The seam goes under the rays: with destination-over each later draw lands behind what is already there.
      ctx.globalCompositeOperation = 'destination-over'
      ctx.globalAlpha = open < .3 ? 1 : 1 - widen
      ctx.setTransform(ratio * (open < .3 ? 1 + 17 * widen : 18 + 82 * widen), 0, 0, ratio, x, 0)
      ctx.fillStyle = '#e8d1a0'
      ctx.fillRect(-1, 0, 2, height)
      ctx.drawImage(glow, -SEAM_GLOW_REACH, 0, SEAM_GLOW_REACH * 2, height)
    }
    const resize = () => {
      const box = canvas.getBoundingClientRect()
      width = Math.max(1, box.width); height = Math.max(1, box.height); ratio = perfDpr(3)
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
      // The glows are soft, so they are blurred once at a modest resolution and stretched with the seam; the line stays a vector.
      const glowRatio = Math.min(ratio, 1.5), g = glow.getContext('2d')!
      glow.width = Math.ceil(SEAM_GLOW_REACH * 2 * glowRatio); glow.height = Math.ceil(height * glowRatio)
      g.setTransform(glowRatio, 0, 0, glowRatio, SEAM_GLOW_REACH * glowRatio, 0)
      const far = SEAM_GLOW_REACH * 3 // draw the box off-canvas so only its shadow lands here
      for (const [blur, grow, color] of [[70, 9, '#bba17833'], [18, 3, '#e8c4856b']] as const) {
        g.save(); g.shadowColor = color; g.shadowBlur = blur * glowRatio; g.shadowOffsetX = far * glowRatio
        g.fillRect(-far - 1 - grow, -grow, 2 + grow * 2, height + grow * 2); g.restore()
      }
      // A box shadow is not painted under its box; the hole stays a pixel inside the line so stretching cannot open a gap.
      g.clearRect(-1 + 1 / glowRatio, 0, 2 - 2 / glowRatio, height)
      draw(shown)
    }
    paint.current = draw
    // Observed rather than measured once: this mounts before the dialog opens, while it still has no size.
    const sizes = new ResizeObserver(resize)
    sizes.observe(canvas); canvas.addEventListener('contextrestored', resize)
    return () => {
      paint.current = () => {}
      sizes.disconnect(); canvas.removeEventListener('contextrestored', resize)
      glow.width = glow.height = 0
      if (!canvas.isConnected) canvas.width = canvas.height = 0
    }
  }, [])
  // Layout effect, so the first frame lines up with the doors' CSS animations starting in the same commit.
  useLayoutEffect(() => {
    if (!opening || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0, start = -1
    const tick = (now: number) => {
      if (start < 0) start = now
      paint.current(now - start)
      if (now - start < RAYS_SPREAD_MS) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [opening])
  return <canvas ref={ref} className="past-chapter-light" />
}

export default function PastChapterTransition({ onRewindStart, onReveal, onDone }: {
  onRewindStart: (durationMs: number, delayMs: number) => void
  onReveal: () => void
  onDone: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [phase, setPhase] = useState<'ready' | 'rewinding' | 'opening'>('ready')
  const [year, setYear] = useState(DEPARTURE_YEAR)
  // Finished scenery is unmounted so its layers free GPU memory for what comes next (no visible change):
  // the time tunnel once it has faded out, the doors once the light covers the screen and the map mounts behind it.
  const [tunnelGone, setTunnelGone] = useState(false)
  const [doorsGone, setDoorsGone] = useState(false)
  const traveling = phase !== 'ready'
  const opening = phase === 'opening'
  const started = useRef(false)
  const revealed = useRef(false)
  const completed = useRef(false)
  const callbacks = useRef({ onRewindStart, onReveal, onDone })
  callbacks.current = { onRewindStart, onReveal, onDone }
  const reveal = useCallback(() => {
    if (revealed.current) return
    revealed.current = true
    // The doors' world is already transparent here (past-world-clear), so dropping it is invisible.
    setDoorsGone(true)
    callbacks.current.onReveal()
  }, [])
  const finish = useCallback(() => {
    if (completed.current) return
    reveal()
    completed.current = true
    callbacks.current.onDone()
  }, [reveal])

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    dialog.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  useEffect(() => {
    if (phase !== 'rewinding') return
    const start = performance.now()
    callbacks.current.onRewindStart(REWIND_DURATION_MS, REWIND_LEAD_IN_MS)
    let frame = 0
    const rewind = (now: number) => {
      const elapsed = now - start
      const progress = Math.max(0, Math.min(1, (elapsed - REWIND_LEAD_IN_MS) / REWIND_DURATION_MS))
      // Ease into the time tunnel, then slow down so 2002 is clearly readable.
      const eased = progress * progress * (3 - 2 * progress)
      setYear(DEPARTURE_YEAR - Math.floor(eased * (DEPARTURE_YEAR - ARRIVAL_YEAR)))
      if (elapsed >= REWIND_LEAD_IN_MS + REWIND_DURATION_MS + REWIND_ARRIVAL_HOLD_MS) {
        setPhase('opening')
        return
      }
      frame = window.requestAnimationFrame(rewind)
    }
    frame = window.requestAnimationFrame(rewind)
    return () => window.cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (!opening) return
    // Keep the warm dissolve, but omit the camera movement in reduced-motion mode.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Mount the map behind the light only once the screen is fully covered.
    if (reducedMotion) reveal()
    const revealTimer = reducedMotion ? undefined : window.setTimeout(reveal, 1600)
    const timer = window.setTimeout(finish, reducedMotion ? 550 : 3800)
    return () => { window.clearTimeout(revealTimer); window.clearTimeout(timer) }
  }, [opening, reveal, finish])

  return <dialog ref={dialogRef} tabIndex={-1} aria-labelledby="past-chapter-title"
    className={`past-chapter${traveling ? ' past-chapter--traveling' : ''}${opening ? ' past-chapter--opening' : ''}`}
    onCancel={event => event.preventDefault()}>
    {!doorsGone && <div className="past-chapter-world" aria-hidden="true">
      <div className="past-chapter-haze" />
      <div className="past-chapter-doors">
        <div className="past-chapter-door past-chapter-door--left"><i /><i /><span /></div>
        <div className="past-chapter-door past-chapter-door--right"><i /><i /><span /></div>
      </div>
      <DoorLight opening={opening} />
      <div className="past-chapter-dust">
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
          '--x': `${(i * 37 + 13) % 100}%`, '--y': `${(i * 23 + 7) % 100}%`,
          '--delay': `${-(i % 7)}s`, '--drift': `${(i % 2 ? 1 : -1) * (35 + i * 3)}px`,
        } as CSSProperties} />)}
      </div>
      <div className="past-chapter-smoke" />
    </div>}
    <div className="past-chapter-copy">
      <p className="past-chapter-eyebrow">藤龍祭アドベンチャー</p>
      <p className="past-chapter-year">2002<span>記憶の扉</span></p>
      <h1 id="past-chapter-title">時を越えて、<strong>過去編へ。</strong></h1>
      <div className="past-chapter-party" aria-label="りゅうりゅうくん、すけっと、エリーちゃんと過去へ">
        <img src={sukettoImg} alt="すけっと" />
        <img src={ryuryuImg} alt="りゅうりゅうくん" />
        <img src={ellieImg} alt="エリーちゃん" />
        <span aria-hidden="true" />
      </div>
      <p className="past-chapter-whisper">リボンを離さないで。あの日の祭りへ――。</p>
      <button type="button" disabled={traveling} onClick={() => {
        if (started.current) return
        started.current = true
        dialogRef.current?.focus({ preventScroll: true })
        setPhase('rewinding')
      }} onKeyDown={event => { if (event.repeat) event.preventDefault() }}>
        {traveling ? '記憶の向こうへ…' : <>扉を開いて、過去へ <span aria-hidden="true">→</span></>}
      </button>
    </div>
    {traveling && !tunnelGone && !doorsGone && <div className={`past-time-travel${year === ARRIVAL_YEAR ? ' past-time-travel--arrived' : ''}`} aria-hidden="true"
      onAnimationEnd={event => { if (event.target === event.currentTarget && event.animationName === 'past-time-exit') setTunnelGone(true) }}>
      <TimeTunnel />
      <div className="past-time-streaks">
        {Array.from({ length: 32 }, (_, i) => <i key={i} style={{
          '--angle': `${i * 11.25}deg`, '--delay': `${-(i % 9) * .17}s`,
        } as CSSProperties} />)}
      </div>
      <div className="past-time-dial" />
      <div className="past-time-readout">
        <p className="past-time-caption">{year === ARRIVAL_YEAR ? '眩しい光で時空が歪む。' : '時を、巻き戻す。'}</p>
        <div className="past-time-year-window">
          <span className="past-time-year-echo past-time-year-echo--before">{Math.min(DEPARTURE_YEAR, year + 1)}</span>
          <strong className="past-time-year" key={year}>{year}<small>年</small></strong>
          <span className="past-time-year-echo past-time-year-echo--after">{Math.max(ARRIVAL_YEAR, year - 1)}</span>
        </div>
        <div className="past-time-route"><span>2026</span><span className="past-time-reverse">« « «</span><span>2002</span></div>
        <div className="past-time-progress"><i style={{ transform: `scaleX(${(DEPARTURE_YEAR - year) / (DEPARTURE_YEAR - ARRIVAL_YEAR)})` }} /></div>
        <p className="past-time-destination">{year !== ARRIVAL_YEAR && '24年分の記憶を、遡って。'}</p>
      </div>
    </div>}
    <div className="past-chapter-bloom" aria-hidden="true" onAnimationEnd={event => {
      if (opening && event.target === event.currentTarget && event.animationName === 'past-light-crossing') finish()
    }} />
    <p className="sr-only" role="status">{opening || year === ARRIVAL_YEAR ? '2002年に到着。セピア色の光の先、過去の文化祭のマップへ移動します。' : traveling ? '2026年から2002年へ、時を巻き戻しています。' : '過去へつながる扉が現れました。'}</p>
  </dialog>
}
