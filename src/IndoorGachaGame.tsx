import recoverAudioContext from './recoverAudioContext'
import { readBgmPreference, saveBgmPreference } from './bgmPreference'
import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { CRANK_TURNS, COURSE_END, TOTAL_STARS, REQUIRED_STARS, ROLL_BPM, ROLL_BASE_SPEED, rollZone, clamp, crankDelta, createCourse, createRollState, rollMedal, rollOutcome, stepRoll, tapRhythm, rhythmTiming, trackCenter } from './capsuleRollRules'
import { courseCamera, coursePoint, courseSection, projectCoursePoint } from './capsuleCoursePath'
import { drawCapsule, drawRoll, emitSparks, releaseRollSprites, rollView, type Spark } from './capsuleRollCanvas'
import { perfDpr, subscribePerf } from './perf'
import { CAPSULE_LAUNCH_CUES, capsuleLaunchFrame, type CapsuleLaunchGeometry } from './capsuleLaunch'
import RollPartyConversation from './RollPartyConversation'
import RibbonIllustration from './RibbonIllustration'
import overdriveMusicUrl from './assets/capsule-overdrive.m4a'
import './indoorGachaGame.css'

type Phase = 'arrival' | 'crank' | 'launch' | 'roll' | 'goal' | 'failed' | 'open'
const COURSE = createCourse()
const ZONES = ['ネオン・エントランス', 'ピンク・ワープ', 'オーバードライブ']
const INITIAL_HUD = { stars: 0, combo: 0, progress: 0, zone: 0, boosted: false, speed: ROLL_BASE_SPEED, elapsed: 0, rhythmHits: 0, section: 'ネオン・ストレート' }
const PICKED_CAPSULE = 9

// Both drawings depend only on their props, so crank updates skip the static handle.
const CrankHandle = memo(function CrankHandle() {
  return <svg viewBox="0 0 180 180" aria-hidden="true"><defs><linearGradient id="ig-crank-metal" x2="1" y2="1"><stop stopColor="#fff1c1"/><stop offset=".55" stopColor="#f56dcd"/><stop offset="1" stopColor="#780c64"/></linearGradient></defs>
    <circle cx="90" cy="90" r="69" fill="#35092f" stroke="#ff7ad1" strokeWidth="4"/>
    <circle cx="90" cy="90" r="57" fill="url(#ig-crank-metal)" stroke="#ffd9f5" strokeWidth="2"/>
    <circle cx="90" cy="90" r="43" fill="#a81984"/>
    <rect x="25" y="73" width="130" height="34" rx="16" fill="url(#ig-crank-metal)" stroke="#ffb4e4" strokeWidth="3"/>
    <path d="M38 80H141" stroke="#fff5d3" strokeWidth="4" strokeLinecap="round"/>
    <circle cx="90" cy="90" r="15" fill="#a80578" stroke="#faf0c1" strokeWidth="2"/>
    <path d="M90 80L97 90L90 100L83 90Z" fill="#f6d992"/>
  </svg>
})
const Machine = memo(function Machine({ angle, launched, machineRef, capsuleRef }: {
  angle: number; launched: boolean; machineRef: RefObject<SVGSVGElement | null>; capsuleRef: RefObject<SVGGElement | null>
}) {
  return <svg ref={machineRef} className="ig-machine-art" viewBox="0 0 440 480" aria-hidden="true">
    <defs>
      <linearGradient id="ig-machine-body" x2="1" y2="1"><stop stopColor="#ff67cc"/><stop offset=".55" stopColor="#b51681"/><stop offset="1" stopColor="#480944"/></linearGradient>
      <linearGradient id="ig-machine-glass" x2=".7" y2="1"><stop stopColor="#411746"/><stop offset="1" stopColor="#140b25"/></linearGradient>
      <linearGradient id="ig-brass" x2="1" y2="1"><stop stopColor="#ffebba"/><stop offset=".6" stopColor="#cba167"/><stop offset="1" stopColor="#9d704b"/></linearGradient>
      <linearGradient id="ig-picked-shell" x2="1" y2="1"><stop stopColor="#fff0ff"/><stop offset=".6" stopColor="#af8cbd"/><stop offset="1" stopColor="#452b68"/></linearGradient>
      <clipPath id="ig-globe"><rect x="108" y="131" width="224" height="163" rx="54"/></clipPath>
    </defs>
    <ellipse cx="220" cy="460" rx="155" ry="15" fill="#36504324"/>
    <path d="M114 113Q220 86 326 113L349 414Q351 444 325 448H115Q87 444 91 414Z" fill="url(#ig-machine-body)" stroke="#ff41be" strokeWidth="3"/>
    <path d="M115 124L99 412Q98 432 118 436H320" fill="none" stroke="#ffb7ec" strokeWidth="3" opacity=".6"/>
    <rect x="101" y="125" width="238" height="176" rx="59" fill="url(#ig-brass)"/>
    <rect x="108" y="131" width="224" height="163" rx="54" fill="url(#ig-machine-glass)" stroke="#fe42bb" strokeWidth="2"/>
    <g clipPath="url(#ig-globe)">{Array.from({ length: 13 }, (_, i) => {
      const x = 132 + (i % 4) * 56 + (Math.floor(i / 4) % 2) * 15
      const y = 177 + Math.floor(i / 4) * 43
      const picked = i === PICKED_CAPSULE
      return <g key={i} ref={picked ? capsuleRef : undefined} className={picked ? 'ig-picked-source' : undefined} transform={`translate(${x + Math.sin(angle * .04 + i) * Math.min(angle / 10, 8)} ${y - Math.abs(Math.sin(angle * .04 + i)) * Math.min(angle / 8, 16)})`}>
        <g transform={`rotate(${i * 57 + angle * .25})`}>
          <circle r="27" fill={picked ? 'url(#ig-picked-shell)' : '#fff5dc'} stroke={picked ? '#fff4ff' : '#a18b6c'} strokeWidth="1.5"/><path d="M-27 0A27 27 0 0 1 27 0Z" fill={picked ? '#ff0c9c' : ['#d993a8', '#a9b887', '#c6afd7', '#e9c07f'][i % 4]}/><path d="M-27 0H27" stroke={picked ? '#ffbbed' : '#968166'} strokeWidth="2"/><ellipse cx="-8" cy="-13" rx="8" ry="3" fill="#fff8e5" opacity=".8"/>
        </g>
      </g>
    })}<path d="M130 157Q116 182 120 208" fill="none" stroke="#fffcef" strokeWidth="9" strokeLinecap="round" opacity=".7"/></g>
    <path d="M113 312H327" stroke="#d6b67d" strokeWidth="8" strokeLinecap="round"/>
    <g opacity={launched ? .15 : 1}><rect x="161" y="332" width="118" height="33" rx="7" fill="#390f3b" stroke="#9b805c" strokeWidth="2"/>
    <text x="220" y="355" textAnchor="middle" fill="#ffc8ed" fontSize="21" fontWeight="900" letterSpacing="6">KPAL</text></g>
    {launched && <path d="M186 281V368Q186 392 196 407M254 281V368Q254 392 244 407" fill="none" stroke="#ffb4e4" strokeWidth="4" opacity=".7"/>}
    <path d="M176 401Q220 375 264 401V425H176Z" fill="#1e092e" stroke="#e4c693" strokeWidth="5"/>
    <path d="M179 424Q220 454 261 424" fill="#d998a1" stroke="#a56875" strokeWidth="2"/>
    <path d="M181 424Q220 443 259 424" fill="none" stroke="#f4c4bd" strokeWidth="3"/>
    <path d="M119 390L130 376L141 390L130 404Z M298 390L309 376L320 390L309 404Z" fill="#efd6a1"/>
    <rect x="85" y="443" width="270" height="12" rx="6" fill="url(#ig-brass)"/>
  </svg>
})

export default function IndoorGachaGame({ onComplete, onExit, soundEnabled = true, transitionFromBattle = false, onArrivalComplete }: {
  onComplete: () => void; onExit: () => void; soundEnabled?: boolean; transitionFromBattle?: boolean; onArrivalComplete?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const machineRef = useRef<SVGSVGElement>(null), capsuleRef = useRef<SVGGElement>(null)
  const crankScene = useRef<HTMLDivElement>(null)
  const launchTime = useRef(0), lastLaunchCue = useRef(0)
  const [launchCue, setLaunchCue] = useState(0)
  const arrivalTime = useRef(0)
  const arrivalDone = useRef(onArrivalComplete); arrivalDone.current = onArrivalComplete
  const rhythmButton = useRef<HTMLButtonElement>(null)
  const [rhythmFeedback, setRhythmFeedback] = useState({ text: '', until: 0 })
  const [phase, setPhase] = useState<Phase>('arrival'), [angle, setAngle] = useState(0)
  const [handleRotation, setHandleRotation] = useState(0)
  const crank = useRef(0), drag = useRef<{ id: number; angle: number } | null>(null)
  const [paused, setPaused] = useState(false), [sound, setSound] = useState(() => readBgmPreference() ?? soundEnabled)
  const enabled = useRef(sound); enabled.current = sound
  const audio = useRef<AudioContext | null>(null)
  const music = useRef<HTMLAudioElement>(null), musicStarted = useRef(false)
  const [musicError, setMusicError] = useState(false)
  const playMusic = useCallback(() => {
    const player = music.current
    // Only a crank operation may start the music; other calls resume it.
    if (!player || !musicStarted.current) return
    player.muted = !enabled.current
    player.volume = .85
    void player.play().then(() => setMusicError(false)).catch(() => setMusicError(true))
  }, [])
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!sound || paused) return
    playMusic()
    const retry = (event: Event) => {
      if ((event.target as Element).closest?.('.ig-header-actions')) return
      if (enabled.current && music.current?.paused) playMusic()
    }
    const root = dialog.current
    root?.addEventListener('pointerdown', retry)
    root?.addEventListener('touchend', retry)
    root?.addEventListener('keydown', retry)
    return () => {
      root?.removeEventListener('pointerdown', retry)
      root?.removeEventListener('touchend', retry)
      root?.removeEventListener('keydown', retry)
    }
  }, [sound, paused, playMusic])
  const world = useRef(createRollState()), particles = useRef<Spark[]>([])
  const controls = useRef({ left: false, right: false, target: null as number | null, pointer: null as number | null })
  const [hud, setHud] = useState(INITIAL_HUD)
  const completed = useRef(false)
  const [returning, setReturning] = useState<'complete' | 'exit' | null>(null)
  const returnStarted = useRef(false)
  const returnCallbacks = useRef({ onComplete, onExit })
  returnCallbacks.current = { onComplete, onExit }
  const returnToMap = (kind: 'complete' | 'exit') => {
    if (returnStarted.current) return
    if (kind === 'complete' && (completed.current || rollOutcome(world.current) !== 'clear')) return
    returnStarted.current = true
    if (kind === 'complete') completed.current = true
    clearControls()
    drag.current = null
    setReturning(kind)
  }
  useEffect(() => {
    if (!returning) return
    dialog.current?.focus({ preventScroll: true })
    const duration = reduced ? 350 : 1800
    const start = performance.now()
    const player = music.current
    const volume = player?.volume ?? 0
    let frame = 0
    const fade = (now: number) => {
      if (player) player.volume = volume * Math.max(0, 1 - (now - start) / (duration * .75))
      if (now - start < duration) frame = requestAnimationFrame(fade)
    }
    frame = requestAnimationFrame(fade)
    const timer = window.setTimeout(() => {
      player?.pause()
      if (returning === 'complete') returnCallbacks.current.onComplete()
      else returnCallbacks.current.onExit()
    }, duration)
    return () => { cancelAnimationFrame(frame); window.clearTimeout(timer) }
  }, [returning, reduced])
  const tone = useCallback((kind: 'crank' | 'star' | 'flower' | 'boost' | 'goal' | 'open') => {
    if (!enabled.current) return
    try {
      const ctx = audio.current ?? (audio.current = recoverAudioContext(new AudioContext()))
      if (ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {})
      const notes = kind === 'goal' || kind === 'open' ? [523, 659, 784, 1047] : [kind === 'crank' ? 220 : kind === 'star' ? 660 + world.current.combo % 5 * 85 : kind === 'boost' ? 880 : 160]
      notes.forEach((frequency, i) => {
        const o = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + i * .095
        o.type = kind === 'crank' || kind === 'flower' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(frequency, start)
        o.frequency.exponentialRampToValueAtTime(frequency * (kind === 'boost' ? 1.8 : .85), start + .18)
        gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(.08, start + .008); gain.gain.exponentialRampToValueAtTime(.001, start + .28)
        o.connect(gain); gain.connect(ctx.destination); o.start(start); o.stop(start + .3)
      })
    } catch { /* Audio is optional; the game remains playable without it. */ }
  }, [])
  useEffect(() => {
    const player = music.current
    if (!player) return
    player.muted = !sound
    player.volume = phase === 'goal' || phase === 'failed' || phase === 'open' ? .45 : .85
    if (paused) player.pause()
    else if (musicStarted.current) void player.play().catch(() => setMusicError(true))
  }, [phase, paused, sound])
  useEffect(() => {
    const player = music.current
    return () => { player?.pause() }
  }, [])
  const clearControls = useCallback(() => { controls.current = { left: false, right: false, target: null, pointer: null } }, [])
  useEffect(() => {
    const el = dialog.current
    if (el && !el.open) el.showModal()
    return () => { el?.close(); void audio.current?.close().catch(() => {}); audio.current = null }
  }, [])
  useEffect(() => {
    clearControls()
    const el = dialog.current?.querySelector<HTMLButtonElement>(paused ? '.ig-pause [data-primary]' : '.ig-content [data-primary]')
    if (el) el.focus({ preventScroll: true }); else dialog.current?.focus({ preventScroll: true })
  }, [phase, paused, clearControls])
  useEffect(() => {
    const stop = () => { clearControls(); if (phase === 'roll' || phase === 'launch' || phase === 'arrival') setPaused(true); drag.current = null }
    const visibility = () => { if (document.hidden) stop() }
    window.addEventListener('blur', stop); document.addEventListener('visibilitychange', visibility)
    return () => { window.removeEventListener('blur', stop); document.removeEventListener('visibilitychange', visibility) }
  }, [phase, clearControls])
  useEffect(() => {
    if (phase !== 'arrival' || paused) return
    let frame = 0, previous = 0
    const reveal = (now: number) => {
      // Frames up to 100ms count in full (was 50ms), so the reveal keeps pace with its CSS below 20fps.
      if (previous) arrivalTime.current += Math.min((now - previous) / 1000, .1)
      previous = now
      if (arrivalTime.current >= (reduced ? .6 : 2.4)) { setPhase('crank'); arrivalDone.current?.() }
      else frame = requestAnimationFrame(reveal)
    }
    frame = requestAnimationFrame(reveal)
    return () => cancelAnimationFrame(frame)
  }, [phase, paused, reduced])
  useEffect(() => {
    if (!['launch', 'roll', 'goal', 'failed', 'open'].includes(phase)) return
    const el = canvas.current, ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let width = 600, height = 650, frame = 0, previous = 0, accumulator = 0, lastHud = 0, ambient = 0, phaseTime = 0
    // The music time shown on the course; it stops with the scene under the result screens.
    let shownMusic: number | null = null
    let launchGeometry: CapsuleLaunchGeometry | null = null
    // Inputs of the last drawn frame. Repeating identical inputs repaints the same pixels, so such frames are skipped once
    // `settled` reaches 30: partially covered edge pixels blend with the previous frame and need a few repeats to converge.
    let stale = true, settled = 0, drawnLaunch = 0, drawnClock = 0, drawnBeat = 0, drawnState = world.current, drawnSparks = particles.current
    const refresh = () => { stale = true }
    const visible = () => { if (!document.hidden) stale = true }
    const resize = () => {
      const rect = el.getBoundingClientRect(); width = rect.width; height = rect.height
      const dpr = perfDpr(1.5)
      el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      stale = true
      if (phase === 'launch' && width > 0 && height > 0) {
        // Measure the original SVG positions, including after resize or pause/resume.
        const scene = crankScene.current, previousTransform = scene?.style.transform
        if (scene) scene.style.transform = 'none'
        const source = capsuleRef.current?.getScreenCTM(), machine = machineRef.current?.getScreenCTM()
        if (source && machine) {
          const outlet = new DOMPoint(220, 415).matrixTransform(machine)
          const { scale, offset } = rollView(width, height)
          launchGeometry = {
            source: { x: source.e - rect.left, y: source.f - rect.top, radius: 27 * Math.hypot(source.a, source.b) },
            outlet: { x: outlet.x - rect.left, y: outlet.y - rect.top, radius: 27 * Math.hypot(source.a, source.b) },
            target: { x: (world.current.x + offset) * scale, y: height * .38, radius: 23 * scale },
            width, height, zoom: clamp(Math.min(width * .85 / (224 * machine.a), height * .68 / (163 * machine.d)), 1, 4),
            rotation: (PICKED_CAPSULE * 57 + CRANK_TURNS * 360 * .25) * Math.PI / 180,
          }
        }
        if (scene) scene.style.transform = previousTransform ?? ''
      }
    }
    const observer = new ResizeObserver(resize); observer.observe(el); resize()
    const unsubscribePerf = subscribePerf(resize)
    document.addEventListener('visibilitychange', visible); el.addEventListener('contextrestored', refresh)
    const loop = (now: number) => {
      // Frames up to 100ms count in full (was 50ms) so the course keeps real time below 20fps; physics still steps at 1/120s.
      const dt = previous ? Math.min((now - previous) / 1000, .1) : 0; previous = now
      phaseTime += dt
      // Under the opaque result screens the course holds still once their fade-in (.6s) has finished.
      const still = paused || phase === 'open' || ((phase === 'goal' || phase === 'failed') && phaseTime > .7)
      if (!still) ambient += dt
      const state = world.current
      if (phase === 'launch') {
        if (launchGeometry) {
          if (!paused) launchTime.current += dt
          // The launch frame is a function of launchTime and the measured geometry only.
          if (stale || launchTime.current !== drawnLaunch) settled = 0
          if (settled < 30) {
            stale = false; settled++; drawnLaunch = launchTime.current
            const launch = capsuleLaunchFrame(launchTime.current, launchGeometry, reduced)
            if (crankScene.current) crankScene.current.style.transform = `translate(${launch.sceneX}px, ${launch.sceneY}px) scale(${launch.sceneScale})`
            ctx.clearRect(0, 0, width, height)
            ctx.save(); ctx.globalAlpha = launch.courseOpacity
            drawRoll(ctx, width, height, state, COURSE, [], 0, reduced, 0, { showPlayer: false, playerScreenY: launch.cameraY })
            ctx.restore()
            if (launch.selection) {
              ctx.save(); ctx.strokeStyle = '#ffe0fa'; ctx.lineWidth = 2; ctx.setLineDash([4, 5])
              ctx.beginPath(); ctx.arc(launch.x, launch.y, launch.radius + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
            }
            drawCapsule(ctx, launch.x, launch.y, launch.radius, launch.rotation)
            if (lastLaunchCue.current !== launch.cueIndex) { lastLaunchCue.current = launch.cueIndex; setLaunchCue(launch.cueIndex) }
            if (launch.finished) {
              state.rotation = launch.rotation
              setPhase('roll'); tone('boost')
              return
            }
          }
        }
        frame = requestAnimationFrame(loop)
        return
      }
      const active = phase === 'roll' && !paused
      if (active) {
        accumulator += dt
        while (accumulator >= 1 / 120) {
          const control = controls.current
          const input = control.left || control.right ? Number(control.right) - Number(control.left)
            : control.target !== null ? clamp((control.target - state.x) / 45, -1, 1) : 0
          const events = stepRoll(state, input, 1 / 120, COURSE)
          for (const event of events) {
            emitSparks(particles.current, event)
            if (event.kind !== 'wall') tone(event.kind === 'obstacle' || event.kind === 'goal' && rollOutcome(state) === 'failed' ? 'flower' : event.kind)
            if (event.kind === 'goal') {
              const cleared = rollOutcome(state) === 'clear'
              setPhase(cleared ? 'goal' : 'failed')
            }
          }
          accumulator -= 1 / 120
        }
        for (const spark of particles.current) { spark.x += spark.vx * dt; spark.y += spark.vy * dt; spark.life -= dt }
        particles.current = particles.current.filter(p => p.life > 0)
        if (now - lastHud > 80 || state.finished) {
          lastHud = now; setHud({ stars: state.stars, combo: state.combo, progress: state.y / COURSE_END,
            zone: rollZone(state.y), boosted: state.boost > 0, speed: Math.round(state.speed), elapsed: state.time,
            rhythmHits: state.rhythmHits, section: courseSection(state.y).label })
        }
      }
      const musicTime = music.current && (music.current.currentTime > 0 || !music.current.paused) ? music.current.currentTime : state.time
      if (!still || shownMusic === null) shownMusic = musicTime
      // The rhythm button is only shown while rolling.
      if (phase === 'roll' && !paused && rhythmButton.current) {
        const timing = rhythmTiming(musicTime)
        rhythmButton.current.style.setProperty('--beat-distance', String(timing.error * ROLL_BPM / 60 * 2))
        rhythmButton.current.dataset.ready = String(timing.error <= .115)
      }
      // Active play always redraws. Otherwise state and sparks stay untouched, and reduced motion makes drawRoll ignore both clocks.
      const clock = reduced ? 0 : ambient, beat = reduced ? 0 : shownMusic
      if (stale || active || clock !== drawnClock || beat !== drawnBeat || state !== drawnState || particles.current !== drawnSparks) settled = 0
      if (width > 0 && height > 0 && settled < 30) {
        stale = false; settled++; drawnClock = clock; drawnBeat = beat; drawnState = state; drawnSparks = particles.current
        drawRoll(ctx, width, height, state, COURSE, particles.current, ambient, reduced, shownMusic)
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribePerf()
      document.removeEventListener('visibilitychange', visible); el.removeEventListener('contextrestored', refresh)
      // Free the bitmap once React has removed the canvas; a canvas that stays mounted keeps its pixels.
      if (!el.isConnected) { el.width = 0; el.height = 0; releaseRollSprites() }
    }
  }, [phase, paused, reduced, tone])
  const rotate = (degrees: number) => {
    if (phase !== 'crank' || paused || degrees === 0) return
    if (!musicStarted.current || music.current?.paused) {
      musicStarted.current = true
      playMusic()
    }
    const previous = crank.current
    crank.current = Math.min(CRANK_TURNS * 360, previous + Math.abs(degrees))
    setAngle(crank.current)
    setHandleRotation(value => value + degrees)
    if (Math.floor(previous / 35) !== Math.floor(crank.current / 35)) tone('crank')
    if (crank.current >= CRANK_TURNS * 360) { drag.current = null; launchTime.current = 0; lastLaunchCue.current = 0; setLaunchCue(0); setPhase('launch') }
  }
  const pointerAngle = (e: PointerEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2)
  }
  const pointToTrack = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const { scale, offset } = rollView(box.width, box.height)
    const state = world.current
    const view = courseCamera(state.y, box.width / scale, box.height / scale)
    const point = coursePoint(state.y), center = projectCoursePoint(point, view)
    const dx = (e.clientX - box.left) / scale - offset - center.x
    const dy = (e.clientY - box.top) / scale - center.y
    const angle = view.heading - point.heading
    return clamp(trackCenter(state.y) + (dx * Math.cos(angle) + dy * Math.sin(angle)) / view.zoom, 150, 450)
  }
  const rhythmJump = () => {
    if (phase !== 'roll' || paused) return
    const state = world.current
    const result = tapRhythm(state, music.current && (music.current.currentTime > 0 || !music.current.paused) ? music.current.currentTime : state.time)
    if (result === 'repeat') return
    setRhythmFeedback({ text: result === 'jump' ? 'NICE! ジャンプ！' : '次の拍で、もう一度！', until: state.time + 1.2 })
    if (result === 'jump') { tone('boost'); emitSparks(particles.current, { kind: 'boost', x: state.x, y: state.y }) }
  }
  const restart = () => {
    music.current?.pause(); if (music.current) music.current.currentTime = 0; musicStarted.current = false
    setMusicError(false)
    world.current = createRollState(); particles.current = []; crank.current = 0; setAngle(0); setHandleRotation(0)
    setHud(INITIAL_HUD); setRhythmFeedback({ text: '', until: 0 }); launchTime.current = 0; setPaused(false); setPhase('crank'); completed.current = false
    arrivalDone.current?.()
  }
  const turns = Math.min(CRANK_TURNS, Math.floor(angle / 360)), medal = rollMedal(hud.stars)
  const cue = CAPSULE_LAUNCH_CUES[launchCue]
  return <dialog ref={dialog} className="ig-dialog" data-returning={!!returning} data-battle-arrival={transitionFromBattle && phase === 'arrival'} aria-labelledby="ig-title" tabIndex={-1}
    onCancel={e => { e.preventDefault(); if (!returnStarted.current) setPaused(p => !p) }}
    onKeyDown={e => {
      if (returnStarted.current || phase !== 'roll' || paused || e.ctrlKey || e.metaKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === ' ') { e.preventDefault(); if (!e.repeat) rhythmJump(); return }
      if (['arrowleft', 'arrowright', 'a', 'd'].includes(key)) {
        e.preventDefault(); controls.current.target = null
        if (key === 'arrowleft' || key === 'a') controls.current.left = true; else controls.current.right = true
      }
    }} onKeyUp={e => {
      const key = e.key.toLowerCase()
      if (key === 'arrowleft' || key === 'a') controls.current.left = false
      if (key === 'arrowright' || key === 'd') controls.current.right = false
    }}>
    <audio ref={music} src={overdriveMusicUrl} preload="auto" loop aria-label="ゲームのBGM" onError={() => setMusicError(true)} />
    <div className="ig-shell" inert={!!returning} data-phase={phase} data-paused={paused}>
      <header className="ig-header" inert={paused}>
        <div className="ig-brand"><span className="ig-brand-mark">✦</span><div><small>KPAL · 205教室</small><h1 id="ig-title">カプセル・オーバードライブ</h1></div></div>
        <div className="ig-header-actions"><button onClick={() => { enabled.current = !sound; saveBgmPreference(!sound); setSound(!sound); if (!sound) { playMusic(); tone('star') } }} aria-label={sound ? 'BGM・効果音をオフにする' : 'BGM・効果音をオンにする'} aria-pressed={sound}>{sound ? '♪ 音あり' : '♪ 音なし'}</button><button onClick={() => setPaused(true)} aria-label="一時停止・メニュー">Ⅱ</button></div>
      </header>
      <div className="ig-content" inert={paused}>
        <main className={`ig-stage ${hud.boosted && phase === 'roll' ? 'ig-stage--boost' : ''}`}>
          {(phase === 'arrival' || phase === 'crank' || phase === 'launch') && <div ref={crankScene} className="ig-crank-scene" style={phase !== 'launch' ? { transform: 'none' } : undefined}>
            <div className="ig-scene-ornament" aria-hidden="true">✦</div>
            <div className="ig-scene-title"><small>CAPSULE OVERDRIVE · 164 BPM</small><h2>回せ。駆け抜けろ。</h2><p>星を{REQUIRED_STARS}個以上集めてゴールしよう！</p></div>
            <div className="ig-machine" data-launch={phase === 'launch'}><div className="ig-machine-rays"/><Machine angle={angle} launched={phase === 'launch'} machineRef={machineRef} capsuleRef={capsuleRef}/>
              <button data-primary className="ig-sprout" aria-label={`ガチャのハンドルを回す。1回転でスタート。ドラッグまたはEnterキーで回せます`} disabled={phase !== 'crank'}
                onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, angle: pointerAngle(e) } }}
                onPointerMove={e => { if (drag.current?.id !== e.pointerId) return; const next = pointerAngle(e); rotate(crankDelta(drag.current.angle, next) * 180 / Math.PI); if (drag.current) drag.current.angle = next }}
                onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }}
                onClick={e => { if (e.detail === 0) rotate(120) }}>
                <span className="ig-sprout-ring"/><span className="ig-sprout-rotation" style={{ transform: `rotate(${handleRotation}deg)` }}><CrankHandle/></span>
                {angle === 0 && <span className="ig-spin-hint" aria-hidden="true">↻</span>}
              </button>
            </div>
            <div className="ig-crank-footer"><div className="ig-turns" aria-label={`${turns} / ${CRANK_TURNS} 回転`}>{[1].map(n => <span key={n} data-done={turns >= n}>{turns >= n ? '✓' : n}</span>)}</div>
              <div className="ig-crank-meter" role="progressbar" aria-label="ハンドルの回転" aria-valuemin={0} aria-valuemax={CRANK_TURNS} aria-valuenow={Number((angle / 360).toFixed(1))}><i style={{ width: `${angle / (CRANK_TURNS * 360) * 100}%` }}/></div>
              <button className="ig-small-button" disabled={phase !== 'crank'} onClick={() => rotate(360)}>↻ ガチャを回してスタート</button>
              <p>左右に動いて星を集めよう。リズムに合わせてジャンプ！</p>
            </div>
          </div>}
          {phase !== 'crank' && phase !== 'arrival' && <>
            <div className="ig-game-hud"><div><small>0{hud.zone + 1} / 03</small><b>{hud.section}</b></div><div className="ig-score"><span>✦</span><strong>{hud.stars.toString().padStart(2, '0')}</strong><small>/ {TOTAL_STARS}</small></div></div>
            <div className="ig-speed-readout" aria-hidden="true"><b>{hud.boosted ? 'OVERDRIVE' : `${(hud.speed / ROLL_BASE_SPEED).toFixed(1)}× SPEED`}</b></div>
            <div className="ig-course-progress" role="progressbar" aria-label="ゴールまでの進み具合" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.progress * 100)}><i style={{ width: `${hud.progress * 100}%` }}/></div>
            {phase === 'roll' && <div className="ig-objective" data-cleared={hud.stars >= REQUIRED_STARS}>✦ 目標{REQUIRED_STARS}個 · {hud.stars >= REQUIRED_STARS ? '達成！ゴールへ！' : `あと${REQUIRED_STARS - hud.stars}個`}</div>}
            <div className="ig-canvas-wrap"><canvas ref={canvas} aria-label="カプセルころころのコース。左右の矢印キーか、下の左右ボタンでカプセルを動かし、星を集めよう。リズムに合わせてSpaceキーでジャンプ。" className="ig-canvas"
              onPointerDown={e => { if (phase !== 'roll' || paused) return; e.currentTarget.setPointerCapture(e.pointerId); controls.current.pointer = e.pointerId; controls.current.target = pointToTrack(e) }}
              onPointerMove={e => { if (controls.current.pointer === e.pointerId) controls.current.target = pointToTrack(e) }}
              onPointerUp={clearControls} onPointerCancel={clearControls} onLostPointerCapture={clearControls}/>
              {phase === 'roll' && <div className="ig-course-caption" aria-hidden="true"><span>{hud.boosted ? 'OVERDRIVE' : hud.combo >= 3 ? `${hud.combo} COMBO` : 'HIGH SPEED'}</span></div>}
              {phase === 'failed' && <div className="ig-reward-scene ig-failed-scene">
                <span className="ig-reward-eyebrow">TRY AGAIN</span>
                <h2>チャレンジ失敗</h2>
                <p>クリアには星{REQUIRED_STARS}個が必要です。<br/>あと{REQUIRED_STARS - hud.stars}個！星の並びを追ってみよう。</p>
                <div className="ig-failed-stars"><span aria-hidden="true">✦</span><strong>{hud.stars}</strong><small> / {REQUIRED_STARS}個</small></div>
                <button data-primary className="ig-primary" onClick={restart}>もう一度チャレンジ</button>
                <button className="ig-replay" onClick={() => returnToMap('exit')}>マップに戻る</button>
              </div>}
              {(phase === 'goal' || phase === 'open') && rollOutcome(world.current) === 'clear' && <div className="ig-reward-scene">
                <div className="ig-celebration" aria-hidden="true" key={phase}>{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ '--i': i, '--x': `${8 + i * 37 % 86}%`, '--turn': `${i * 47}deg`, '--confetti': ['#c5a5d2', '#e9bd71', '#8fba93', '#df9eae'][i % 4] } as CSSProperties}/>)}</div>
                <div className="ig-reward-rays"/><span className="ig-reward-eyebrow">{phase === 'goal' ? 'JOURNEY COMPLETE' : 'A GIFT THAT CONNECTS US'}</span>
                <h2>{phase === 'goal' ? 'おかえり、カプセル。' : 'キューピットリボン'}</h2>
                {phase === 'goal' && <p>小さな旅のごほうびを、ひらこう。</p>}
                <button data-primary={phase === 'goal' ? true : undefined} className="ig-prize" data-open={phase === 'open'} aria-label="カプセルを開ける" disabled={phase === 'open'} onClick={() => { setPhase('open'); tone('open') }}>
                  <span className="ig-prize-halo"/><span className="ig-shell-top"/><span className="ig-shell-bottom"/>
                  <RibbonIllustration/>
                </button>
                <div className="ig-result-stats"><span><small>集めた星</small><b>✦ {hud.stars}<em> / {TOTAL_STARS}</em></b></span><span><small>最高コンボ</small><b>{world.current.bestCombo}<em> COMBO</em></b></span><span><small>リズム成功</small><b>{hud.rhythmHits}<em> 回</em></b></span><span className="ig-medal"><small>{medal.name}</small><b>{medal.rank}</b></span></div>
                {phase === 'goal' ? <button className="ig-primary" onClick={() => { setPhase('open'); tone('open') }}>カプセルを開ける ✦</button> : <button data-primary className="ig-primary" onClick={() => returnToMap('complete')}>リボンを受け取って、みんなのところへ →</button>}
                <button className="ig-replay" onClick={restart}>もう一度あそぶ</button>
              </div>}
            </div>
            <footer className="ig-controls"><button aria-label="左へ転がす" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); controls.current.left = true; controls.current.target = null }} onPointerUp={clearControls} onPointerCancel={clearControls} onLostPointerCapture={clearControls} onClick={() => { if (phase === 'roll' && !paused) controls.current.target = world.current.x - 60 }}>←</button><div className="ig-rhythm-control"><button ref={rhythmButton} className="ig-rhythm-button" aria-label="リズムジャンプ" onClick={rhythmJump}><span className="ig-beat-ring" aria-hidden="true"/><b>ジャンプ</b></button><small>{hud.elapsed < rhythmFeedback.until ? rhythmFeedback.text : ''}</small></div><button aria-label="右へ転がす" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); controls.current.right = true; controls.current.target = null }} onPointerUp={clearControls} onPointerCancel={clearControls} onLostPointerCapture={clearControls} onClick={() => { if (phase === 'roll' && !paused) controls.current.target = world.current.x + 60 }}>→</button></footer>
          </>}
          {phase === 'launch' && <div className="ig-launch-message" role="status" aria-live="polite" aria-atomic="true">
            <div key={launchCue} className="battle-judgement" style={{ '--judgement-color': cue.color, '--cue-duration': `${cue.duration}s` } as CSSProperties}>
              <div className="battle-judgement-trails" aria-hidden="true"/>
              <div className="battle-judgement-band" aria-hidden="true"><span className="battle-judgement-glint"/></div>
              <div className="battle-judgement-copy"><span className="battle-judgement-title">{cue.title}</span><span className="battle-judgement-caption">{cue.caption}</span></div>
            </div>
          </div>}
          {phase === 'roll' && <RollPartyConversation elapsed={hud.elapsed} />}
        </main>
      </div>
      {phase === 'arrival' && <div className="ig-arrival" aria-hidden="true">
        <div className="ig-arrival-glow"/>
        <div className="ig-arrival-ring ig-arrival-ring--outer"/><div className="ig-arrival-ring ig-arrival-ring--inner"/>
        <div className="ig-arrival-title"><small>KPAL · 205教室</small><strong>カプセルの向こうへ。</strong><span>さあ、ガチャの世界へ！</span></div>
        {Array.from({ length: 12 }, (_, index) => <i className="ig-arrival-spark" key={index} style={{ '--angle': `${index * 30}deg`, '--delay': `${index % 3 * .08}s` } as CSSProperties}>✦</i>)}
      </div>}
      {musicError && <button className="ig-audio-retry" onClick={playMusic}>♪ タップしてBGMを再生</button>}
      <div className="ig-sr" role="status" aria-live="polite">{phase === 'arrival' ? '光の輪をくぐって、ガチャの世界へ。' : phase === 'crank' ? `星${REQUIRED_STARS}個以上でクリア。ハンドルを1回転で出発。${turns}回転完了。` : phase === 'roll' ? `${ZONES[hud.zone]}。目標${REQUIRED_STARS}個。集めた星 ${hud.stars}個。` : phase === 'failed' ? `チャレンジ失敗。星${hud.stars}個。あと${REQUIRED_STARS - hud.stars}個必要です。` : phase === 'goal' ? `クリア。星${hud.stars}個。カプセルを開けよう。` : phase === 'open' ? 'キューピットリボンを見つけた！' : 'カプセル出発！'}</div>
      {paused && <div className="ig-pause"><div><span className="ig-chapter">TAKE A LITTLE BREAK</span><h2>ひとやすみ。</h2><p>冒険は、ここで待っているよ。</p><button data-primary className="ig-primary" onClick={() => setPaused(false)}>つづける ▶</button><button className="ig-replay" onClick={restart}>はじめから遊ぶ</button><button className="ig-replay" onClick={() => returnToMap('exit')}>マップに戻る</button><small>途中で戻ると、次はガチャを回すところからです。</small></div></div>}
    </div>
    {returning && <div className="ig-return" role="status" aria-live="polite">
      <div className="ig-return-keepsake" aria-hidden="true">{returning === 'complete' ? <RibbonIllustration /> : <span>✦</span>}</div>
      <p>{returning === 'complete' ? 'リボンを胸に、みんなのもとへ。' : 'ガチャの世界から、会場へ。'}</p>
      <small>藤龍祭の冒険は、まだまだつづく</small>
    </div>}
  </dialog>
}
