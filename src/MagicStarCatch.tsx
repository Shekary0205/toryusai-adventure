import { memo, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createHatMotion, createMagicDrops, createStarCatchState, HAT_RIM_Y, magicDropPose, starCatchOutcome, stepHatMotion, stepStarCatch, type CatchState } from './magicShowRules'
import { perfCount } from './perf'

// Static pieces stay out of the 30ms re-render: the twinkling dust and the hat artwork never change.
const StarDust = memo(function StarDust({ count }: { count: number }) {
  return <div className="magic-star-dust" aria-hidden="true">{Array.from({ length: count }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 23 + 5) % 67}%`, '--twinkle-delay': `${i * -230}ms` } as CSSProperties} />)}</div>
})
const HatArt = memo(function HatArt({ paintId }: { paintId: string }) {
  return <svg className="magic-hat-art" viewBox="0 0 240 140" aria-hidden="true">
    <defs><linearGradient id={`${paintId}-cloth`}><stop stopColor="#191124"/><stop offset=".4" stopColor="#755875"/><stop offset=".72" stopColor="#392740"/><stop offset="1" stopColor="#170e25"/></linearGradient><linearGradient id={`${paintId}-gold`}><stop stopColor="#a46b37"/><stop offset=".45" stopColor="#ffe3a3"/><stop offset="1" stopColor="#c18c4c"/></linearGradient><radialGradient id={`${paintId}-inside`}><stop stopColor="#714476"/><stop offset="1" stopColor="#140c21"/></radialGradient></defs>
    <path d="M34 22 43 120Q120 151 197 120L206 22Z" fill={`url(#${paintId}-cloth)`} stroke="#d1afd2" strokeWidth="2"/>
    <path d="M38 55Q120 85 202 55L199 80Q120 108 41 80Z" fill={`url(#${paintId}-gold)`}/>
    <path d="M64 33 68 113" stroke="#ffffff" strokeOpacity=".12" strokeWidth="11"/>
    <ellipse cx="120" cy="22" rx="115" ry="22" fill={`url(#${paintId}-gold)`}/>
    <ellipse cx="120" cy="20" rx="100" ry="16" fill={`url(#${paintId}-inside)`} stroke="#efd3ed" strokeWidth="2"/>
    <path d="m120 57 4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z" fill="#fff0bc" stroke="#9f6738"/>
    <path d="M26 18Q120 1 214 18" fill="none" stroke="#fff2cc" strokeWidth="2" opacity=".8"/>
  </svg>
})

// Memoized: the show re-renders on its own clock, but the field only follows its props.
function MagicStarCatch({ paused, onProgress, onComplete, onSound }: {
  paused: boolean; onProgress: (state: CatchState) => void; onComplete: (state: CatchState) => void
  onSound: (sound: 'hit' | 'wrong' | 'special') => void
}) {
  const fieldRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 500, height: 400 })
  const [dustCount] = useState(() => perfCount(22))
  const [drops] = useState(() => createMagicDrops())
  const [frame, setFrame] = useState(() => ({ catch: createStarCatchState(), hat: createHatMotion() }))
  const stateRef = useRef(frame)
  const targetRef = useRef(.5)
  const keys = useRef(new Set<string>())
  const finished = useRef(false)
  const callbacks = useRef({ onProgress, onComplete, onSound })
  callbacks.current = { onProgress, onComplete, onSound }
  const paintId = useId().replace(/:/g, '')
  const hatWidth = Math.min(size.width * .44, size.height * .48, 246)
  const geometry = { aspect: size.width / size.height, halfWidth: hatWidth / size.width * .405 }
  const edge = hatWidth / size.width * .5 + .008
  const geometryRef = useRef({ ...geometry, edge })
  geometryRef.current = { ...geometry, edge }
  const setTarget = (x: number) => { if (!paused) targetRef.current = Math.max(edge, Math.min(1 - edge, x)) }

  // Pieces are placed in px (transform) instead of %, so read the field before the first paint.
  useLayoutEffect(() => {
    const field = fieldRef.current
    if (field?.clientWidth && field.clientHeight) setSize({ width: field.clientWidth, height: field.clientHeight })
  }, [])
  useEffect(() => {
    const field = fieldRef.current
    if (!field) return
    const observer = new ResizeObserver(([entry]) => { if (entry.contentRect.width && entry.contentRect.height) setSize({ width: entry.contentRect.width, height: entry.contentRect.height }) })
    observer.observe(field)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    keys.current.clear()
    if (paused) return
    const directionKeys = ['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D']
    const down = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.target instanceof HTMLInputElement) return
      if (directionKeys.includes(event.key)) {
        event.preventDefault()
        if (!event.repeat) targetRef.current += ['ArrowLeft', 'a', 'A'].includes(event.key) ? -.09 : .09
        keys.current.add(event.key)
      }
    }
    const up = (event: KeyboardEvent) => { keys.current.delete(event.key) }
    const blur = () => keys.current.clear()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); keys.current.clear() }
  }, [paused])
  useEffect(() => {
    if (paused) return
    let raf = 0, previous = performance.now(), lastPaint = previous, lastReport = previous
    const tick = (now: number) => {
      const delta = Math.min(80, now - previous)
      previous = now
      const { edge, ...bounds } = geometryRef.current
      const right = ['ArrowRight', 'd', 'D'].some(key => keys.current.has(key))
      const left = ['ArrowLeft', 'a', 'A'].some(key => keys.current.has(key))
      targetRef.current = Math.max(edge, Math.min(1 - edge, targetRef.current + (Number(right) - Number(left)) * delta / 1000 * .85))
      const before = stateRef.current
      const hat = stepHatMotion(before.hat, targetRef.current, delta, edge)
      const caught = stepStarCatch(before.catch, delta, { from: before.hat, to: hat }, drops, bounds)
      const hits = caught.impacts.filter(impact => impact.at > before.catch.elapsed)
      if (hits.length) {
        hat.squishVelocity -= 1.65
        hat.spin += (hits[0].x - hat.x) * 160
        callbacks.current.onSound(hits.some(hit => hit.kind === 'smoke') ? 'wrong' : caught.combo > 0 && caught.combo % 5 === 0 ? 'special' : 'hit')
      }
      stateRef.current = { catch: caught, hat }
      if (now - lastPaint >= 30) { setFrame(stateRef.current); lastPaint = now }
      // The show only shows the count, score and whole seconds: report catches at once and the clock 4 times a second.
      if (hits.length || now - lastReport >= 250) { callbacks.current.onProgress(caught); lastReport = now }
      if (starCatchOutcome(caught) !== 'playing') {
        if (!finished.current) { finished.current = true; callbacks.current.onComplete(caught) }
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, drops])

  const elapsed = frame.catch.elapsed
  const wave = elapsed < 6800 ? 0 : elapsed < 13000 ? 1 : 2
  const latest = frame.catch.impacts[frame.catch.impacts.length - 1]
  const pointHat = (clientX: number) => {
    const bounds = fieldRef.current?.getBoundingClientRect()
    if (bounds) setTarget((clientX - bounds.left) / bounds.width)
  }
  return <div className="magic-star-field" ref={fieldRef} data-wave={wave} aria-label="星を受け止めるステージ"
    onPointerDown={event => { if (event.target instanceof HTMLInputElement || paused) return; event.currentTarget.setPointerCapture(event.pointerId); pointHat(event.clientX) }}
    onPointerMove={event => { if (event.buttons && !(event.target instanceof HTMLInputElement)) pointHat(event.clientX) }}>
    <div className="magic-star-nebula" aria-hidden="true" /><div className="magic-star-orbit" aria-hidden="true" />
    <StarDust count={dustCount} />
    {drops.filter(drop => elapsed >= drop.at && !frame.catch.settled.includes(drop.id)).map(drop => {
      const pose = magicDropPose(drop, elapsed), tail = magicDropPose(drop, Math.max(drop.at, elapsed - 130))
      const angle = Math.atan2((pose.y - tail.y) * size.height, (pose.x - tail.x) * size.width) * 180 / Math.PI
      return <div key={drop.id} className={`magic-falling-star magic-falling-${drop.kind}`} data-style={drop.style} style={{ transform: `translate3d(${pose.x * size.width}px, ${pose.y * size.height}px, 0)`, '--star-size': `${(drop.kind === 'smoke' ? 47 : 32) * drop.size}px`, '--trail-angle': `${angle}deg`, '--star-spin': `${pose.rotation}deg` } as CSSProperties} aria-hidden="true">
        <i className="magic-star-trail" />{drop.kind === 'star' ? <span className="magic-star-spin"><svg viewBox="0 0 50 50"><path d="M25 2 31 17 48 19 35 30 39 47 25 38 11 47 15 30 2 19 19 17Z" /><path d="M25 8 25 28 7 20 21 20Z" /></svg></span> : <span>☁</span>}
      </div>
    })}
    <div className="magic-hat-shadow" style={{ transform: `translate3d(${frame.hat.x * size.width}px, 0, 0)`, width: hatWidth * .95 }} />
    <div className="magic-physics-hat" style={{ transform: `translate3d(${frame.hat.x * size.width}px, 0, 0) rotate(${frame.hat.angle}deg) scaleY(${1 + frame.hat.compression})`, top: `${HAT_RIM_Y * 100}%`, width: hatWidth, '--ribbon-lean': `${-frame.hat.velocity * 38}deg` } as CSSProperties} aria-label="操作中の大きなシルクハット">
      <HatArt paintId={paintId} />
      <span className="magic-hat-ribbon" aria-hidden="true" /><span className="magic-hat-rim-glow" key={latest?.id} data-hit={!!latest && elapsed - latest.at < 700} aria-hidden="true" />
    </div>
    {frame.catch.impacts.map(impact => <div key={impact.id} className="magic-catch-burst" data-kind={impact.kind} style={{ left: `${impact.x * 100}%`, top: `${impact.y * 100}%` }} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--particle-angle': `${i * 45}deg`, '--particle-distance': `${40 + i % 3 * 18}px` } as CSSProperties}>✦</i>)}
      <b>{impact.kind === 'smoke' ? 'miss' : impact.combo > 1 ? `${impact.combo} COMBO!` : 'CATCH!'}</b>
    </div>)}
    <label className="magic-hat-slider"><span className="sr-only">帽子の位置</span><input aria-label="帽子の位置" type="range" min={Math.ceil(edge * 100)} max={Math.floor((1 - edge) * 100)} step="1" value={Math.round(frame.hat.x * 100)} onChange={event => setTarget(Number(event.target.value) / 100)} disabled={paused} /></label>
  </div>
}

export default memo(MagicStarCatch)
