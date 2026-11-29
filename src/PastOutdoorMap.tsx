import SmokeEntryTransition, { type SmokeEntry, type SmokeEntryOrigin } from './SmokeEntryTransition'
import SmokePurificationGame from './SmokePurificationGame'
import PastSmokePools from './PastSmokePools'
import { PAST_SMOKES, type PastSmokeId, type SmokeSound } from './pastSmokeRules'
import { pastSmokeClearLines } from './pastSmokeDialogue'
import { purifiedSmokeIds, pastSmokeComplete, clearPastSmoke } from './pastStoryProgress'
import { useReloadState } from './useReloadState'
import PastTimePassage from './PastTimePassage'
import PastTimeHole from './PastTimeHole'
import type { TimeHoleGameProps } from './TimeHoleGame'
import TimeHoleEntryTransition from './TimeHoleEntryTransition'
import { prepareTimeHoleArt } from './timeHoleAssets'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import type { Room } from './App'
import { PAST_STOPS, PAST_DEPARTMENTS, clearPastStop, movePastMap, nextPastStop, pastLockReason, pastMapUnlocked, pastStopVisible, needsPastEntranceGuide, completePastEntranceGuide, pastRoster, completeOniRecruitment, savePastFormation, type PastMapId, type PastProgress, type PastStop } from './pastStoryProgress'
import { PAST_TIME_HOLE_FAREWELL, PAST_DRAGON_GATE_WARNING, PAST_DRAGON_GATE_ARRIVAL, PAST_GATE_RETURN_LINES, PAST_ENTRANCE_LINES, PAST_COUNCIL_APPROACH_LINES, PAST_COUNCIL_RETURN_LINES, PAST_ONI_RECRUITMENT_LINES } from './pastStoryContent'
import { formationUnlocked, type PartyId } from './partyRules'
import PartyFormation from './PartyFormation'
import SaveButton from './SaveButton'
import CompanionRecruitment from './SukettoRecruitment'
import { PARTY_MEMBERS } from './partyMembers'
import type { DialogueLine } from './storyContent'
import PastCouncilJourney from './PastCouncilJourney'
import { departmentReturnLines, departmentNextLines } from './pastDepartmentMapDialogue'
import { pastCorruptionLevel } from './pastStoryProgress'
import type { PastTakoEncounter } from './pastTakoRules'
import { SUMMON_NAMES } from './pastTakoRules'
import './pastOutdoorMap.css'

export interface PastBattleRequest {
  stop: PastStop
  oniJoined: boolean
  recruited?: PartyId[]
  formation?: PartyId[]
  oniRetry?: PastTakoEncounter
  onFinish: (won: boolean, hpRatio: number, oniRetry?: PastTakoEncounter) => void
  onEscape: () => void
}
interface Props {
  party?: { roster: PartyId[]; formation?: PartyId[]; tutorialSeen: boolean; onConfirm: (members: PartyId[]) => void }
  reloadStateEnabled?: boolean
  restoreView?: boolean
  active: boolean
  stampCount: number
  renderStampBook: (close: () => void) => ReactNode
  saveFailed: boolean
  onOpenRecovery?: () => void
  progress: PastProgress
  onProgress: (progress: PastProgress) => void
  renderSmokeAudio?: () => ReactNode
  renderJourneyAudio?: (racing: boolean) => ReactNode
  baseRooms: readonly Room[]
  outdoorLandscape: ReactNode
  renderFacility: (room: Room) => ReactNode
  renderTimeHole: (props: TimeHoleGameProps) => ReactNode
  renderBattle: (request: PastBattleRequest) => ReactNode
  renderDialogue: (lines: DialogueLine[], onDone: () => void) => ReactNode
  onSmokeSound?: (sound: SmokeSound) => void
  onRecruit?: () => void
  developerStopId?: PastStop['id']
  developerStartBattle?: boolean
}
const MAP_NAMES: Record<PastMapId, string> = { outdoor: '1号館屋外', indoor: '1号館1階・エントランス' }
const position = (room: { x: number; y: number; w: number; h: number }): CSSProperties =>
  ({ left: `${room.x}%`, top: `${room.y}%`, width: `${room.w}%`, height: `${room.h}%` })

function MapDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode) }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  const close = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }
  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(onClose, 180)
    return () => window.clearTimeout(timer)
  }, [closing, onClose])
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={`past-journey-dialog${closing ? ' is-closing' : ''}`} aria-labelledby="past-dialog-title" onCancel={event => { event.preventDefault(); close() }}
    onClickCapture={event => { if (closing) { event.preventDefault(); event.stopPropagation() } }}
    onClick={event => { if (event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close() } }}>
    <header><h2 id="past-dialog-title">{title}</h2><button type="button" aria-label="閉じる" onClick={close}>×</button></header>
    {typeof children === 'function' ? children(close) : children}
  </dialog>
}

// 現代編のROOMS・屋外背景・施設の描画をそのまま使い、過去編の挑戦先だけを重ねる。
export default function PastOutdoorMap({ party, reloadStateEnabled = false, restoreView = true, active, stampCount, renderStampBook, saveFailed, onOpenRecovery, progress, onProgress, renderSmokeAudio, renderJourneyAudio, baseRooms, outdoorLandscape, renderFacility, renderBattle, renderTimeHole, renderDialogue, onRecruit, onSmokeSound, developerStopId, developerStartBattle }: Props) {
  const [selected, setSelected] = useReloadState<PastStop | null>(reloadStateEnabled ? 'past.selected' : null, () => developerStartBattle ? null : PAST_STOPS.find(stop => stop.id === developerStopId) ?? null, restoreView)
  const [playing, setPlaying] = useReloadState<PastStop | null>(reloadStateEnabled ? 'past.playing' : null, () => developerStartBattle ? PAST_STOPS.find(stop => stop.id === developerStopId) ?? null : null, restoreView)
  const [oniRetry, setOniRetry] = useReloadState<PastTakoEncounter | undefined>(reloadStateEnabled ? 'past.oniRetry' : null, undefined, restoreView)
  const [result, setResult] = useReloadState<{ stop: PastStop; won: boolean } | null>(reloadStateEnabled ? 'past.result' : null, null, restoreView)
  const [mapTalk, setMapTalk] = useReloadState<{
    lines: DialogueLine[]
    after: { kind: 'result'; stop: PastStop; won: boolean } | { kind: 'destination'; stop: PastStop } | { kind: 'gate-arrival' } | { kind: 'smoke-return' }
  } | null>(reloadStateEnabled ? 'past.mapTalk' : null, null, restoreView)
  const [smokeEntry, setSmokeEntry] = useState<SmokeEntry | null>(null)
  const smokeEntryLock = useRef(false)
  const [smokeGame, setSmokeGame] = useReloadState<PastSmokeId | null>(reloadStateEnabled ? 'past.smokeGame' : null, null, restoreView)
  const purified = purifiedSmokeIds(progress)
  const smokeComplete = pastSmokeComplete(progress)
  const smokeObjective = !progress.cleared.includes('PAST-GATE')
  const [timeHoleEntering, setTimeHoleEntering] = useState(false)
  const [timeHoleReveal, setTimeHoleReveal] = useState(false)
  const [timeHoleReady, setTimeHoleReady] = useState(false)
  const [stampBookOpen, setStampBookOpen] = useReloadState(reloadStateEnabled ? 'past.stampBookOpen' : null, false, restoreView)
  const [formationOpen, setFormationOpen] = useReloadState(reloadStateEnabled ? 'past.formationOpen' : null, false, restoreView)
  const [oniRecruitmentOpen, setOniRecruitmentOpen] = useState(false)
  const [oniRematchTalk, setOniRematchTalk] = useReloadState(reloadStateEnabled ? 'past.oniRematchTalk' : null, false, restoreView)
  const partyButtonRef = useRef<HTMLButtonElement>(null)
  const [gateReturnTalk, setGateReturnTalk] = useReloadState(reloadStateEnabled ? 'past.gateReturnTalk' : null, false, restoreView)
  const [entranceFade, setEntranceFade] = useState<'out' | 'in' | null>(null)
  const entranceJourney = entranceFade !== null
  const [councilApproach, setCouncilApproach] = useReloadState<'travel' | null>(reloadStateEnabled ? 'past.councilApproach' : null, null, restoreView)
  const [councilArrival, setCouncilArrival] = useReloadState(reloadStateEnabled ? 'past.councilArrival' : null, false, restoreView)
  const [zoomOverride, setZoomOverride] = useState<number | 'fit' | null>(null)
  const [fitZoom, setFitZoom] = useState(.9)
  const [compact, setCompact] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const gateRef = useRef<HTMLButtonElement>(null)
  const stairsRef = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const suppressClick = useRef(false)
  const finishing = useRef(false)
  const map = progress.activeMap
  // 祭りの名前は、入り口の実行委員との会話で初めて明かす。
  const festivalName = progress.cleared.includes('PAST-GATE') ? '紫祭' : '過去の文化祭'
  const entranceTalk = active && !entranceJourney && needsPastEntranceGuide(progress)
  const dragonWarning = active && !playing && progress.cleared.includes('PAST-DRAGON') && (!progress.dragonGateReturn || progress.dragonGateReturn === 'warning')
  const timeHoleFarewell = active && progress.timeHoleStage === 'farewell'
  const timeHoleGame = active && progress.timeHoleStage === 'minigame'
  const oniReturnTalk = active && (progress.oniRecruitment === 'conversation' || oniRematchTalk)
  const roster = party?.roster ?? pastRoster(progress)
  const formation = party?.formation ?? progress.formation
  const formationTutorialSeen = party?.tutorialSeen ?? progress.formationTutorialSeen
  const partyUnlocked = formationUnlocked(roster)
  const formationTutorial = active && !oniRecruitmentOpen && partyUnlocked && !formationTutorialSeen
    && !smokeEntry && !smokeGame && !oniReturnTalk && !mapTalk && !selected && !playing && !result && !dragonWarning && !timeHoleFarewell && !timeHoleGame && !gateReturnTalk && !entranceTalk && !councilApproach && !stampBookOpen
  const council = PAST_STOPS.find(stop => stop.id === 'PAST-ONI')!
  const stops = PAST_STOPS.filter(stop => stop.map === map && pastStopVisible(stop.id, progress))
  const replaced = new Set(stops.map(stop => stop.baseId))
  const next = nextPastStop(progress)
  const linkedStop = result?.won && result.stop.id === 'PAST-PUBLICITY' && !progress.cleared.includes('PAST-INTERNAL')
    ? PAST_STOPS.find(stop => stop.id === 'PAST-INTERNAL') : undefined
  const departmentCount = pastCorruptionLevel(progress)
  const mapCleared = stops.filter(stop => progress.cleared.includes(stop.id)).length
  const zoom = typeof zoomOverride === 'number' ? zoomOverride : zoomOverride === 'fit' ? fitZoom : compact ? Math.max(.6, fitZoom) : fitZoom
  // Behind a dialog veil, a conversation or a full-screen scene, the map's endless loops hold still (pastOutdoorMap.css).
  const covered = !!smokeGame || !!playing || timeHoleGame || !!councilApproach || oniRecruitmentOpen || stampBookOpen || formationOpen
    || !!selected || !!result || timeHoleReady || !!mapTalk || dragonWarning || gateReturnTalk || entranceTalk || oniReturnTalk || timeHoleFarewell

  useEffect(() => {
    if (!entranceFade) return
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 550
    const timer = window.setTimeout(() => {
      if (entranceFade === 'out') {
        onProgress(movePastMap(progress, 'indoor'))
        setEntranceFade('in')
      } else setEntranceFade(null)
    }, duration)
    return () => window.clearTimeout(timer)
  }, [entranceFade, onProgress, progress])

  useEffect(() => {
    if (formationTutorial && !formationOpen) partyButtonRef.current?.focus({ preventScroll: true })
  }, [formationTutorial, formationOpen])

  useEffect(() => {
    if (!councilArrival) return
    const timer = window.setTimeout(() => setCouncilArrival(false), 950)
    return () => window.clearTimeout(timer)
  }, [councilArrival])

  useEffect(() => {
    if (!active) return
    const target = !smokeComplete || progress.cleared.includes('PAST-GATE') ? titleRef.current : gateRef.current
    target?.focus({ preventScroll: true })
    if (target === gateRef.current) target?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])
  useEffect(() => {
    if (active && map === 'indoor' && !entranceJourney && !entranceTalk && !playing && !councilApproach && progress.cleared.includes('PAST-ENTRANCE') && !progress.cleared.includes('PAST-ONI')) {
      stairsRef.current?.focus({ preventScroll: true })
      stairsRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }, [active, map, entranceJourney, entranceTalk, playing, councilApproach])
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const resize = () => {
      setCompact(viewport.clientWidth < 768)
      setFitZoom(Math.max(.25, Math.min(1, (viewport.clientWidth - 32) / 1200, (viewport.clientHeight - 32) / 735)))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport) {
      const canvas = viewport.querySelector<HTMLElement>('.past-journey-canvas')
      const targetId = next?.id ?? (progress.dragonGateReturn === 'arrived' ? 'PAST-GATE' : undefined)
      const smokeTarget = !smokeComplete && map === 'outdoor' ? PAST_SMOKES.find(smoke => !purified.includes(smoke.id)) : undefined
      const target = smokeTarget ? { ...smokeTarget, w: 0, h: 0 } : PAST_STOPS.find(stop => stop.id === targetId && stop.map === map)
      viewport.scrollLeft = canvas && target
        ? Math.max(0, canvas.offsetLeft + (target.x + target.w / 2) / 100 * canvas.offsetWidth - viewport.clientWidth / 2)
        : Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2)
      viewport.scrollTop = canvas && target
        ? Math.max(0, canvas.offsetTop + (target.y + target.h / 2) / 100 * canvas.offsetHeight - viewport.clientHeight / 2)
        : 0
    }
  }, [map, zoom, next?.id, progress.dragonGateReturn, purified.length])

  useEffect(() => {
    // A saved victory resumes with its conversation instead of replaying the trial.
    if (smokeGame && purifiedSmokeIds(progress).includes(smokeGame)) exitSmoke()
  }, [])
  useEffect(() => {
    if (playing && pastLockReason(playing.id, progress)) setPlaying(null)
  }, [playing, smokeComplete])
  // The final chapter's art is prepared from the dragon's unlock without pausing, so the whole dragon battle lies before the time hole.
  const timeHoleArtWanted = !pastLockReason('PAST-DRAGON', progress) && progress.timeHoleStage !== 'minigame'
  useEffect(() => {
    if (timeHoleArtWanted) void prepareTimeHoleArt().catch(() => {})
  }, [timeHoleArtWanted])
  const openSmoke = (id: PastSmokeId, origin: SmokeEntryOrigin) => {
    if (!active || smokeEntryLock.current || smokeGame || map !== 'outdoor' || purified.includes(id) || playing || mapTalk || formationTutorial) return
    smokeEntryLock.current = true
    setSelected(null); setResult(null); setSmokeEntry({ id, origin, stage: 'cover' })
    onSmokeSound?.('sweep')
  }
  const exitSmoke = () => {
    setSmokeEntry(null); smokeEntryLock.current = false
    setSmokeGame(null)
    if (smokeGame && purified.includes(smokeGame)) {
      setMapTalk({
        lines: pastSmokeClearLines(smokeGame, purified.length),
        after: smokeComplete
          ? { kind: 'destination', stop: PAST_STOPS.find(stop => stop.id === 'PAST-GATE')! }
          : { kind: 'smoke-return' },
      })
    } else requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
  }
  const switchMap = (destination: PastMapId) => {
    if (!active || smokeEntry || smokeGame || playing || timeHoleFarewell || timeHoleGame || dragonWarning || gateReturnTalk || entranceTalk || oniReturnTalk || formationTutorial || councilApproach || entranceJourney || !pastMapUnlocked(destination, progress)) return
    setSelected(null)
    if (destination !== map && needsPastEntranceGuide(movePastMap(progress, destination))) {
      setEntranceFade('out')
      return
    }
    onProgress(movePastMap(progress, destination))
  }
  const startBattle = (stop: PastStop) => {
    if (!active || smokeEntry || smokeGame || playing || timeHoleFarewell || timeHoleGame || dragonWarning || gateReturnTalk || entranceTalk || oniReturnTalk || formationTutorial || entranceJourney || stop.map !== map || !pastStopVisible(stop.id, progress) || pastLockReason(stop.id, progress)) return
    setSelected(null)
    setResult(null)
    finishing.current = false
    setPlaying(stop)
  }
  const finishBattle = (won: boolean, retry?: PastTakoEncounter) => {
    if (!playing || finishing.current) return
    finishing.current = true
    if (playing.id === 'PAST-ONI') setOniRetry(won ? undefined : retry)
    const updatedProgress = won ? clearPastStop(progress, playing.id) : progress
    if (won) onProgress(updatedProgress)
    const firstGateClear = won && playing.id === 'PAST-GATE' && !progress.cleared.includes('PAST-GATE')
    const firstOniClear = won && playing.id === 'PAST-ONI' && !progress.cleared.includes('PAST-ONI')
    setResult(firstGateClear || won && playing.id === 'PAST-ONI' ? null : { stop: playing, won })
    if (PAST_DEPARTMENTS.includes(playing.id)) {
      setResult(null)
      setMapTalk({
        lines: departmentReturnLines(playing, won, pastCorruptionLevel(updatedProgress)),
        after: { kind: 'result', stop: playing, won },
      })
    }
    if (won && playing.id === 'PAST-DRAGON') setResult(null)
    if (won && playing.id === 'PAST-HQ' && needsPastEntranceGuide(movePastMap(updatedProgress, 'indoor'))) {
      setResult(null)
      setEntranceFade('out')
    }
    setOniRematchTalk(won && playing.id === 'PAST-ONI' && !firstOniClear)
    setGateReturnTalk(firstGateClear)
    setPlaying(null)
  }
  const visitStop = (stop: PastStop) => {
    if (!active || smokeEntry || smokeGame || playing || timeHoleFarewell || timeHoleGame || dragonWarning || gateReturnTalk || entranceTalk || oniReturnTalk || formationTutorial || councilApproach || entranceJourney || !pastMapUnlocked(stop.map, progress)) return
    setSelected(null)
    if (stop.map !== map) {
      const destination = movePastMap(progress, stop.map)
      if (needsPastEntranceGuide(destination)) {
        setEntranceFade('out')
        return
      }
      onProgress(destination)
    }
    if (stop.id === 'PAST-GATE' && progress.cleared.includes('PAST-DRAGON') && progress.dragonGateReturn === 'gate') {
      setMapTalk({ lines: PAST_DRAGON_GATE_ARRIVAL, after: { kind: 'gate-arrival' } })
      return
    }
    if (stop.id === 'PAST-GATE' && progress.dragonGateReturn === 'arrived') { setTimeHoleReady(true); return }
    if (stop.id === 'PAST-ONI' && !pastLockReason(stop.id, progress)) setCouncilApproach('travel')
    else setSelected(stop)
  }

  const panStart = (event: PointerEvent<HTMLDivElement>) => {
    suppressClick.current = false
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    drag.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }
  }
  const panMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y
    if (Math.abs(dx) + Math.abs(dy) < 6 && !suppressClick.current) return
    suppressClick.current = true
    event.currentTarget.scrollLeft = drag.current.left - dx
    event.currentTarget.scrollTop = drag.current.top - dy
  }

  return <main className="past-journey" data-corruption={departmentCount} inert={!active} aria-label={`過去編・${festivalName}の会場マップ`}
    onKeyDown={event => { if (formationTutorial && !formationOpen && event.key === 'Tab') { event.preventDefault(); partyButtonRef.current?.focus() } }}>
    <div className="past-journey-world" data-covered={covered || undefined} inert={!!smokeEntry || !!smokeGame || timeHoleFarewell || timeHoleGame || dragonWarning || !!mapTalk || !!playing || gateReturnTalk || entranceTalk || oniReturnTalk || !!councilApproach || entranceJourney} aria-hidden={!!smokeEntry || !!smokeGame || timeHoleFarewell || timeHoleGame || dragonWarning || !!mapTalk || gateReturnTalk || entranceTalk || oniReturnTalk || !!councilApproach || entranceJourney}>
      <header className={`past-journey-header ${formationTutorial ? 'is-party-tutorial' : ''}`}>
        <div className="past-journey-brand" inert={formationTutorial}><h1 ref={titleRef} tabIndex={-1}>{festivalName}</h1><span>2002年・過去編</span></div>
        <div className="past-journey-stats">
          {onOpenRecovery && <SaveButton onClick={onOpenRecovery} disabled={formationTutorial} />}
          <span>この会場 <strong>{mapCleared}/{stops.length}</strong></span>
          {partyUnlocked && <button type="button" ref={partyButtonRef} className={`party-map-button ${formationTutorial && !formationOpen ? 'is-new past-tutorial-target' : ''}`}
            aria-haspopup="dialog" aria-describedby={formationTutorial ? 'party-map-instructions' : undefined} onClick={() => setFormationOpen(true)}>
            <span aria-hidden="true">👥 </span>メンバー編成{formationTutorial && ' NEW'}
          </button>}
          <button type="button" disabled={formationTutorial} onClick={() => setStampBookOpen(true)}>🏆 {stampCount} <span>スタンプ帳</span></button>
        </div>
        <nav aria-label="過去編の会場を選択" className="past-journey-switcher" inert={formationTutorial}>
          {(['outdoor', 'indoor'] as const).map(id => <button type="button" key={id} aria-pressed={map === id} disabled={!pastMapUnlocked(id, progress)}
            onClick={() => switchMap(id)}>{MAP_NAMES[id]}{!pastMapUnlocked(id, progress) && ' 🔒'}</button>)}
        </nav>
        {formationTutorial && <section className="party-map-guide" id="party-map-instructions" aria-live="polite">
          <strong>👆 仲間が4人以上に！ まずはメンバー編成</strong>
          <p>戦闘に出る3人を選べるようになったよ。「メンバー編成」で交代のしかたを見てみよう。今の編成のまま進んでも大丈夫！</p>
        </section>}
      </header>
      {saveFailed && <p role="alert" className="past-journey-save">進行を保存できません。閉じる前に「セーブ」からコードを発行し、保管してください。</p>}
      <div className="past-journey-map-area" inert={formationTutorial}>
        <div ref={viewportRef} className="past-journey-viewport" onPointerDown={panStart} onPointerMove={panMove}
          onPointerUp={() => { drag.current = null }} onPointerLeave={() => { drag.current = null }}
          onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false } }}>
          <div key={map} className={`past-journey-canvas past-journey-canvas--${map}`} style={{ width: 1200 * zoom, height: 735 * zoom }}>
            <div className="past-journey-border" />
            <div className="past-journey-map-title">{MAP_NAMES[map]}</div>
            <div className="past-journey-map-subtitle">{map === 'outdoor' ? `模擬店エリア（${festivalName}・準備期間）` : `エントランス・学友会室への階段（${festivalName}）`}</div>
            <div className="past-journey-base">
              {map === 'outdoor' && outdoorLandscape}
              {baseRooms.filter(room => room.map === map && !replaced.has(room.id)).map(room => {
                if (room.role === 'zone') return <div key={room.id} className={`past-journey-zone${room.id === 'NOENTRY' ? ' past-journey-zone--closed' : ''}`} style={position(room)}>{room.name}</div>
                if (room.role === 'facility' && (map === 'indoor' || room.fac === 'foodspace')) return <div key={room.id} className="past-journey-facility" style={position(room)}>{renderFacility(room.id === 'R-kaigi1' ? { ...room, name: `${festivalName}実行委員会` } : room)}</div>
                return <div key={room.id} className="past-journey-empty-booth" aria-hidden="true" style={position(room)} />
              })}
            </div>
            <div className="past-journey-corruption" aria-hidden="true" />
            {map === 'outdoor' && smokeObjective && <PastSmokePools cleared={purified} onSelect={openSmoke} />}
            {map === 'outdoor' && progress.cleared.includes('PAST-DRAGON') && progress.dragonGateReturn === 'arrived' && <PastTimeHole onEnter={() => setTimeHoleReady(true)} />}
            {stops.map(stop => {
              const cleared = progress.cleared.includes(stop.id)
              const locked = !!pastLockReason(stop.id, progress)
              return <button type="button" key={stop.id} className={`past-journey-stop ${stop.id === 'PAST-GATE' ? 'past-journey-stop--gate' : ''} ${cleared ? 'is-cleared' : locked ? 'is-locked' : 'is-available'}`}
                ref={stop.id === 'PAST-GATE' ? gateRef : stop.id === 'PAST-ONI' ? stairsRef : undefined} data-stop-id={stop.id} style={position(stop)} aria-label={stop.id === 'PAST-ONI' ? '学友会室へ向かう' : `${stop.name} ${cleared ? 'クリア済み' : locked ? '未解放' : '挑戦可能'}`} onClick={() => visitStop(stop)}>
                {((!cleared && !locked) || stop.id === 'PAST-GATE' && progress.dragonGateReturn === 'gate') && <span className="past-stop-glow pulse-ring" aria-hidden="true" />}
                {stop.id === 'PAST-GATE' && smokeObjective && <span className="past-smoke-gate-label">{smokeComplete ? '道が開いた！' : '黒煙が道をふさいでいる'}</span>}
                {stop.id === 'PAST-GATE' && progress.dragonGateReturn === 'gate' && <span className="past-dragon-gate-target">門へ戻ろう</span>}
                <span className="past-journey-stop-status">{cleared ? '✓' : locked ? '🔒' : stop.id === 'PAST-ONI' ? '↗' : '⚔'}</span>
                {stop.id === 'PAST-ONI' ? <><svg className="past-council-stairs-icon" viewBox="0 0 40 32" aria-hidden="true"><path d="M3 29H11V23H19V17H27V11H35V4" /></svg><strong>学友会室へ<br />向かう</strong></> : <><span className="past-journey-stop-icon" aria-hidden="true">{stop.icon}</span><strong>{stop.name}</strong></>}
              </button>
            })}
            {map === 'outdoor' && progress.cleared.includes('PAST-HQ') && <button type="button" className="past-journey-indoor-door" onClick={() => switchMap('indoor')}>🚪 1号館エントランスへ →</button>}
          </div>
        </div>
        <div className="past-journey-zoom">
          <button type="button" onClick={() => setZoomOverride('fit')}>全体</button><output aria-label="マップの倍率">{Math.round(zoom * 100)}%</output>
          <button type="button" aria-label="マップを拡大" disabled={zoom >= 1.6} onClick={() => setZoomOverride(Math.min(1.6, zoom + .15))}>＋</button>
          <button type="button" aria-label="マップを縮小" disabled={zoom <= .25} onClick={() => setZoomOverride(Math.max(.25, zoom - .15))}>−</button>
        </div>
      </div>
    </div>
    {active && smokeGame && <SmokePurificationGame key={smokeGame} id={smokeGame} clearedCount={purified.filter(id => id !== smokeGame).length}
      entry={smokeEntry?.stage === 'reveal' ? smokeEntry : undefined} onEntryDone={() => { setSmokeEntry(null); smokeEntryLock.current = false }}
      onClear={() => onProgress(clearPastSmoke(progress, smokeGame))} onExit={exitSmoke} onSound={onSmokeSound} audioControl={renderSmokeAudio?.()} />}
    {active && smokeEntry?.stage === 'cover' && <SmokeEntryTransition entry={smokeEntry} onCovered={() => {
      setSmokeGame(smokeEntry.id)
      setSmokeEntry({ ...smokeEntry, stage: 'reveal' })
    }} />}
    {formationTutorial && <div className="party-tutorial-curtain" aria-hidden="true" />}
    {formationOpen && <PartyFormation roster={roster} formation={formation} tutorial={!formationTutorialSeen}
      onConfirm={members => party ? party.onConfirm(members) : onProgress(savePastFormation(progress, members))}
      onClose={() => {
        setFormationOpen(false)
        requestAnimationFrame(() => partyButtonRef.current?.focus({ preventScroll: true }))
      }} />}
    {oniReturnTalk && <div key="oni-recruitment" className="past-map-conversation">{renderDialogue(oniRematchTalk ? [{ speaker: 'oni', text: 'お見事です。皆さまのお力、確かに拝見いたしました。\nエントランスでひと息ついたら、また共に参りましょう。' }] : PAST_ONI_RECRUITMENT_LINES, () => {
      if (oniRematchTalk) { setOniRematchTalk(false); titleRef.current?.focus({ preventScroll: true }); return }
      onProgress(completeOniRecruitment(progress))
      setOniRecruitmentOpen(true)
      onRecruit?.()
    })}</div>}
    {active && oniRecruitmentOpen && <CompanionRecruitment companionId="PAST-ONI"
      party={roster.filter(id => id !== 'PAST-ONI')} onContinue={() => {
      setOniRecruitmentOpen(false)
    }} />}
    {timeHoleFarewell && <>
      <PastTimePassage />
      <div className="past-map-conversation">{renderDialogue(PAST_TIME_HOLE_FAREWELL, () => {
        onProgress({ ...progress, timeHoleStage: 'ready' }); setTimeHoleReady(true)
      })}</div>
    </>}
    {timeHoleReady && !timeHoleGame && <MapDialog title="準備はいいですか？" onClose={() => setTimeHoleReady(false)}>
      {close => <div className="past-journey-details"><p>ウツロを倒し、未来へ帰るためにタイムホールへ進みます。</p>
        <button type="button" className="past-journey-primary" onClick={() => { setTimeHoleReady(false); setTimeHoleEntering(true) }}>はい</button>
        <button type="button" className="past-journey-secondary" onClick={close}>いいえ</button>
      </div>}
    </MapDialog>}
    {timeHoleEntering && <TimeHoleEntryTransition onDone={() => {
      setTimeHoleEntering(false)
      setTimeHoleReveal(true)
      onProgress({ ...progress, timeHoleStage: 'minigame' })
    }} />}
    {timeHoleGame && renderTimeHole({ entryTransition: timeHoleReveal, onExit: () => { setTimeHoleReveal(false); onProgress({ ...progress, timeHoleStage: 'ready' }) } })}
    {dragonWarning && <div className="past-map-conversation">{renderDialogue(PAST_DRAGON_GATE_WARNING, () => {
      onProgress({ ...movePastMap(progress, 'outdoor'), dragonGateReturn: 'gate' })
      requestAnimationFrame(() => { gateRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); gateRef.current?.focus({ preventScroll: true }) })
    })}</div>}
    {gateReturnTalk && <div key="gate-return" className="past-map-conversation">{renderDialogue(PAST_GATE_RETURN_LINES, () => { setGateReturnTalk(false); titleRef.current?.focus({ preventScroll: true }) })}</div>}
    {entranceTalk && <div key="entrance" className="past-map-conversation">{renderDialogue(PAST_ENTRANCE_LINES, () => {
      onProgress(completePastEntranceGuide(progress))
      if (!progress.cleared.includes('PAST-ENTRANCE')) {
        setSelected(null)
        setResult(null)
        finishing.current = false
        setPlaying(PAST_STOPS.find(stop => stop.id === 'PAST-ENTRANCE')!)
      }
    })}</div>}
    {entranceJourney && <div className={`past-entrance-fade past-entrance-fade--${entranceFade}`} role="status">
      <span className="sr-only">エントランスへ移動しています</span>
    </div>}
    {councilApproach === 'travel' && <PastCouncilJourney renderDialogue={renderDialogue} renderAudio={renderJourneyAudio}
      introLines={progress.cleared.includes('PAST-ONI') ? PAST_COUNCIL_RETURN_LINES : PAST_COUNCIL_APPROACH_LINES}
      onDone={() => { setCouncilArrival(true); setCouncilApproach(null); startBattle(council) }} />}
    {selected && <MapDialog title={selected.name} onClose={() => setSelected(null)}>
      <div className="past-journey-details"><span className="past-journey-location">2002年・{festivalName} ／ {MAP_NAMES[selected.map]}</span>
        <p>{selected.description}</p>
        {pastLockReason(selected.id, progress) ? <p className="past-journey-lock-reason">🔒 {pastLockReason(selected.id, progress)}</p> : <p className="past-journey-battle-note">クイズの答えを、リズムに合わせて選ぼう！</p>}
        <button className="past-journey-primary" type="button" disabled={!!pastLockReason(selected.id, progress)} onClick={() => startBattle(selected)}>
          {pastLockReason(selected.id, progress) ? 'まだ挑戦できません' : progress.cleared.includes(selected.id) ? 'もう一度挑戦する' : '挑戦する'}
        </button>
      </div>
    </MapDialog>}
    {playing && renderBattle({ stop: playing, oniJoined: roster.includes('PAST-ONI'), recruited: roster.filter(id => id !== 'ryu'), formation, oniRetry: playing.id === 'PAST-ONI' ? oniRetry : undefined, onFinish: (won, _hpRatio, retry) => finishBattle(won, retry), onEscape: () => { setPlaying(null) } })}
    {councilArrival && <div className="past-council-afterglow" aria-hidden="true" />}
    {mapTalk && <div key={mapTalk.after.kind} className="past-map-conversation">{renderDialogue(mapTalk.lines, () => {
      const after = mapTalk.after
      setMapTalk(null)
      if (after.kind === 'result') setResult({ stop: after.stop, won: after.won })
      else if (after.kind === 'gate-arrival') { onProgress({ ...progress, dragonGateReturn: 'arrived', timeHoleStage: 'farewell' }); gateRef.current?.focus({ preventScroll: true }) }
      else if (after.kind === 'smoke-return') requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
      else setSelected(after.stop)
    })}</div>}
    {result && <MapDialog title={result.won ? `${result.stop.name} クリア！` : 'もう一度、力を合わせよう'} onClose={() => setResult(null)}>
      {close => <div className="past-journey-details"><p>{result.won ? result.stop.reward : 'まだこの場所はクリアしていません。仲間と挑戦し直そう。'}</p>
        {result.won && departmentCount === 3 && !progress.cleared.includes('PAST-DRAGON') && <p className="past-journey-battle-note">全部門の思いが集まった！エントランスに大行列ドラゴンが現れた。</p>}
        {!result.won && result.stop.id === 'PAST-ONI' && oniRetry && <p>{oniRetry.phase === 'dog' || oniRetry.phase === 'bird' || oniRetry.phase === 'tako' ? SUMMON_NAMES[oniRetry.phase] : '学友会の鬼'}から、仲間のHPを全回復して再挑戦できます。</p>}
        {!result.won && <button type="button" className="past-journey-primary" onClick={() => startBattle(result.stop)}>再挑戦する</button>}
        {linkedStop && <button type="button" className="past-journey-primary" onClick={() => {
          setResult(null)
          onProgress(movePastMap(progress, linkedStop.map))
          setMapTalk({ lines: departmentNextLines(linkedStop), after: { kind: 'destination', stop: linkedStop } })
        }}>次のブースへ ▶</button>}
        <button type="button" className="past-journey-secondary" onClick={close}>マップへ戻る</button>
      </div>}
    </MapDialog>}
    {stampBookOpen && renderStampBook(() => setStampBookOpen(false))}
  </main>
}
