import {
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react"
import {
  emergingTalisman,
  FESTIVAL_MEMORY,
  fireworkLaunches,
  sealFits,
  shotTarget,
  TALISMAN_READY_MS,
  type FestivalMemoryKind,
} from "./festivalMemoryRules"
import drawFestivalMemory, {
  type FestivalState,
} from "./festivalMemoryRenderer"
import type { Point } from "./utsuroSecondRules"
import type { UtsuroFinaleSound } from "./utsuroFinaleSequence"
import "./utsuroSecondBattle.css"
import { MemoryMonitorReady } from "./memoryMonitorContext"

type Props = {
  kind: FestivalMemoryKind
  onDone: (success: boolean) => void
  onSound?: (cue: UtsuroFinaleSound) => void
}
export default function FestivalMemoryGame({ kind, onDone, onSound }: Props) {
  const info = FESTIVAL_MEMORY[kind],
    canvas = useRef<HTMLCanvasElement>(null),
    surface = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onDone, onSound })
  callbacks.current = { onDone, onSound }
  const state = useRef<FestivalState>({
    time: 0,
    started: false,
    result: null,
    resultTime: 0,
    progress: 0,
    attempts: 0,
    hits: [],
    actions: [],
    point: kind === "shrine" ? emergingTalisman(0) : { x: 500, y: 300 },
    dragging: false,
    pointer: -1,
    spawnTime: 0,
    lastAction: -1000,
    feedback: "",
  })
  const [started, setStarted] = useState(false),
    [result, setResult] = useState<boolean | null>(null),
    [seconds, setSeconds] = useState<number>(info.seconds)
  const [status, setStatus] = useState({
      progress: 0,
      attempts: 0,
      feedback: "",
    }),
    done = useRef(false)
  const monitorReady = useContext(MemoryMonitorReady)
  useEffect(() => {
    if (monitorReady) { state.current.started = true; setStarted(true) }
  }, [monitorReady])
  const publish = () => {
    const s = state.current
    setStatus({
      progress: s.progress,
      attempts: s.attempts,
      feedback: s.feedback,
    })
  }
  const settle = (success: boolean) => {
    const s = state.current
    if (s.result !== null || !s.started) return
    s.result = success
    s.resultTime = s.time
    s.dragging = false
    setResult(success)
    if (kind !== "fireworks" || !success)
      callbacks.current.onSound?.(success ? "utsuro-awaken" : "utsuro-break")
  }
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!,
      preference = matchMedia("(prefers-reduced-motion: reduce)")
    const sounded = new Set<number>()
    let raf = 0,
      last: number | null = null,
      lastDraw = -Infinity,
      wasVisible = false,
      lastSeconds = -1
    const visibility = () => {
      last = null
      wasVisible = false
    }
    const draw = (now: number) => {
      const visible = !document.hidden,
        dt =
          last !== null && visible && wasVisible
            ? Math.min(50, Math.max(0, now - last))
            : 0
      last = now
      wasVisible = visible
      const s = state.current
      if (s.started) s.time += dt
      if (s.started && s.result === null) {
        const remaining = Math.max(
          0,
          Math.ceil((info.seconds * 1000 - s.time) / 1000),
        )
        if (remaining !== lastSeconds) {
          lastSeconds = remaining
          setSeconds(remaining)
        }
        if (!remaining) settle(false)
      }
      if (
        kind === "shrine" &&
        !s.dragging &&
        s.progress < 3 &&
        s.result === null &&
        s.time - s.spawnTime <= TALISMAN_READY_MS
      )
        s.point = emergingTalisman(s.time - s.spawnTime)
      if (kind === "fireworks")
        s.actions.forEach((a, i) => {
          if (a.hit && s.time - a.time >= 850 && !sounded.has(i)) {
            sounded.add(i)
            callbacks.current.onSound?.("utsuro-shatter")
          }
        })
      if (
        s.result !== null &&
        visible && !done.current &&
        s.time - s.resultTime >= info.resultMs
      ) {
        done.current = true
        callbacks.current.onDone(s.result)
        return
      }
      if (visible && now - lastDraw >= 30) {
        drawFestivalMemory(ctx, kind, s, preference.matches)
        lastDraw = now
      }
      raf = requestAnimationFrame(draw)
    }
    document.addEventListener("visibilitychange", visibility)
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener("visibilitychange", visibility)
    }
  }, [kind, info])
  const act = (point = state.current.point) => {
    const s = state.current
    if (!s.started || s.result !== null || s.time - s.lastAction < 260) return
    if (kind === "shrine" && s.time - s.spawnTime < TALISMAN_READY_MS) return
    s.lastAction = s.time
    s.attempts++
    let hit = false,
      index = s.progress
    if (kind === "shooting") {
      s.point = point
      index = shotTarget(point, s.time, s.hits)
      hit = index >= 0
      if (hit) {
        s.hits.push(index)
        s.progress++
        s.feedback = `命中！ ${s.progress} / 3 個の的を倒した。`
      } else s.feedback = "惜しい！ 的をよく狙って。"
      callbacks.current.onSound?.("utsuro-break")
    } else if (kind === "fireworks") {
      hit = fireworkLaunches(s.time)
      if (hit) {
        s.progress++
        s.feedback = `点火成功！ ${s.progress} / 3 発が夜空へ。`
        callbacks.current.onSound?.("utsuro-rebuild")
      } else {
        s.feedback = "火種が帯から外れた……。次のタイミングを狙おう。"
        callbacks.current.onSound?.("utsuro-break")
      }
    } else {
      hit = sealFits(point, s.progress)
      if (hit) {
        s.progress++
        s.feedback = `お札を貼った！ ${s.progress} / 3 枚の封印。`
        s.spawnTime = s.time
        callbacks.current.onSound?.("utsuro-rebuild")
      } else {
        s.feedback = "同じ文字の印に貼ろう。お札が手元に戻った。"
        callbacks.current.onSound?.("utsuro-break")
      }
      s.point = emergingTalisman(hit ? 0 : TALISMAN_READY_MS)
    }
    s.actions.push({ time: s.time, point: { ...point }, hit, index })
    publish()
    if (s.progress === 3) settle(true)
    else if (kind === "shrine" ? s.attempts - s.progress >= 3 : s.attempts >= 5)
      settle(false)
  }
  const local = (e: PointerEvent): Point => {
    const r = canvas.current!.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) * 1000) / r.width,
      y: ((e.clientY - r.top) * 700) / r.height,
    }
  }
  const move = (p: Point) => {
    const s = state.current
    if (!s.started || s.result !== null || kind === "fireworks") return
    if (kind === "shrine" && s.time - s.spawnTime < TALISMAN_READY_MS) return
    s.point = {
      x: Math.max(25, Math.min(975, p.x)),
      y: Math.max(30, Math.min(660, p.y)),
    }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const s = state.current
    if (!s.started || s.result !== null || !e.isPrimary || e.button !== 0)
      return
    const p = local(e)
    surface.current?.focus({ preventScroll: true })
    e.preventDefault()
    if (kind === "fireworks") {
      act()
      return
    }
    if (kind === "shooting") {
      act(p)
      return
    }
    if (
      s.dragging ||
      s.time - s.spawnTime < TALISMAN_READY_MS ||
      Math.hypot(p.x - s.point.x, p.y - s.point.y) > 95
    )
      return
    s.dragging = true
    s.pointer = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = state.current
    if (!s.dragging || s.pointer !== e.pointerId) return
    s.dragging = false
    act(local(e))
  }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = state.current
    if (!s.started || s.result !== null) return
    const delta: Record<string, Point> = {
      ArrowLeft: { x: -18, y: 0 },
      ArrowRight: { x: 18, y: 0 },
      ArrowUp: { x: 0, y: -18 },
      ArrowDown: { x: 0, y: 18 },
    }
    if (delta[e.key]) {
      e.preventDefault()
      move({ x: s.point.x + delta[e.key].x, y: s.point.y + delta[e.key].y })
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      if (!e.repeat) act()
    }
  }
  const cancel = () => {
    const s = state.current
    s.dragging = false
    if (kind === "shrine") s.point = emergingTalisman(TALISMAN_READY_MS)
  }
  return (
    <section
      className="memory-game"
      data-game={kind}
      data-result={result === null ? "playing" : result ? "success" : "failure"}
      data-progress={status.progress}
      data-attempts={status.attempts}
    >
      <header>
        <p>{info.instruction}</p>
      </header>
      <div
        ref={surface}
        className="memory-playfield"
        tabIndex={0}
        role="group"
        aria-label={`${info.title}。${info.keyboard}`}
        onPointerDown={down}
        onPointerMove={(e) => {
          if (
            kind === "shooting" ||
            (state.current.dragging && state.current.pointer === e.pointerId)
          )
            move(local(e))
        }}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={key}
      >
        <canvas ref={canvas} width={1000} height={700} aria-hidden="true" />

      </div>
      <footer aria-live="polite">
        {result === null ? (
          <>
            <b>残り {seconds} 秒</b>
            <span>
              {kind === "shooting"
                ? `命中 ${status.progress}/3 · 残弾 ${5 - status.attempts}`
                : kind === "fireworks"
                  ? `打ち上げ ${status.progress}/3 · 残り ${5 - status.attempts} 回`
                  : `お札 ${status.progress}/3 · 貼り間違い ${status.attempts - status.progress}/3`}
            </span>
            {started && kind === "fireworks" && (
              <button onClick={() => act()}>花火を打ち上げる</button>
            )}
            <p className="memory-feedback">
              {status.feedback || info.keyboard}
            </p>
          </>
        ) : (
          <>
            <b>{result ? info.success : "記憶の反撃……味方にダメージ！"}</b>

          </>
        )}
      </footer>
    </section>
  )
}
