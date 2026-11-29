import { memo, useEffect, useRef, useState, type RefObject } from 'react'
import { takoArmGeometry } from './takoArmGeometry'
import { perfDpr, subscribePerf } from './perf'
import './takoBarOcclusion.css'

type TargetRef = RefObject<HTMLDivElement | null>
// CSS grayscale(amount) on one color: the past battle draws the arms already muted instead of
// filtering the drifting band every frame (takoMotion.css skips [data-tako-muted]).
const mute = (hex: string, amount: number) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const gray = .2126 * r + .7152 * g + .0722 * b
  return `rgb(${[r, g, b].map(value => Math.round(value + (gray - value) * amount)).join(',')})`
}
function TakoBarOcclusion({ rootRef, barRef, paused, withdrawing, onReady, onSound }: {
  rootRef: TargetRef; barRef: TargetRef; paused: boolean; withdrawing: boolean; onReady: () => void; onSound: () => void
}) {
  const layer = useRef<HTMLDivElement>(null)
  const band = useRef<HTMLDivElement>(null)
  const callback = useRef({ onReady, onSound })
  callback.current = { onReady, onSound }
  const [wrapped, setWrapped] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const remaining = useRef(reduced ? 650 : 1800)
  const ready = useRef(false)
  const sounded = useRef(false)
  const stopped = paused || hidden

  useEffect(() => {
    const visibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])

  // 長いSVGと吸盤を毎フレーム作り直さず、バー周辺の小さな画像2枚に焼き込む。
  // 再描画はレイアウト変更時だけ。うねりは描き置き画像全体のCSS変形で動かす。
  useEffect(() => {
    const root = rootRef.current, bar = barRef.current, strip = band.current
    if (!root || !bar || !strip) return
    const canvases = Array.from(strip.querySelectorAll('canvas'))
    let frame = 0
    let previous = ''
    const measure = () => {
      frame = 0
      const bounds = root.getBoundingClientRect(), track = bar.getBoundingClientRect()
      const width = bounds.width, height = track.height + 102
      if (!width || !height) return
      const x = track.x - bounds.x, top = track.y - bounds.y - 90
      const paper = bar.closest('.battle-question-panel')?.getBoundingClientRect()
      const left = Math.max(0, (paper?.left ?? track.left) - bounds.left - 3)
      const right = Math.min(width, (paper?.right ?? track.right) - bounds.left + 3)
      // DPR上限で高密度スマホでも巨大なバッファを作らない。
      const dpr = perfDpr(1.5)
      const gray = Math.min(1, Math.max(0, parseFloat(getComputedStyle(strip).getPropertyValue('--tako-gray')) || 0))
      const color = (hex: string) => mute(hex, gray)
      const signature = [width, height, x, top, track.width, left, right, dpr, gray].join(',')
      if (signature === previous) return
      previous = signature
      strip.style.top = `${top}px`
      strip.style.height = `${height}px`
      // 問題文の前は固定の切り抜き。足が横から入る間も文字を隠さない。
      strip.style.clipPath = `polygon(0 0, ${left}px 0, ${left}px 84px, ${right}px 84px, ${right}px 0, 100% 0, 100% 100%, 0 100%)`
      layer.current?.style.setProperty('--tako-notice-top', `${Math.max(50, top - 7)}px`)
      const barBox = { x, y: 90, width: track.width, height: track.height }
      canvases.forEach((canvas, index) => {
        canvas.width = Math.ceil(width * dpr)
        canvas.height = Math.ceil(height * dpr)
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.scale(dpr, dpr)
        const side = index === 0 ? -1 : 1
        const arm = takoArmGeometry({ x: index === 0 ? -65 : width + 65, y: 8 }, barBox, side, 1, 0)
        const skin = ctx.createLinearGradient(0, 0, 0, height)
        skin.addColorStop(0, color('#c29889')); skin.addColorStop(.55, color('#a77971')); skin.addColorStop(1, color('#785754'))
        ctx.fillStyle = skin
        ctx.strokeStyle = color('#382b2c'); ctx.lineWidth = 3.5; ctx.lineJoin = 'round'
        const outline = new Path2D(arm.outline)
        ctx.fill(outline); ctx.stroke(outline)
        ctx.fillStyle = color('#cca397'); ctx.fill(new Path2D(arm.underside))
        ctx.strokeStyle = color('#e0b6a6'); ctx.lineWidth = 2
        ctx.stroke(new Path2D(arm.highlight))
        arm.cups.forEach(cup => {
          ctx.save()
          ctx.translate(cup.x, cup.y); ctx.rotate(cup.angle * Math.PI / 180); ctx.scale(cup.scale, cup.scale)
          ctx.beginPath(); ctx.ellipse(0, 0, 8.4, 5.8, 0, 0, Math.PI * 2)
          ctx.fillStyle = color('#dfc1b1'); ctx.fill(); ctx.strokeStyle = color('#795957'); ctx.lineWidth = 1.8; ctx.stroke()
          ctx.beginPath(); ctx.ellipse(0, .6, 4.5, 2.8, 0, 0, Math.PI * 2)
          ctx.fillStyle = color('#a88178'); ctx.fill()
          ctx.restore()
        })
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    const observer = new ResizeObserver(schedule)
    const panel = bar.closest('.battle-question-panel'), commands = bar.closest('.battle-commands')
    ;[root, bar, panel, commands].forEach(target => { if (target) observer.observe(target) })
    window.addEventListener('resize', schedule)
    const unsubscribePerf = subscribePerf(schedule)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('resize', schedule); unsubscribePerf()
      // アンマウント後（DOMから外れた後）だけ、GCを待たずに描画バッファを手放す。
      if (!strip.isConnected) canvases.forEach(canvas => { canvas.width = canvas.height = 0 })
    }
  }, [rootRef, barRef])

  // CSSアニメーションの終了イベントに依存しないため、省モーションでも進行する。
  useEffect(() => {
    if (stopped || withdrawing || ready.current) return
    if (!sounded.current) { sounded.current = true; callback.current.onSound() }
    const start = performance.now()
    const timer = setTimeout(() => {
      ready.current = true
      setWrapped(true)
      callback.current.onReady()
    }, remaining.current)
    return () => { clearTimeout(timer); remaining.current = Math.max(0, remaining.current - (performance.now() - start)) }
  }, [stopped, withdrawing])

  return <div className="tako-arm-layer" ref={layer} data-state={withdrawing ? 'retracting' : wrapped ? 'wrapped' : 'extending'} data-paused={stopped}>
    <div ref={band} className="tako-arm-band" data-tako-color data-tako-muted="true" aria-hidden="true">
      <div className="tako-arm-drift"><canvas /></div>
      <div className="tako-arm-drift"><canvas /></div>
    </div>
    {!wrapped && <div className="tako-bind-announcement" role="status"><span>巨大学友会のタコ</span><strong>からみつく八本足！</strong><small>タイミングバーを覆い隠す！</small></div>}
  </div>
}

export default memo(TakoBarOcclusion)
