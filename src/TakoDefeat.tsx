import { useEffect, useRef, useState, type RefObject } from 'react'
import takoImage from './assets/gakuyukai-tako.png'
import { clamp01, easeOut, takoDefeatPose } from './takoDefeatMotion'
import { perfDpr } from './perf'
import './takoDefeat.css'

type Face = { x: number; y: number; rx: number; ry: number }
// 元絵の輪郭に沿うマスク。残る目と口にも元絵の筆致・色をそのまま使う。
const rightEye: Face = { x: 778 / 1254, y: 393 / 1254, rx: 72.5 / 1254, ry: 77.5 / 1254 }
const mouth: Face = { x: 624 / 1254, y: 522 / 1254, rx: 93 / 1254, ry: 85 / 1254 }
const faces = [rightEye, mouth]
const random = (i: number) => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const surface = (size: number) => { const c = document.createElement('canvas'); c.width = c.height = size; return c }
// CSS grayscale(amount), applied once to the art and colors instead of filtering the canvas every frame.
const muteRgb = (rgb: number[], amount: number) => { const gray = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]; return rgb.map(value => Math.round(value + (gray - value) * amount)) }
const muteSurface = (canvas: HTMLCanvasElement, amount: number, x = 0, y = 0, width = canvas.width, height = canvas.height) => {
  const c = canvas.getContext('2d')
  if (!c || amount <= 0) return
  const image = c.getImageData(x, y, width, height), data = image.data
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const gray = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]
    data[i] += (gray - data[i]) * amount; data[i + 1] += (gray - data[i + 1]) * amount; data[i + 2] += (gray - data[i + 2]) * amount
  }
  c.putImageData(image, x, y)
}

export default function TakoDefeat({ sourceRef, onDone, onSound }: {
  sourceRef: RefObject<HTMLDivElement | null>; onDone: () => void; onSound: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onDone, onSound })
  callbacks.current = { onDone, onSound }
  const [cue, setCue] = useState('burst')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const target = canvas.current, root = layer.current, source = sourceRef.current
    if (!target || !root || !source) return
    const ctx = target.getContext('2d')
    if (!ctx) { const timer = setTimeout(() => callbacks.current.onDone(), 1400); return () => clearTimeout(timer) }
    const art = new Image()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, disposed = false, elapsed = 0, previous = 0, lastCue = '', secondSound = false
    let bounds = { x: 0, y: 0, size: 0, width: 0, height: 0 }
    // 描画用に作った面。終了時にまとめて手放す。
    const surfaces: HTMLCanvasElement[] = []
    const measure = () => {
      const stage = root.getBoundingClientRect(), actor = source.getBoundingClientRect()
      const dpr = perfDpr(1.5)
      target.width = Math.ceil(stage.width * dpr); target.height = Math.ceil(stage.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      bounds = { x: actor.x - stage.x, y: actor.y - stage.y, size: actor.width, width: stage.width, height: stage.height }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root); observer.observe(source)
    // How much color the past battle keeps (takoMotion.css sets --tako-gray there).
    const gray = Math.min(1, Math.max(0, parseFloat(getComputedStyle(target).getPropertyValue('--tako-gray')) || 0))
    const begin = () => {
      if (disposed) return
      const size = 768
      const original = surface(size), body = surface(size)
      original.getContext('2d')!.drawImage(art, 0, 0, size, size)
      const bodyCtx = body.getContext('2d')!
      bodyCtx.drawImage(original, 0, 0)
      bodyCtx.globalCompositeOperation = 'destination-out'
      faces.forEach(f => { bodyCtx.beginPath(); bodyCtx.ellipse(f.x * size, f.y * size, f.rx * size, f.ry * size, 0, 0, Math.PI * 2); bodyCtx.fill() })
      const faceTextures = faces.map(f => {
        const texture = surface(size), c = texture.getContext('2d')!
        c.beginPath(); c.ellipse(f.x * size, f.y * size, f.rx * size, f.ry * size, 0, 0, Math.PI * 2); c.clip(); c.drawImage(original, 0, 0)
        return texture
      })
      // 元絵の写しは胴体と顔の切り抜きを作り終えたら使わない。
      original.width = original.height = 0
      surfaces.push(body, ...faceTextures)
      // 胴体の色を拾う霧粒。毎フレーム画像を加工せず、柔らかな粒の絵を再利用する。
      const pixels = bodyCtx.getImageData(0, 0, size, size).data
      const puffs = new Map<string, HTMLCanvasElement>()
      const puffFor = (r: number, g: number, b: number) => {
        const key = `${r},${g},${b}`
        if (puffs.has(key)) return puffs.get(key)!
        const puff = surface(64), c = puff.getContext('2d')!, gradient = c.createRadialGradient(32, 32, 1, 32, 32, 31)
        const tone = muteRgb([r, g, b], gray).join(',')
        gradient.addColorStop(0, `rgba(${tone},.72)`); gradient.addColorStop(.42, `rgba(${tone},.4)`); gradient.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = gradient; c.fillRect(0, 0, 64, 64); puffs.set(key, puff); surfaces.push(puff); return puff
      }
      const particles: { x: number; y: number; dx: number; dy: number; radius: number; delay: number; life: number; puff: HTMLCanvasElement; seed: number }[] = []
      for (let y = 35; y < size - 25; y += 22) for (let x = 30; x < size - 25; x += 22) {
        const index = (y * size + x) * 4
        if (pixels[index + 3] < 100) continue
        const seed = particles.length + 1, nx = x / size, ny = y / size
        const angle = Math.atan2(ny - .38, nx - .5) + (random(seed) - .5) * .85
        const speed = .1 + random(seed + 3) * .34
        const color = [0, 1, 2].map(n => Math.round(pixels[index + n] / 32) * 32)
        particles.push({ x: nx, y: ny, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed - .06,
          radius: .018 + random(seed + 7) * .038, delay: random(seed + 9) * 160,
          life: 920 + random(seed + 11) * 560, puff: puffFor(...color as [number, number, number]), seed })
      }
      const cream = puffFor(224, 207, 189), ink = puffFor(141, 117, 119)
      // Particle colors were read above; now mute the drawn art itself (faces only within their ellipses).
      muteSurface(body, gray)
      faces.forEach((f, i) => {
        const x = Math.max(0, Math.floor((f.x - f.rx) * size)), y = Math.max(0, Math.floor((f.y - f.ry) * size))
        muteSurface(faceTextures[i], gray, x, y, Math.min(size - x, Math.ceil(f.rx * 2 * size) + 2), Math.min(size - y, Math.ceil(f.ry * 2 * size) + 2))
      })
      const ring = `rgb(${muteRgb([245, 226, 208], gray).join(',')})`
      setReady(true)
      callbacks.current.onSound()
      previous = performance.now()
      const draw = (now: number) => {
        if (disposed) return
        // 非表示タブから復帰した時にも、瞬きの場面を飛ばさない。
        elapsed += Math.min(50, now - previous); previous = now
        const pose = takoDefeatPose(elapsed), s = bounds.size
        const eyeState = pose.rightEye < .2 ? 'closed' : 'open'
        if (root.dataset.eye !== eyeState) root.dataset.eye = eyeState
        ctx.clearRect(0, 0, bounds.width, bounds.height)
        if (lastCue !== pose.cue) { lastCue = pose.cue; setCue(pose.cue) }
        const cx = bounds.x + .5 * s, cy = bounds.y + .38 * s
        if (!reduced.matches && elapsed > 350 && elapsed < 1550) {
          const t = clamp01((elapsed - 350) / 1100)
          ctx.save(); ctx.globalAlpha = (1 - t) ** 2 * .42; ctx.strokeStyle = ring; ctx.lineWidth = (1 - t) * 5 + 1
          ctx.beginPath(); ctx.ellipse(cx, cy, s * (.12 + easeOut(t) * .52), s * (.045 + easeOut(t) * .21), -.08, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
        }
        // 軽くためてから膨張。胴体は先に完全に消え、顔を巻き込まない。
        if (pose.body > 0) {
          const charge = Math.sin(clamp01(elapsed / 360) * Math.PI) * .025
          const scale = reduced.matches ? 1 : 1 - charge + pose.burst * .16
          ctx.save(); ctx.globalAlpha = pose.body; ctx.translate(cx, cy); ctx.scale(scale, scale)
          ctx.drawImage(body, -.5 * s, -.38 * s, s, s); ctx.restore()
        }
        if (!reduced.matches) particles.forEach(p => {
          const t = (elapsed - 340 - p.delay) / p.life
          if (t <= 0 || t >= 1) return
          const travel = easeOut(t), radius = s * p.radius * (.5 + t * 1.65)
          const x = bounds.x + (p.x + p.dx * travel + Math.sin(t * 7 + p.seed) * .015 * t) * s
          const y = bounds.y + (p.y + p.dy * travel - t * t * .07) * s
          ctx.globalAlpha = Math.min(1, t * 12) * (1 - t) ** 1.4
          ctx.drawImage(p.puff, x - radius, y - radius * .65, radius * 2, radius * 1.3)
        })
        ctx.globalAlpha = 1
        // 右の丸い目と口だけを残す。左のウインクは胴体と一緒に霧になる。
        const settle = easeOut((elapsed - 900) / 800)
        const fit = Math.max(.3, Math.min(1, (bounds.height - 86) / (s * .235)))
        const faceScale = 1 + (fit - 1) * settle
        const originalCy = bounds.y + .367 * s
        const lift = ((bounds.height - 64) / 2 - originalCy) * settle
        const floating = reduced.matches ? 0 : Math.sin(elapsed / 460) * 2 * settle
        faces.forEach((f, i) => {
          const dissolve = pose.faceDissolve[i], blink = i === 0 ? pose.rightEye : 1
          const x = bounds.x + .5 * s + (f.x - .5) * s * faceScale
          const y = originalCy + (f.y - .367) * s * faceScale + lift + floating
          const alpha = 1 - easeOut(dissolve)
          if (alpha > 0) {
            ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y)
            ctx.scale(faceScale, faceScale * blink)
            ctx.drawImage(faceTextures[i], (f.x - f.rx) * size, (f.y - f.ry) * size, f.rx * 2 * size, f.ry * 2 * size, -f.rx * s, -f.ry * s, f.rx * 2 * s, f.ry * 2 * s)
            ctx.restore()
          }
          if (!reduced.matches && dissolve > 0 && dissolve < 1) for (let k = 0; k < 24; k++) {
            const angle = k * 2.39996, distance = s * (.012 + random(k + i * 37) * .11) * easeOut(dissolve)
            const r = s * (.012 + dissolve * .021) * (.7 + random(k + 60) * .6)
            ctx.globalAlpha = Math.sin(dissolve * Math.PI) * .52
            ctx.drawImage(k % 3 ? cream : ink, x + Math.cos(angle) * distance - r, y + Math.sin(angle) * distance - dissolve * s * .06 - r, r * 2, r * 2)
          }
        })
        ctx.globalAlpha = 1
        if (!secondSound && elapsed > 3760) { secondSound = true; callbacks.current.onSound() }
        if (pose.done) callbacks.current.onDone()
        else frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }
    art.onload = begin
    art.onerror = () => { if (!disposed) callbacks.current.onDone() }
    art.src = takoImage
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect()
      surfaces.forEach(canvas => { canvas.width = canvas.height = 0 })
      // アンマウント後（DOMから外れた後）だけ、GCを待たずに描画バッファを手放す。
      if (!target.isConnected) target.width = target.height = 0
    }
  }, [sourceRef])

  return <div className="tako-defeat" ref={layer} data-cue={cue} data-ready={ready} data-face-parts="right-eye mouth">
    <canvas data-tako-color data-tako-muted="true" ref={canvas} aria-hidden="true" />
    <div className="tako-defeat-copy" role="status" aria-live="polite">
      <strong>{cue === 'burst' ? '学友会のタコを たおした！' : cue === 'face' ? '……あれ？' : cue === 'blink' ? 'ぱちり。' : 'ふわり、さようなら。'}</strong>
      <p>{cue === 'burst' ? '大きな体が、幾重もの霧になって弾ける。' : cue === 'face' || cue === 'blink' ? 'りゅうりゅうくん「右の目と口だけ、残っちゃった……！」' : '右の丸い目と口も、もう一度、小さな霧に。'}</p>
    </div>
    <button type="button" className="tako-handoff-skip" onClick={onDone}>演出をスキップ</button>
  </div>
}
