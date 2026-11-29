import recoverAudioContext from './recoverAudioContext'
import { readBgmPreference, saveBgmPreference } from './bgmPreference'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import TimeHoleUtsuroEncounter from './TimeHoleUtsuroEncounter'
import SubspaceCinematic from './SubspaceCinematic'
import { SUBSPACE_START, SUBSPACE_END, UTSURO_COUNTERATTACK_DELAY, UTSURO_FALL_IMPACT } from './subspaceSequence'
import { createSubspaceDialogueDirector } from './subspaceDialogueDirector'
import { bossEnraged, TIME_HOLE_BOSS_NAME } from './timeHoleBoss'
import musicUrl from './assets/time-hole-shisai-finale.m4a'
import utsuroMusicUrl from './assets/time-hole-error-encore.m4a'
import { TimeHoleMusic, timeHoleFallMusicGain } from './timeHoleMusic'
import playTimeHoleImpact from './timeHoleImpactSound'
import { flightBounds, timeHoleViewport } from './timeHoleLayout'
import { advanceUtsuroConversation, beginUtsuroBattle, beginTimeHoleGame, clamp, createTimeHoleGame, pauseTimeHoleGame, retryAfterTimeHoleBoss, retryTimeHoleBoss, stepTimeHoleGame, TIME_HOLE_MAX_HP, TIME_HOLE_UTSURO_DISTANCE, useTimeHoleBreath, type TimeHoleGame as Game } from './timeHoleRules'
import { drawTimeHole, releaseTimeHoleSprites, type TimeHoleArt } from './timeHoleRenderer'
import TimeHoleConversation from './TimeHoleConversation'
import { getTimeHoleArt, prepareTimeHoleArt } from './timeHoleAssets'
import { UTSURO_ENTRANCE_SECONDS } from './timeHolePartyDialogue'
import { perfDpr, subscribePerf } from './perf'
import './timeHoleGame.css'
import './timeHoleEntryTransition.css'

const BEST_KEY = 'toryusai-time-hole-side-best-v2'
const BATTLE_HANDOFF_MS = 450
// The Utsuro dialogue covers the flight with its full-screen blurred veil; the scene under it holds still once the veil is shown.
const talking = (game: Game) => game.story === 'utsuro' && game.storyTime >= UTSURO_ENTRANCE_SECONDS && !game.utsuroReady
function readBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY))
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
  } catch { return 0 }
}
const number = (value: number) => Math.floor(value).toLocaleString('ja-JP')

export interface TimeHoleGameProps { entryTransition?: boolean; onExit: () => void; exitLabel?: string; previewBoss?: boolean; previewUtsuro?: boolean; previewSubspace?: boolean; onBattleReady?: (soundOn: boolean) => void }

export default function TimeHoleGame({ onExit, exitLabel = 'マップへ戻る', previewBoss = false, previewUtsuro = false, previewSubspace = false, entryTransition = false, onBattleReady, embedded = false }: TimeHoleGameProps & { embedded?: boolean }) {
  const [entryVisible, setEntryVisible] = useState(entryTransition)
  useEffect(() => {
    if (!entryVisible) return
    const timer = window.setTimeout(() => setEntryVisible(false), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 800)
    return () => window.clearTimeout(timer)
  }, [entryVisible])
  const freshGame = (aspect: number, playing = false) => {
    const fresh = playing ? beginTimeHoleGame(aspect) : createTimeHoleGame(aspect)
    if (previewSubspace && playing) {
      const encounter = beginUtsuroBattle(fresh)
      return { ...encounter, fallTime: 0, utsuro: { ...encounter.utsuro!, hp: 0 } }
    }
    if (previewUtsuro) return { ...fresh, distance: TIME_HOLE_UTSURO_DISTANCE - 10, sector: 7, elapsed: 90, bossDefeated: true, spawnClock: 3 }
    if (previewBoss) return { ...retryTimeHoleBoss({ ...fresh, elapsed: 65 }, aspect), phase: fresh.phase }
    return fresh
  }
  const game = useRef(freshGame(timeHoleViewport(window.innerWidth, window.innerHeight).aspect))
  const director = useRef(createSubspaceDialogueDirector())
  const tutorial = useRef(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const [hud, setHud] = useState(game.current)
  const [best, setBest] = useState(readBest)
  const bestRef = useRef(best)
  const [assetStatus, setAssetStatus] = useState<'loading' | 'ready' | 'error'>(() => getTimeHoleArt() ? 'ready' : 'loading')
  const [assetAttempt, setAssetAttempt] = useState(0)
  const [soundOn, setSoundOn] = useState(() => readBgmPreference() ?? true)
  const [launching, setLaunching] = useState(false)
  const launch = useRef<{ elapsed: number; duration: number } | null>(null)
  const soundEnabled = useRef(soundOn)
  const audio = useRef<AudioContext | null>(null)
  const music = useRef<HTMLAudioElement>(null)
  const utsuroMusic = useRef<HTMLAudioElement>(null)
  const musicController = useRef<TimeHoleMusic | null>(null)
  const soundRequest = useRef(0)
  const [musicError, setMusicError] = useState(false)
  const art = useRef<TimeHoleArt | null>(getTimeHoleArt())
  const [sceneVisible, setSceneVisible] = useState(false)
  const dialog = useRef<HTMLElement>(null)
  const setDialog = useCallback((node: HTMLElement | null) => { dialog.current = node }, [])
  const canvas = useRef<HTMLCanvasElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const target = useRef({ ...game.current.player })
  const held = useRef(new Set<string>())
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const commit = (next: Game) => { game.current = next; setHud(next) }
  // Whether the committed HUD shows the dialogue veil (TimeHoleUtsuroEncounter renders it from the same snapshot).
  const veiled = useRef(false)
  useLayoutEffect(() => { veiled.current = hud.phase !== 'ready' && talking(hud) }, [hud])
  const record = (score: number) => {
    if (previewBoss || previewUtsuro || previewSubspace) return
    if (score <= bestRef.current) return
    bestRef.current = score; setBest(score)
    try { localStorage.setItem(BEST_KEY, String(score)) } catch { /* The game remains playable without storage. */ }
  }
  const playSound = (kind: 'start' | 'shot' | 'break' | 'hurt' | 'breath' | 'memory' | 'utsuro-impact') => {
    const ctx = audio.current
    if (game.current.phase === 'ready' || !soundEnabled.current || !ctx || ctx.state !== 'running') return
    if (kind === 'utsuro-impact') { playTimeHoleImpact(ctx); return }
    const oscillator = ctx.createOscillator(), gain = ctx.createGain(), at = ctx.currentTime
    const duration = kind === 'breath' ? .7 : kind === 'start' ? .45 : kind === 'shot' ? .11 : .16
    const start = kind === 'hurt' ? 150 : kind === 'breath' ? 110 : kind === 'memory' ? 720 : kind === 'shot' ? 620 : 420
    oscillator.type = kind === 'hurt' ? 'triangle' : 'sine'
    oscillator.frequency.setValueAtTime(start, at)
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'hurt' ? 45 : kind === 'shot' ? 220 : start * 2, at + duration)
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(kind === 'shot' ? .012 : .055, at + .015); gain.gain.exponentialRampToValueAtTime(.001, at + duration)
    oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(at); oscillator.stop(at + duration + .02)
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
    if (kind === 'breath' || kind === 'break' || kind === 'hurt') {
      const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate), samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), envelope = ctx.createGain()
      source.buffer = noise; filter.type = 'lowpass'; filter.frequency.setValueAtTime(kind === 'breath' ? 2400 : 1800, at)
      filter.frequency.exponentialRampToValueAtTime(140, at + duration)
      envelope.gain.setValueAtTime(0, at); envelope.gain.linearRampToValueAtTime(kind === 'breath' ? .085 : .035, at + .02); envelope.gain.exponentialRampToValueAtTime(.001, at + duration)
      source.connect(filter); filter.connect(envelope); envelope.connect(ctx.destination); source.start(at)
      source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect() }
    }
  }
  const syncMusic = () => {
    musicController.current?.setGain(timeHoleFallMusicGain(game.current.fallTime))
    void musicController.current?.sync(game.current.utsuro !== null,
      soundEnabled.current && (game.current.fallTime === null || game.current.fallTime < SUBSPACE_START) && (game.current.phase === 'ready' || game.current.phase === 'playing'))
  }
  const start = () => {
    if (entryVisible || assetStatus !== 'ready' || launch.current) return
    ++soundRequest.current
    try {
      if (soundEnabled.current) {
        audio.current ??= recoverAudioContext(new AudioContext())
        void audio.current.resume().catch(() => {})
      }
    } catch { /* Music can still play when Web Audio is unavailable. */ }
    record(game.current.score); held.current.clear(); drag.current = null
    const box = canvas.current!.getBoundingClientRect()
    if (game.current.phase === 'over' && game.current.utsuro) {
      const retry = beginUtsuroBattle(game.current)
      target.current = { ...retry.player }; commit(retry); playSound('start')
      musicController.current?.reset(true); syncMusic(); return
    }
    if (game.current.phase === 'over' && game.current.bossDefeated) {
      const retry = retryAfterTimeHoleBoss(game.current, timeHoleViewport(box.width, box.height).aspect)
      tutorial.current = false; setShowTutorial(false)
      target.current = { ...retry.player }; commit(retry); playSound('start')
      dialog.current?.focus({ preventScroll: true }); syncMusic(); return
    }
    if (game.current.phase === 'over' && game.current.boss && !game.current.bossDefeated) {
      const retry = retryTimeHoleBoss(game.current, timeHoleViewport(box.width, box.height).aspect)
      tutorial.current = false; setShowTutorial(false)
      target.current = { ...retry.player }; commit(retry); playSound('start')
      syncMusic(); return
    }
    if (game.current.phase === 'over') musicController.current?.reset(false)
    const fresh = freshGame(timeHoleViewport(box.width, box.height).aspect)
    tutorial.current = false; setShowTutorial(false)
    target.current = { ...fresh.player }; commit(fresh)
    launch.current = { elapsed: 0, duration: reduced.current ? .45 : 1.9 }
    setLaunching(true); dialog.current?.focus(); playSound('start')
    syncMusic()
  }
  const cancelLaunch = () => {
    launch.current = null; setLaunching(false); held.current.clear(); syncMusic()
  }
  const pause = () => {
    if (game.current.fallTime !== null && game.current.fallTime >= SUBSPACE_END && game.current.phase !== 'paused') return
    held.current.clear(); drag.current = null; commit(pauseTimeHoleGame(game.current))
  }
  const breath = () => {
    const next = useTimeHoleBreath(game.current)
    if (next !== game.current) {
      tutorial.current = false; setShowTutorial(false)
      commit(next); playSound('breath'); dialog.current?.focus({ preventScroll: true })
    }
  }
  const leave = () => { record(game.current.score); onExit() }
  const cancel = () => {
    if (launch.current) { cancelLaunch(); return }
    if (game.current.phase === 'playing' || game.current.phase === 'paused') pause()
  }
  const toggleSound = async () => {
    const request = ++soundRequest.current
    saveBgmPreference(!soundEnabled.current)
    if (soundEnabled.current) { soundEnabled.current = false; setSoundOn(false); syncMusic(); return }
    soundEnabled.current = true; setSoundOn(true); syncMusic()
    try {
      audio.current ??= recoverAudioContext(new AudioContext())
      await audio.current.resume()
      if (request === soundRequest.current) playSound('memory')
    } catch {
      if (request === soundRequest.current) { soundEnabled.current = false; setSoundOn(false); syncMusic() }
    }
  }

  useLayoutEffect(() => {
    const root = dialog.current
    if (!(root instanceof HTMLDialogElement)) return
    root.showModal()
    return () => root.close()
  }, [embedded])

  useEffect(() => {
    const root = dialog.current!
    const controller = new TimeHoleMusic(music.current!, utsuroMusic.current!, setMusicError)
    musicController.current = controller
    soundEnabled.current = soundOn
    syncMusic()
    // Retry blocked playback from any ordinary game interaction after reload.
    const retryMusic = (event: Event) => {
      if ((event.target as Element).closest?.('.time-flight-tools')) return
      const player = game.current.utsuro ? utsuroMusic.current : music.current
      if (soundEnabled.current && player?.paused) syncMusic()
    }
    root.addEventListener('pointerdown', retryMusic)
    root.addEventListener('touchend', retryMusic)
    root.addEventListener('keydown', retryMusic)
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => { reduced.current = preference.matches }
    preference.addEventListener('change', updatePreference)
    const suspend = () => {
      held.current.clear(); drag.current = null
      if (launch.current) cancelLaunch()
      if (game.current.phase === 'playing' && (game.current.fallTime === null || game.current.fallTime < SUBSPACE_END)) commit(pauseTimeHoleGame(game.current))
    }
    const visibility = () => { if (document.hidden) suspend() }
    window.addEventListener('blur', suspend); document.addEventListener('visibilitychange', visibility)
    return () => {
      root.removeEventListener('pointerdown', retryMusic)
      root.removeEventListener('touchend', retryMusic)
      root.removeEventListener('keydown', retryMusic)
      launch.current = null; held.current.clear()
      window.removeEventListener('blur', suspend); document.removeEventListener('visibilitychange', visibility)
      preference.removeEventListener('change', updatePreference)
      ++soundRequest.current; soundEnabled.current = false; controller.dispose(); musicController.current = null
      void audio.current?.close().catch(() => {}); audio.current = null
    }
  }, [])

  useEffect(() => {
    let disposed = false
    if (!art.current) setAssetStatus('loading')
    prepareTimeHoleArt().then(prepared => {
      if (disposed) return
      art.current = prepared; setAssetStatus('ready')
    }).catch(() => { if (!disposed) setAssetStatus('error') })
    return () => { disposed = true }
  }, [assetAttempt])

  useEffect(() => {
    syncMusic()
  }, [hud.phase, assetStatus, launching, hud.utsuro !== null, hud.fallTime !== null && hud.fallTime >= SUBSPACE_START])

  useEffect(() => {
    if (hud.phase === 'playing' || launching) dialog.current?.focus({ preventScroll: true })
    else primary.current?.focus({ preventScroll: true })
  }, [hud.phase, assetStatus, launching])

  useEffect(() => {
    const element = canvas.current!, ctx = element.getContext('2d')!
    let width = 0, height = 0, ratio = 1, frame = 0, last = 0, drawTime = 0, realmTravel = 0, notifyAt = 0, revealed = false
    // Inputs of the last drawn frame. drawTimeHole repaints the same pixels from identical inputs, so such frames are skipped once
    // `settled` reaches 30: partially covered edge pixels blend with the previous frame and need a few repeats to converge.
    let stale = true, settled = 0, drawnGame: Game | null = null, drawnArt: TimeHoleArt | null = null, drawnTime = 0, drawnTravel = 0, drawnReduced = false, drawnLaunch: number | undefined
    const refresh = () => { stale = true }
    const visible = () => { if (!document.hidden) stale = true }
    const resize = () => {
      const bounds = element.getBoundingClientRect()
      if (width && launch.current && (Math.abs(width - bounds.width) > 2 || Math.abs(height - bounds.height) > 2)) {
        cancelLaunch(); commit(freshGame(timeHoleViewport(bounds.width, bounds.height).aspect))
      }
      if (width && (Math.abs(width - bounds.width) > 2 || Math.abs(height - bounds.height) > 2) && game.current.phase === 'playing' && (game.current.fallTime === null || game.current.fallTime < SUBSPACE_END)) {
        held.current.clear(); drag.current = null; commit(pauseTimeHoleGame(game.current))
      }
      width = bounds.width; height = bounds.height; ratio = perfDpr(1.5)
      element.width = Math.round(width * ratio); element.height = Math.round(height * ratio)
      stale = true
    }
    resize()
    const observer = new ResizeObserver(resize); observer.observe(element)
    const unsubscribePerf = subscribePerf(resize)
    document.addEventListener('visibilitychange', visible); element.addEventListener('contextrestored', refresh)
    // Canvas text uses web fonts; repaint once one finishes loading.
    document.fonts?.addEventListener('loadingdone', refresh)
    const advance = (dt: number, now: number, settle: boolean) => {
      const entering = launch.current
      if (entering && !document.hidden) {
        entering.elapsed = Math.min(entering.duration, entering.elapsed + dt)
        if (entering.elapsed >= entering.duration) {
          const fresh = freshGame(timeHoleViewport(width, height).aspect, true)
          tutorial.current = !previewBoss && !previewUtsuro && !previewSubspace; setShowTutorial(tutorial.current)
          target.current = { ...fresh.player }; held.current.clear(); drag.current = null
          launch.current = null; setLaunching(false); commit(fresh)
        }
      }
      const before = game.current
      if (!document.hidden && (before.phase === 'playing' || before.phase === 'ready') && !(veiled.current && talking(before))) {
        const speed = launch.current && !reduced.current
          ? 17 + Math.sin(launch.current.elapsed / launch.current.duration * Math.PI) * 650
          : before.phase === 'ready' ? 17 : before.boss || before.story === 'utsuro' || before.utsuro ? 18 : (90 + Math.min(45, before.sector * 3)) * .58
        realmTravel += dt * speed * (reduced.current ? .32 : 1)
        drawTime += dt
      }
      if (before.phase === 'playing' && !document.hidden && !tutorial.current) {
        const keys = held.current
        const dx = Number(keys.has('arrowright') || keys.has('d')) - Number(keys.has('arrowleft') || keys.has('a'))
        const dy = Number(keys.has('arrowdown') || keys.has('s')) - Number(keys.has('arrowup') || keys.has('w'))
        const length = Math.hypot(dx, dy) || 1
        const view = timeHoleViewport(width, height), bounds = flightBounds(view.aspect)
        target.current = { x: clamp(target.current.x + dx / length * dt * .68 / view.aspect, bounds.minX, bounds.maxX), y: clamp(target.current.y + dy / length * dt * .68, bounds.minY, bounds.maxY) }
        let next = stepTimeHoleGame(before, dt, target.current, Math.random, view.aspect)
        if (next.fallTime !== null && next.fallTime >= SUBSPACE_START) {
          if (before.fallTime === null || before.fallTime < SUBSPACE_START) director.current.reset()
          const film = director.current.step(before.fallTime !== null && before.fallTime >= SUBSPACE_START ? dt : 0)
          next = { ...next, fallTime: SUBSPACE_START + film.time }
        }
        game.current = next
        musicController.current?.setGain(timeHoleFallMusicGain(next.fallTime))
        if (before.fallTime === null && next.fallTime !== null) playSound('break')
        else if (before.fallTime !== null && before.fallTime < UTSURO_FALL_IMPACT && next.fallTime !== null && next.fallTime >= UTSURO_FALL_IMPACT) playSound('utsuro-impact')
        else if (before.story !== 'utsuro' && next.story === 'utsuro') playSound('breath')
        else if (!before.boss && next.boss) playSound('start')
        else if (!before.bossDefeated && next.bossDefeated) playSound('breath')
        else if (next.hp < before.hp) playSound('hurt')
        else if (next.kills > before.kills) playSound('break')
        else if (next.score > before.score) playSound('memory')
        else if (next.shotClock > before.shotClock) playSound('shot')
        if (next.phase === 'over') { record(next.score); held.current.clear(); setHud(next) }
        // The dialogue's first snapshot is not held back, so the veil (and the still scene under it) arrives without the 80ms wait.
        else if (settle && (now >= notifyAt || (talking(next) && !veiled.current))) { setHud(next); notifyAt = now + 80 }
      }
    }
    const update = (now: number) => {
      const frameTime = last ? Math.min(.1, (now - last) / 1000) : 0; last = now
      // Below 20fps a long frame is split into steps of at most 50ms so the flight keeps real time; otherwise this is one step of the whole frame.
      const steps = frameTime > .05 ? Math.ceil(frameTime / .05) : 1
      for (let step = 1; step <= steps; step++) advance(frameTime / steps, now, step === steps)
      if (!document.hidden && width && height && (game.current.fallTime === null || game.current.fallTime < SUBSPACE_START)) {
        const launchProgress = launch.current ? launch.current.elapsed / launch.current.duration : undefined
        // During the dialogue only the clocks of the game state advance; the drawn scene is unchanged.
        const sameScene = game.current === drawnGame || (veiled.current && talking(game.current) && drawnGame !== null && talking(drawnGame))
        if (stale || !sameScene || art.current !== drawnArt || drawTime !== drawnTime || realmTravel !== drawnTravel || reduced.current !== drawnReduced || launchProgress !== drawnLaunch) settled = 0
        if (settled < 30) {
          stale = false; settled++; drawnGame = game.current; drawnArt = art.current; drawnTime = drawTime; drawnTravel = realmTravel; drawnReduced = reduced.current; drawnLaunch = launchProgress
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
          drawTimeHole(ctx, width, height, game.current, art.current, drawTime, reduced.current, { travel: realmTravel, launchProgress })
          if (art.current && !revealed) { revealed = true; setSceneVisible(true) }
        }
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribePerf()
      document.removeEventListener('visibilitychange', visible); element.removeEventListener('contextrestored', refresh)
      document.fonts?.removeEventListener('loadingdone', refresh)
      // Free the bitmap once React has removed the canvas; a StrictMode re-run keeps it.
      if (!element.isConnected) { element.width = 0; element.height = 0; releaseTimeHoleSprites() }
    }
  }, [])

  const steer = (event: PointerEvent<HTMLCanvasElement>) => {
    if (game.current.phase !== 'playing') return
    const box = event.currentTarget.getBoundingClientRect()
    const view = timeHoleViewport(box.width, box.height), bounds = flightBounds(view.aspect)
    if (event.pointerType === 'mouse') {
      target.current = { x: clamp((event.clientX - box.left) / box.width, bounds.minX, bounds.maxX), y: clamp((event.clientY - box.top - view.top) / view.height, bounds.minY, bounds.maxY) }
    } else if (drag.current?.id === event.pointerId) {
      target.current = { x: clamp(target.current.x + (event.clientX - drag.current.x) / box.width, bounds.minX, bounds.maxX),
        y: clamp(target.current.y + (event.clientY - drag.current.y) / view.height, bounds.minY, bounds.maxY) }
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
  }
  const cinematic = hud.fallTime !== null && hud.fallTime >= SUBSPACE_START
  const seekFilm = (time: number) => {
    if (game.current.fallTime === null) return
    held.current.clear(); drag.current = null
    if (time >= SUBSPACE_END) director.current.finish()
    else director.current.reset()
    commit({ ...game.current, fallTime: time, phase: 'playing' })
  }
  const battleHandoff = hud.fallTime !== null && hud.fallTime >= SUBSPACE_END && hud.phase === 'playing' && !!onBattleReady
  useEffect(() => {
    if (!battleHandoff || !onBattleReady) return
    // Fade into the intro's exact background while the score's tail finishes.
    const timer = window.setTimeout(() => onBattleReady(soundEnabled.current), BATTLE_HANDOFF_MS)
    return () => window.clearTimeout(timer)
  }, [battleHandoff, onBattleReady])
  const ready = hud.phase === 'ready', overlay = hud.phase === 'paused' || hud.phase === 'over'
  const Surface = embedded ? 'div' : 'dialog'

  return <Surface ref={setDialog} tabIndex={-1} className="time-flight" data-subspace={cinematic} data-phase={launching ? 'launching' : hud.phase} aria-labelledby="time-flight-title"
    onCancel={event => { event.preventDefault(); cancel() }}
    onKeyDownCapture={event => { if (entryVisible) { event.preventDefault(); event.stopPropagation() } }}
    onClickCapture={event => { if (entryVisible) { event.preventDefault(); event.stopPropagation() } }}
    onKeyDown={event => {
      const key = event.key.toLowerCase()
      if (event.nativeEvent.isComposing) return
      if (key === 'escape') { event.preventDefault(); if (!event.repeat) cancel(); return }
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(key) && game.current.phase === 'playing') { event.preventDefault(); held.current.add(key) }
      if (key === 'p' && !event.repeat) { event.preventDefault(); pause() }
      if (key === ' ' && game.current.phase === 'playing' && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); if (!event.repeat) breath() }
    }} onKeyUp={event => held.current.delete(event.key.toLowerCase())}>
    {entryVisible && <div className="time-flight-entry-reveal" aria-hidden="true" />}
    <audio ref={music} src={musicUrl} preload="none" loop aria-label="断絶の前奏 — 紫祭終章" />
    <audio ref={utsuroMusic} src={utsuroMusicUrl} preload="auto" loop aria-label="ERROR//ENCORE" />
    <canvas ref={canvas} inert={cinematic} aria-hidden={cinematic || undefined} className="time-flight-canvas" data-visible={sceneVisible} aria-label="りゅうりゅうくんの後ろにすけっとが乗り、エリーちゃんが足につかまる大行列ドラゴンの横スクロールシューティング。上下左右に移動し、右へ自動発射するブレスで敵を倒します。"
      onPointerDown={event => {
        if (game.current.phase !== 'playing') return
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId); dialog.current?.focus({ preventScroll: true }); steer(event)
      }} onPointerMove={steer} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }} />
    <div className="time-flight-shell" inert={cinematic} aria-hidden={cinematic || undefined}>
    <div className="time-flight-shade" aria-hidden="true" />
    <header className="time-flight-header">
      <div className="time-flight-brand"><span className="time-flight-emblem" aria-hidden="true">縁</span><div><span className="time-flight-kicker">BEYOND THE FESTIVAL</span><h1 id="time-flight-title">タイムホール</h1></div></div>
      {!ready && <div className="time-flight-score"><span>SCORE</span><strong>{String(Math.floor(hud.score)).padStart(6, '0')}</strong><small>BEST {number(Math.max(best, hud.score))}</small></div>}
      <div className="time-flight-tools"><button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? 'BGMと効果音をオフにする' : 'BGMと効果音をオンにする'}>{soundOn ? '♪' : '♩'}<span>音 {soundOn ? 'ON' : 'OFF'}</span></button>
        {musicError && soundOn && <button type="button" onClick={syncMusic}>BGMを再生</button>}
        {!ready && <button type="button" disabled={hud.phase === 'over'} onClick={pause} aria-label={hud.phase === 'paused' ? '飛行を再開' : '飛行を一時停止'}>{hud.phase === 'paused' ? '▷' : 'Ⅱ'}<span>{hud.phase === 'paused' ? '再開' : '停止'}</span></button>}
      </div>
    </header>

    {ready ? <div className="time-flight-intro" inert={launching}>
      <div className="time-flight-chapter"><i /> {previewSubspace ? 'FINAL CHAPTER · PROLOGUE' : 'SIDE-SCROLL SHOOTER'} <span>∞</span></div>
      <h2>{previewSubspace ? '無の底から、' : '時の海を、'}<br /><em>{previewSubspace ? 'もう一度。' : '駆け抜けろ。'}</em></h2>
      <p className="time-flight-lead">{previewSubspace ? '消えかけた意識に、祭りの声が届く。' : '大行列ドラゴンと、光の流れる方へ。'}</p>
      <div className="time-flight-instructions"><p><b>01</b><span><strong>{previewSubspace ? '光も音もない、無の空間へ。' : 'スワイプでドラゴンを動かそう！'}</strong></span></p>
        <p><b>02</b><span><strong>{previewSubspace ? '時を越えて届く、紫祭の応援。' : '龍の息吹で敵を倒そう！'}</strong></span></p>
        <p><b>03</b><span><strong>{previewSubspace ? 'みんなの記憶と、決戦の前へ。' : 'チャージして時空砲を放とう！'}</strong></span></p></div>
      <button ref={primary} type="button" className="time-flight-launch" aria-busy={assetStatus === 'loading'} disabled={assetStatus === 'loading' || launching} onClick={assetStatus === 'error' ? () => setAssetAttempt(value => value + 1) : start}>
        {assetStatus === 'error' ? '素材を再読み込み' : previewSubspace ? '亜空間への移行演出を見る' : previewUtsuro ? 'ウツロ登場直前から飛び込む' : previewBoss ? '中ボス戦から開始' : 'タイムホールへ飛び込む'}<span aria-hidden="true">↗</span>
      </button>
      {assetStatus === 'error' && <p role="alert">ドラゴンの素材を読み込めませんでした。</p>}
      <div className="time-flight-intro-foot"><span>{previewSubspace ? '自動再生 · 思い出の前でタップ' : '横スクロール · 自動射撃'}</span><button type="button" onClick={leave}>{exitLabel} <span aria-hidden="true">↗</span></button></div>
    </div> : <>
      <aside className="time-flight-health" aria-label={`ドラゴンの体力 ${hud.hp} / ${TIME_HOLE_MAX_HP}`}><span>DRAGON SHIELD</span><div>{Array.from({ length: TIME_HOLE_MAX_HP }, (_, i) => <i key={i} data-active={i < hud.hp} />)}</div><small>大行列ドラゴン</small></aside>
      <div className="time-flight-sector"><span>{hud.bossDefeated && !hud.utsuroMet ? '最深部へ' : `SECTOR ${String(hud.sector).padStart(2, '0')}`} <span aria-hidden="true">→</span></span><strong>{number(hud.distance)}<small> m</small></strong>{hud.bossDefeated && !hud.utsuroMet && <small>ウツロまで {number(Math.max(0, TIME_HOLE_UTSURO_DISTANCE - hud.distance))}m</small>}<div><i style={{ width: `${hud.distance % 1500 / 15}%` }} /></div></div>
      {hud.story === 'utsuro' && <TimeHoleUtsuroEncounter game={hud} clock={game} reduced={reduced.current} onAdvance={() => { const next = advanceUtsuroConversation(game.current); if (!game.current.utsuro && next.utsuro) { target.current = { ...next.player }; playSound('start') }; commit(next) }} />}
      {!showTutorial && !hud.boss && !hud.utsuro && hud.story !== 'utsuro' && (hud.phase === 'playing' || hud.phase === 'paused') && <TimeHoleConversation key={hud.story ?? 'flight'} elapsed={hud.story ? hud.storyTime : hud.elapsed} story={hud.story ?? undefined} />}
      {hud.utsuro && hud.fallTime === null && <aside className="time-flight-boss" aria-label="ウツロとの戦闘">
        <div><span>忘却の影</span><strong>ウツロ</strong></div>
        <div className="time-flight-boss-health" role="progressbar" aria-label="ウツロの体力" aria-valuemin={0} aria-valuemax={hud.utsuro.maxHp} aria-valuenow={hud.utsuro.hp}><i style={{ width: `${hud.utsuro.hp / hud.utsuro.maxHp * 100}%` }} /></div>
      </aside>}
      {hud.boss && <aside className="time-flight-boss" data-enraged={bossEnraged(hud.boss)} data-boss-phase={hud.boss.phase}>
        <div><span>{hud.boss.phase === 'defeated' ? '突破' : '6500m · 中ボス'}</span><strong>{TIME_HOLE_BOSS_NAME}</strong></div>
        <div className="time-flight-boss-health" role="progressbar" aria-label="中ボスの体力" aria-valuemin={0} aria-valuemax={hud.boss.maxHp} aria-valuenow={hud.boss.hp}><i style={{ width: `${hud.boss.hp / hud.boss.maxHp * 100}%` }} /></div>
        <p role="status">{hud.boss.phase === 'enter' ? '巨大な影が、道を塞ぐ。' : hud.boss.phase === 'windup' ? '突進が来る！ 光の帯から離れよう' : hud.boss.phase === 'dash' ? '突進！' : hud.boss.phase === 'recover' ? '隙ができた！ 核を狙おう' : hud.boss.phase === 'defeated' ? '道が開いた！ +2,500' : bossEnraged(hud.boss) ? '攻撃が激しくなった！' : '弾幕をかわし、核を狙おう'}</p>
      </aside>}
    </>}

    {showTutorial && hud.phase === 'playing' && <aside className="time-flight-cannon-tutorial" aria-labelledby="time-flight-cannon-guide" role="status">
      <span>最初に、ひと撃ち。</span>
      <h2 id="time-flight-cannon-guide">時空砲を放ってみよう！</h2>
      <p>龍気が100%になったら、右下のボタンをタップ。<br />敵と敵弾を一気に吹き飛ばせるよ！</p>
      <small>PCではスペースキーでも発射できます。</small>
      <b aria-hidden="true">↓</b>
    </aside>}

    <footer className="time-flight-footer">{ready && <div className="time-flight-status"><i /><span>大行列ドラゴン / 時の回廊へ</span><small>3人の仲間と、未来へ。</small></div>}
      {ready ? <div className="time-flight-infinity"><span>時の回廊</span><b>∞</b></div> : <button type="button" className="time-flight-breath" data-tutorial={showTutorial && hud.phase === 'playing'} aria-describedby={showTutorial ? 'time-flight-cannon-guide' : undefined} disabled={hud.fallTime !== null || hud.story === 'utsuro' || hud.energy < 100 || hud.phase !== 'playing'} onClick={breath} style={{ '--charge': `${hud.energy}%` } as CSSProperties} aria-label={`時空砲${hud.fallTime !== null ? ' 使用不可' : hud.story === 'utsuro' ? ' 会話中' : hud.energy >= 100 ? ' 発動可能' : ` 充填中 ${Math.floor(hud.energy)}パーセント`}`}>
        <span className="time-flight-breath-symbol" aria-hidden="true">✧</span><span><small>龍気 {Math.floor(hud.energy)}%</small><strong>時空砲</strong></span><kbd>{hud.energy >= 100 ? 'SPACE' : '充填中'}</kbd></button>}
    </footer>

    {hud.fallTime !== null && !cinematic && <div className="time-flight-fall">
      {hud.fallTime > .5 && hud.fallTime < 3.5 && <p>倒した……？</p>}
      {hud.fallTime > 2.5 + UTSURO_COUNTERATTACK_DELAY && hud.fallTime < 5 + UTSURO_COUNTERATTACK_DELAY && <p>みんな、つかまって！</p>}
    </div>}
    {overlay && <div className="time-flight-overlay"><section className="time-flight-result" aria-labelledby="time-flight-result-title"><span className="time-flight-kicker">{hud.phase === 'paused' ? 'TAKE A BREATH' : 'FLIGHT RECORD'}</span><h2 id="time-flight-result-title">{hud.phase === 'paused' ? '時を、ひと休み。' : 'また、その先へ。'}</h2>
      <p>{hud.phase === 'paused' ? '準備ができたら、ふたたび時の回廊へ。' : 'この飛行で刻んだ記録。何度でも挑戦しよう。'}</p>
      <div className="time-flight-records"><div><span>飛行距離</span><strong>{number(hud.distance)}<small> m</small></strong>{hud.bossDefeated && !hud.utsuroMet && <small>ウツロまで {number(Math.max(0, TIME_HOLE_UTSURO_DISTANCE - hud.distance))}m</small>}</div><div><span>スコア</span><strong>{number(hud.score)}</strong></div><div><span>撃破数</span><strong>{hud.kills}</strong></div></div>
      <button ref={primary} type="button" className="time-flight-launch" onClick={hud.phase === 'paused' ? pause : start}>{hud.phase === 'paused' ? '飛行をつづける' : hud.utsuro ? 'ウツロ戦から再挑戦' : hud.bossDefeated ? '中ボス撃破後から再挑戦' : hud.boss && !hud.bossDefeated ? '中ボスから再挑戦' : 'もう一度、飛び込む'}<span aria-hidden="true">↗</span></button>
      <button type="button" className="time-flight-return" onClick={leave}>{exitLabel}</button>
    </section></div>}
    <span className="time-flight-sr" role="status" aria-live="polite">{launching ? 'タイムホールへ突入中' : hud.phase === 'over' ? `飛行終了。スコア${hud.score}。飛行距離${Math.floor(hud.distance)}メートル。` : hud.phase === 'paused' ? '一時停止中' : hud.phase === 'playing' ? '飛行中。矢印キーまたはWASDで移動、スペースで時空砲、PまたはEscapeで一時停止。' : '飛行開始ボタンで出発します。'}</span>
    </div>
    {cinematic && <SubspaceCinematic battleFollows={!!onBattleReady} game={hud} clock={game} director={director} audio={audio} soundOn={soundOn} reduced={reduced.current}
      onPause={pause} onSound={toggleSound} onContinue={() => {
        if (game.current.phase !== 'playing') return
        director.current.next(); setHud({ ...game.current })
      }}
      onSkip={() => seekFilm(SUBSPACE_END)} onReplay={() => seekFilm(0)} onExit={leave} exitLabel={exitLabel} />}
    {battleHandoff && <div className="time-flight-battle-handoff" aria-hidden="true" style={{ '--handoff-duration': `${BATTLE_HANDOFF_MS}ms` } as CSSProperties} />}
  </Surface>
}
