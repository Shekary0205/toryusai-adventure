import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { advanceRunePath, cardSlots, createCardTrick, createStarCatchState, magicShowScore, nextCardAttempt, RESCUE_DURATION, RUNE_ORDER, RUNE_ROUTE, RUNE_POINTS, STAR_SHOW_DURATION, STAR_CATCH_TARGET, starCatchOutcome, type CatchState } from './magicShowRules'
import MagicShowCue, { type MagicCueKind } from './MagicShowCue'
import MagicFinaleEffects from './MagicFinaleEffects'
import { preloadMagicSmoke } from './magicSmokeArt'
import MagicStarCatch from './MagicStarCatch'
import { STORY_DIALOGUES, type DialogueLine } from './storyContent'
import { thumbnailFor } from './thumbnails'
import './magicShow.css'
import './magicStarCatch.css'
import './magicFinale.css'

interface Performer { id?: string; name: string; img?: string; emoji: string }
type Scene = 'stage-arrival' | 'audience-arrival' | 'program-talk' | 'program' | 'opening' | 'cards-ready' | 'cards-deal' | 'cards-watch' | 'cards-shuffle' | 'cards-pick' | 'cards-reveal' | 'cards-complete' | 'cards-talk' | 'stars-reveal' | 'stars-invite' | 'stars-prepare' | 'stars-ready' | 'stars-play' | 'stars-complete' | 'stars-retry' | 'stars-result' | 'runes-talk' | 'runes-reveal' | 'runes-ready' | 'runes-appear' | 'runes-play' | 'runes-complete' | 'portal' | 'runes-success-talk' | 'portal-smoke' | 'incident-talk' | 'incident' | 'rescue-appear' | 'rescue' | 'rescue-talk' | 'rescue-pulse' | 'rescue-help' | 'rescue-seal' | 'finale-talk'
const TIMED = new Set<Scene>(['cards-reveal', 'cards-complete', 'stars-complete', 'stage-arrival', 'audience-arrival', 'opening', 'cards-ready', 'cards-deal', 'cards-watch', 'cards-shuffle', 'stars-reveal', 'stars-prepare', 'runes-reveal', 'runes-appear', 'runes-complete', 'portal', 'portal-smoke', 'rescue-appear', 'rescue', 'rescue-pulse', 'rescue-seal'])
const CUES: Partial<Record<Scene, MagicCueKind>> = { opening: 'opening', 'cards-ready': 'cards', 'cards-deal': 'deal', 'stars-reveal': 'stars', 'stars-invite': 'stars', 'stars-prepare': 'hat', 'stars-ready': 'hat' }
const ACTS = ['瞬間移動のカード', '星降るシルクハット', '思い出の召喚魔法']
const DIALOGUE_BACKDROPS: Partial<Record<Scene, Scene>> = {
  'program-talk': 'program',
  'cards-talk': 'cards-reveal',
  'runes-talk': 'stars-result',
  'runes-success-talk': 'portal',
  'incident-talk': 'incident',
  'rescue-talk': 'rescue',
  'rescue-help': 'rescue',
  'finale-talk': 'rescue-seal',
}

// thumb: only for boxes that stay within 128x128 CSS px (spectators up to 72x60, the procession up to 100x115 at scale 1, rune buttons up to 58x58 at scale 1.12).
function Portrait({ person, className = '', thumb = false }: { person: Performer; className?: string; thumb?: boolean }) {
  return person.img ? <img className={className} src={thumb ? thumbnailFor(person.img) : person.img} alt={person.name} draggable={false} /> : <span className={className} role="img" aria-label={person.name}>{person.emoji}</span>
}

type ShowClock = { time: number; listeners: Set<(time: number) => void> }
const starView = (state: CatchState) => `${state.caught}|${state.score}|${Math.ceil((STAR_SHOW_DURATION - state.elapsed) / 1000)}|${Math.floor(state.elapsed / 6000)}`

// The countdown bar is the only part of the stage that follows every 32ms tick. It shrinks by transform on its own layer
// (magicShow.css), so a tick neither re-renders nor repaints the console; only the whole seconds re-render.
const secondsLeft = (time: number) => Math.max(0, Math.ceil((RESCUE_DURATION - time) / 1000))
function RescueTimer({ clock }: { clock: ShowClock }) {
  const bar = useRef<HTMLSpanElement>(null)
  const [seconds, setSeconds] = useState(() => secondsLeft(clock.time))
  useLayoutEffect(() => {
    const show = (time: number) => {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, 1 - time / RESCUE_DURATION)})`
      setSeconds(secondsLeft(time))
    }
    show(clock.time)
    clock.listeners.add(show)
    return () => { clock.listeners.delete(show) }
  }, [clock])
  return <div className="magic-rescue-time" role="progressbar" aria-label="結界を張る残り時間" aria-valuenow={seconds} aria-valuemin={0} aria-valuemax={18}><span ref={bar} /></div>
}

function Button({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className="magic-primary" onClick={onClick}>{children}<span aria-hidden="true"> →</span></button>
}

export default function MagicShow({ host, audience, allies, paused, onComplete, onSound, renderDialogue, startAtFinale = false }: {
  host: Performer; audience: Performer[]; allies: Performer[]; paused: boolean; startAtFinale?: boolean
  onComplete: (score: number) => void; onSound: (sound: 'hit' | 'wrong' | 'special') => void
  renderDialogue: (lines: DialogueLine[], onDone: () => void) => ReactNode
}) {
  const [scene, setScene] = useState<Scene>(startAtFinale ? 'runes-talk' : 'stage-arrival')
  const [time, setTime] = useState(0)
  const timeRef = useRef(0)
  const [clock] = useState<ShowClock>(() => ({ time: 0, listeners: new Set() }))
  const [selfPaused, setSelfPaused] = useState(false)
  const isPaused = paused || selfPaused
  const isDialogue = scene in DIALOGUE_BACKDROPS
  const stageScene = DIALOGUE_BACKDROPS[scene] ?? scene
  const [round, setRound] = useState(0)
  const [trick, setTrick] = useState(() => createCardTrick(0))
  const [chosen, setChosen] = useState<number | null>(null)
  const [cardWins, setCardWins] = useState(startAtFinale ? 3 : 0)
  // 開発者スキップでは前の２演目をクリア済みにし、通常の採点へ引き継ぐ。
  const [starCatch, setStarCatch] = useState<CatchState>(() => startAtFinale
    ? { ...createStarCatchState(), elapsed: STAR_SHOW_DURATION, caught: STAR_CATCH_TARGET, score: STAR_CATCH_TARGET * 2 }
    : createStarCatchState())
  const [runes, setRunes] = useState<number[]>([])
  const runesRef = useRef<number[]>([])
  const rescueClock = useRef(0)
  const [rescueBeat, setRescueBeat] = useState(0)
  const [rescueOvertime, setRescueOvertime] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [message, setMessage] = useState('')
  const [burst, setBurst] = useState(0)
  const [audienceOffset, setAudienceOffset] = useState(0)
  const draggedRune = useRef(-1)
  const locked = useRef(false)
  const completed = useRef(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onSound, onComplete })
  callbacks.current = { onSound, onComplete }
  const arrivalGap = Math.min(170, 6000 / Math.max(1, audience.length))
  const arrivalDuration = Math.max(3600, (audience.length - 1) * arrivalGap + 2200)
  const cinematicNext: Partial<Record<Scene, { next: Scene; after: number }>> = {
    // Allow the 380ms flip to finish, then hold the revealed cards before celebrating.
    'cards-reveal': chosen === trick.target && round === 2 ? { next: 'cards-complete', after: 1200 } : undefined,
    'cards-complete': { next: 'cards-talk', after: 2800 },
    'stars-complete': { next: 'stars-result', after: 2800 },
    'stage-arrival': { next: 'audience-arrival', after: 3400 },
    'audience-arrival': { next: 'program-talk', after: arrivalDuration },
    opening: { next: 'cards-ready', after: 2800 },
    'cards-deal': { next: 'cards-watch', after: 1600 },
    'stars-reveal': { next: 'stars-invite', after: 3200 },
    'stars-prepare': { next: 'stars-ready', after: 2800 },
    'runes-reveal': { next: 'runes-ready', after: 4400 },
    'runes-appear': { next: 'runes-play', after: 2800 },
    'runes-complete': { next: 'portal', after: 1700 },
    portal: { next: 'runes-success-talk', after: 3200 },
    'portal-smoke': { next: 'incident-talk', after: 3800 },
    'rescue-appear': { next: 'rescue', after: 2800 },
    'rescue-pulse': { next: 'rescue-talk', after: 1700 },
    'rescue-seal': { next: 'finale-talk', after: 3000 },
  }
  const cinematic = cinematicNext[scene]
  // Every time-derived value the show renders or waits for; the 32ms clock only re-renders the show when one changes.
  // Each value counts only in the scenes that show it, so the rescue scenes re-render once a second at most, not every 450-750ms.
  const timeKey = (t: number) => [cinematic ? t >= cinematic.after : '', t >= 1400, t >= 1800, t >= trick.swaps.length * 750 + 500, t >= RESCUE_DURATION, scene === 'cards-shuffle' && Math.floor(t / 750), scene.startsWith('rescue') || Math.floor(t / 6000), scene === 'rescue' && Math.ceil((RESCUE_DURATION - t) / 1000), scene.endsWith('-appear') && RUNE_POINTS.map((_, id) => Number(t < 250 + RUNE_ORDER.indexOf(id) * 450)).join('')].join('|')
  const view = useRef({ key: '', timeKey })
  view.current = { key: timeKey(time), timeKey }
  const showTime = (value: number, force = false) => {
    clock.time = value
    clock.listeners.forEach(listener => listener(value))
    if (force || view.current.timeKey(value) !== view.current.key) setTime(value)
  }

  const go = (next: Scene) => {
    locked.current = false
    if (scene === 'rescue') rescueClock.current = timeRef.current
    timeRef.current = next === 'rescue' ? rescueClock.current : 0
    showTime(timeRef.current, true)
    setMessage('')
    setScene(next)
    if (['cards-complete', 'stars-complete', 'opening', 'stars-reveal', 'stars-prepare', 'runes-reveal', 'runes-complete', 'rescue-pulse', 'rescue-seal'].includes(next)) callbacks.current.onSound('special')
    else if (next === 'cards-deal') callbacks.current.onSound('hit')
    else if (next === 'portal-smoke') callbacks.current.onSound('wrong')
  }
  useEffect(() => { if (!isPaused && !isDialogue) titleRef.current?.focus({ preventScroll: true }) }, [scene, isPaused, isDialogue])
  useEffect(() => {
    const hide = () => { if (document.hidden) setSelfPaused(true) }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  // The procession's small portraits load during the stage summon, so none of them arrives late.
  useEffect(() => { for (const person of audience) if (person.img) new Image().src = thumbnailFor(person.img) }, [audience])
  // The smoke art decodes long before the finale, so the eruption's canvases are painted from its first frame.
  useEffect(() => { preloadMagicSmoke() }, [])
  useEffect(() => {
    if (!TIMED.has(scene) || isPaused) return
    let raf = 0, last = performance.now(), lastPaint = last
    const frame = (now: number) => {
      const delta = Math.min(80, now - last)
      last = now
      timeRef.current += delta
      if (now - lastPaint >= 32) {
        showTime(timeRef.current)
        lastPaint = now
      }
      if (scene === 'cards-ready' && timeRef.current >= 1400) { showTime(1400); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [scene, isPaused])
  useEffect(() => {
    if (isPaused) return
    if (cinematic && time >= cinematic.after) go(cinematic.next)
    if (scene === 'cards-watch' && time >= 1800) go('cards-shuffle')
    if (scene === 'cards-shuffle' && time >= trick.swaps.length * 750 + 500) go('cards-pick')
    if (scene === 'rescue' && time >= RESCUE_DURATION && !rescueOvertime) { setRescueOvertime(true); go('rescue-help') }
  }, [scene, time, starCatch.elapsed, trick.swaps.length, isPaused, cinematic?.after, cinematic?.next, rescueOvertime])

  const pickCard = (id: number) => {
    if (scene !== 'cards-pick' || isPaused || locked.current) return
    locked.current = true
    setChosen(id)
    const correct = id === trick.target
    setCardWins(correct ? round + 1 : 0)
    callbacks.current.onSound(correct ? 'hit' : 'wrong')
    go('cards-reveal')
  }
  const traceRune = (id: number) => {
    if (!['runes-play', 'rescue'].includes(scene) || isPaused || locked.current) return
    if (runesRef.current.includes(id) && !(runesRef.current.length === 5 && id === RUNE_ORDER[0])) return
    const result = advanceRunePath(runesRef.current, id)
    if (!result.accepted) {
      setMistakes(value => value + 1)
      setMessage(runesRef.current.length === 5 ? '最後に１番へ戻って、光の輪を閉じよう！' : '光っている番号から！ 結んだ光は消えないよ。')
      callbacks.current.onSound('wrong')
      return
    }
    const next = result.path
    runesRef.current = next
    setRunes(next)
    setMessage(scene === 'rescue' ? 'リボンの結界が、観客を守った！' : '思い出の光がつながった！')
    setBurst(value => value + 1)
    callbacks.current.onSound(result.complete ? 'special' : 'hit')
    if (result.complete) { locked.current = true; go(scene === 'rescue' ? 'rescue-seal' : 'runes-complete') }
    else if (scene === 'rescue' && (next.length === 2 || next.length === 4)) { setRescueBeat(next.length === 2 ? 0 : 1); go('rescue-pulse') }
  }
  const actions = useRef({ pickCard, traceRune, go })
  actions.current = { pickCard, traceRune, go }
  // Stable handlers keep the memoized star field from re-rendering with the show.
  const trackStars = useCallback((next: CatchState) => setStarCatch(previous => starView(previous) === starView(next) ? previous : next), [])
  const starSound = useCallback((sound: 'hit' | 'wrong' | 'special') => callbacks.current.onSound(sound), [])
  const finishStars = useCallback((result: CatchState) => { setStarCatch(result); actions.current.go(starCatchOutcome(result) === 'cleared' ? 'stars-complete' : 'stars-retry') }, [])
  const shuffleCount = scene === 'cards-shuffle' ? Math.min(trick.swaps.length, Math.floor(time / 750) + 1) : scene === 'cards-pick' || stageScene === 'cards-reveal' ? trick.swaps.length : 0
  const slots = cardSlots(trick.swaps, shuffleCount)
  const slotsRef = useRef(slots)
  slotsRef.current = slots
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (isPaused || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
      const index = Number(event.key) - 1
      if (event.key >= '1' && event.key <= '5') {
        if (scene === 'cards-pick' && index < 3) { event.preventDefault(); actions.current.pickCard(slotsRef.current.indexOf(index)) }
        if (scene === 'runes-play' || scene === 'rescue') { event.preventDefault(); actions.current.traceRune(RUNE_ORDER[index]) }
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [scene, isPaused])

  const act = scene.startsWith('stars') ? 1 : /^(runes|portal|incident|rescue|finale)/.test(scene) ? 2 : 0
  const danger = scene === 'portal-smoke' || /^(incident|rescue|finale)/.test(scene)
  const memorySuccess = stageScene === 'portal'
  // Keep the summoned scenery mounted while smoke covers it, through the host's reaction.
  const memoryVisible = memorySuccess || scene === 'portal-smoke' || stageScene === 'incident'
  const score = magicShowScore(cardWins, starCatch.score, danger ? runes.length : 0, mistakes)
  const stageTitle = scene === 'stage-arrival' ? '教室が、魔法の劇場に。' : scene === 'program' ? '今宵、あなたも魔法使い。' : scene === 'opening' ? 'マジックショー、開幕！' : scene === 'cards-talk' ? '３回連続、大成功！' : memorySuccess ? '思い出の召喚、大成功！' : scene === 'portal-smoke' ? '光の奥から、黒い煙が。' : scene === 'incident' ? '待って。これ、演出じゃない！' : scene === 'rescue-appear' || scene === 'rescue' ? 'リボンで、みんなを守れ！' : scene === 'finale-talk' ? '守った客席。開いてしまった扉。' : ACTS[act]
  const hint = scene === 'cards-watch' ? '金色の星のカードを覚えて！' : scene === 'cards-shuffle' ? '星のカードを、目で追いかけよう。' : scene === 'cards-pick' ? '星はどこ？ カードを１枚選ぼう。' : scene === 'stars-play' ? '大きな帽子を滑らせて、星をキャッチ！ 紫の煙はよけよう。' : scene === 'runes-play' ? (runes.length === 5 ? '最後は１へ。光の輪を閉じて、魔法を完成させよう！' : '光る紋章を１→２→３→４→５→１の順につなごう。') : scene === 'rescue' ? (runes.length === 5 ? 'あとひと結び！ １へ戻って、みんなを包む結界に。' : '１→２→３→４→５→１。みんなの光をつなごう！') : memorySuccess ? '古いパンフレットから、あの日の祭りが蘇った！' : ''
  const audiencePage = (audienceOffset + (danger || scene === 'audience-arrival' ? 0 : Math.floor((scene === 'stars-play' ? starCatch.elapsed : time) / 6000))) % Math.max(1, Math.ceil(audience.length / 8))
  const visibleAudience = audience.slice(audiencePage * 8, audiencePage * 8 + 8)
  const startRunes = (next: 'runes-play' | 'rescue') => { setRunes([]); runesRef.current = []; setBurst(0); draggedRune.current = -1; rescueClock.current = 0; setRescueOvertime(false); go(next === 'runes-play' ? 'runes-appear' : 'rescue-appear') }
  const nextCard = () => {
    const next = nextCardAttempt(round, chosen === trick.target)
    if (next.cleared) { go('cards-complete'); return }
    setRound(next.round); setTrick(createCardTrick(next.round)); setChosen(null); go('cards-watch')
  }
  const cardActive = ['cards-watch', 'cards-shuffle', 'cards-pick', 'cards-reveal'].includes(stageScene)
  const runesAppearing = scene === 'runes-appear' || scene === 'rescue-appear'
  const runeActive = ['runes-appear', 'runes-play', 'runes-complete', 'portal', 'portal-smoke', 'rescue-appear', 'rescue', 'rescue-pulse', 'rescue-seal'].includes(stageScene)
  // 実際に来場したゲストへ順番に出番を渡す。客席にいないキャラは登場させない。
  const speakingGuests = audience.filter(person => person.id)
  const guestLine = (turn: number, text: string, voices: Record<string, string> = {}): DialogueLine[] => {
    const guestId = speakingGuests[turn % speakingGuests.length]?.id
    return guestId ? [{ speaker: 'enemy', guestId, text: voices[guestId] ?? text }] : []
  }
  const dialogueScenes: Partial<Record<Scene, { lines: DialogueLine[]; next?: Scene }>> = {
    'program-talk': { lines: [
      { speaker: 'enemy', text: 'お客様も、助手の皆さんも、準備はよろしいですか？\n３つの魔法の幕が、今、上がります！' },
      ...guestLine(0, '準備できたよ！ さっきは勝負の相手だったけど、今度は客席から応援するね！', {
        A6: 'ほっほっほ。\n後ろの方にも見えるよう、首を低くして応援しましょう。',
        B2: '客席の準備も整いました。今度は勝負の相手ではなく、皆さまの応援役を務めます。',
      }),
      { speaker: 'ryu', text: 'ありがとう！ 勝負したときより、ちょっと緊張するなあ。\nみんなにも楽しんでもらえるように、がんばるね！' },
      ...guestLine(1, '大丈夫、失敗しても拍手するよ！\nさあ、最初の魔法を見せて！', {
        A6: '肩の力を抜いて。驚く準備なら、こちらはもうできておりますよ。',
        B2: 'どうぞ、いつもどおりに。皆さまの挑戦には、私たちが拍手をお送りいたします。',
      }),
    ], next: 'program' },
    'cards-talk': { lines: [
      ...guestLine(2, '３回とも大正解！ 最後の入れ替わり、目で追うだけで精いっぱいだったよ。\nあの星、よく見失わなかったね！', {
        A6: 'ほっほっほ。行列の順番なら見慣れておりますが、あのカードには目を回しました。\n３回とも見抜くとは、お見事！',
        B2: '３回ともお見抜きになるとは、実にお見事です。\n私も、すっかり見入ってしまいました。',
        A4: '見事な守りだ！ あの星を最後まで逃さないとは。\nワッフルガードも、思わず盾を置いて拍手だ！',
        CAT: '星を追いかけて、しっぽまで右へ左へ動いちゃった！\n３回とも当てるなんて、すごいね！',
        SMASH: '３連続クリア、お見事！ 最後の切り返しまで見抜くとは、見事なプレイだ！',
      }),
      { speaker: 'suketto', text: '最後まで星を見失わなかったね！\nねえ、今度はあの星をつかんでみたいな。' },
      ...guestLine(3, 'それ、見たい！ 星をつかまえたら、客席にも見せてね！', {
        A6: '星を手につかむとは、夢がありますな。ぜひ、こちらにも見せてください。',
        B2: '星をつかまえる魔法ですか。客席からも、ぜひ拝見したいものです。',
        A7: 'おお、星をつかむのか！ このタコシェルにも乗るかな？\n……まずは帽子で見せてもらおう！',
        PHOTO: '本物の星をつかまえる瞬間！ カメラを構えて待ってるね！',
      }),
      { speaker: 'enemy', text: 'それなら次は、このシルクハットを。\n空っぽの帽子に、夜空いっぱいの星を降らせてみせましょう！' },
    ], next: 'stars-reveal' },
    'runes-talk': { lines: [
      { speaker: 'ryu', text: '帽子いっぱいの星！ きらきらで、まだ手がふわふわするよ。\n……あれ？ 舞台の灯りが変わってきた。' },
      ...guestLine(4, 'こっちの席まで、星の光が届いたよ！\n次はどんな景色になるんだろう？', {
        A6: '客席まで星明かりでいっぱいでしたな。\nさて、最後はどんな景色に出会えるのでしょう。',
        B2: '客席まで、見事な星明かりでした。\n最後の演目も、楽しみにしております。',
        A1: '提灯にも負けない、あったかい光だったよ！\n次の魔法も、明るく見守るね。',
        ATELIER: 'この星空、絵に残したいな。\n最後の景色も、しっかり目に焼きつけておこう！',
      }),
      { speaker: 'enemy', text: '皆さま、たくさんの拍手をありがとうございます。\nいよいよ、今夜のグランドフィナーレです！' },
      { speaker: 'enemy', text: '最後にお見せするのは、物を消す魔法でも、星を降らせる魔法でもありません。\nこれから、この舞台に「過去の思い出」を蘇らせます！', emphasis: '過去の思い出' },
      { speaker: 'suketto', text: '思い出が、目の前に？\n昔のお祭りを、みんなで見られるってこと？' },
      ...guestLine(5, '昔のお祭りにも、こんなふうに屋台が並んでいたのかな？\nどんな声で呼び込みをしていたのか、聞いてみたい！', {
        A6: '昔のお祭りにも、長い行列はあったのでしょうか。\nどんな出会いを待っていたのか、気になりますな。',
        B2: '昔の文化祭を、皆さまと一緒に拝見できるのですね。\nどのような賑わいだったのでしょう。',
        CRAFT: '昔の人は、どんな飾りを作っていたのでしょう。\n手づくりの工夫も、見つけられるといいですね。',
      }),
      { speaker: 'enemy', text: 'その鍵が、この古いパンフレット。\n2002年に開かれた文化祭のものです。あの日の笑い声、屋台の灯り、胸の高鳴りが、ここに眠っています。' },
      { speaker: 'ryu', text: '僕たちの知らない、昔の文化祭の思い出だ！\nみんな、一緒に見届けよう！' },
      { speaker: 'enemy', text: '５つの光を順につないで、最後に最初の光へ戻ってください。\n輪が閉じたその時、時を越える魔法が完成します。' },
      { speaker: 'ellie', text: '（2002年。……リボンの結び目は、そのままで。\n何が見えても、みんなの手を離さないでね。）' },
      { speaker: 'enemy', text: 'お客様の拍手と、助手たちの光をひとつに！\nさあ、過去の思い出よ――今、この舞台に蘇れ！', emphasis: '過去の思い出' },
    ], next: 'runes-reveal' },
    'runes-success-talk': { lines: [
      { speaker: 'enemy', text: 'ご覧ください！ あの日のお祭りが、光の中に蘇りました！\n思い出の召喚魔法、大成功です！' },
      { speaker: 'ryu', text: 'わあっ、屋台の灯りに、楽しそうに歩く人たち……！\n本当に見えるよ！ 僕たちの魔法で、昔のお祭りが現れたんだ！' },
      ...guestLine(6, 'すごい、本当に昔のお祭りだ！\nこんな景色まで見せてくれるなんて、大成功だね！', {
        A6: 'ほっほっほ、昔のお祭りも大賑わいですな。\n時を越える魔法とは、お見事！ 大きな拍手をお送りしましょう。',
        B2: 'あの日の賑わいまで伝わってくるようです。\n素晴らしいフィナーレに、心から拍手をお送りいたします。',
      }),
      { speaker: 'suketto', text: 'やったね！ みんなでつないだ光が、こんな景色になるなんて！\nもう少し、見ていたいな。' },
      { speaker: 'enemy', text: 'ありがとうございます、皆さま！\nどうぞ、あの日の賑わいを心ゆくまでお楽しみください。' },
    ], next: 'portal-smoke' },
    'incident-talk': { lines: [
      { speaker: 'enemy', text: 'あの日の景色が……。\n待ってください、この黒い煙は、私の魔法では……！' },
      { speaker: 'ryu', text: '煙がどんどん広がってる！ 客席まで来ちゃう！\nみんな、舞台の近くへ！ 離れ離れにならないで！' },
      ...guestLine(6, '奥の席まで煙が来てる！ こっちに通れる場所があるよ！\nみんな、押さずに舞台のほうへ！', {
        A6: '皆さま、私の後ろへ。行列を作るのは得意です。\n押し合わず、一緒に舞台の近くへ参りましょう。',
        B2: '皆さま、こちらへ。奥のお席の方も、どうぞ落ち着いてお集まりください。\n私もお手伝いいたします。',
        C1: '稲穂が揺れるくらい、煙が押し寄せてる！\nこの穂先を目印にして、みんなで舞台の近くへ！',
        POLICE: '通路はこちらです。押し合わず、前の方に続いてください。\n奥の席に残った方がいないか、確認します！',
      }),
      ...guestLine(7, 'こっちは一緒に移動できるよ！\n足元が見えにくいから、隣の人にも声をかけよう！', {
        A6: 'こちらも動けますぞ。私の背を目印に、ゆっくりお進みください。',
        B2: 'こちらの皆さまもご無事です。足元を確かめて、一緒に移動いたしましょう。',
        A3: 'ころころ転がってる場合じゃないね！\nみんな、足元に気をつけて。一緒に移動しよう！',
      }),
      { speaker: 'suketto', text: '見て、ガチャから出たリボンが光ってる！\nこれを客席の周りにつないだら、煙を止められるかも！' },
      { speaker: 'ellie', text: '（僕が煙を押さえるよ。\n光る順にリボンを結んで、最後は１番へ戻してね。）' },
      { speaker: 'ryu', text: 'わかった！ 僕はこっち、すけっとは向こう側を！\n君も光をつないで！ みんなで、みんなを守ろう！' },
    ], next: 'incident' },
    'rescue-talk': { lines: rescueBeat === 0 ? [
      { speaker: 'suketto', text: 'こっちのリボンは結べた！\nでも煙に押されて、ほどけそう……！' },
      ...guestLine(8, 'こっちからも、結び目を押さえるよ！\nすけっと、もう少しだけ一緒に踏ん張ろう！', {
        A6: 'この結び目は、私も押さえましょう。\nすけっとさん、もうひと踏ん張りですぞ。',
        B2: '私も結び目をお支えします。\nすけっとさん、どうぞ力を合わせましょう。',
        C2: 'ぷるぷる震えてるけど、まだ持てるよ！\nこの結び目、一緒に押さえよう！',
        CRAFT: '糸を結ぶのは得意です。この結び目は、私も押さえます！\nすけっとさん、次の光をお願いします！',
      }),
      { speaker: 'ryu', text: '僕が支える！ ぎゅっと持ってるから、次の光へ！\nみんなの力で、少しずつ煙を押し返せてるよ！' },
      ...guestLine(9, '後ろの席のみんなも、リボンの内側に入れたよ！\nこっちは任せて。次の光をつないで！', {
        A6: '後ろの皆さまも、無事に内側へ入りました。\nこちらは任せて、次の光をつないでください。',
        B2: '客席のことは、私にお任せください。皆さま、リボンの内側へどうぞ。\n私たちも、一緒にお支えいたします。',
      }),
    ] : [
      { speaker: 'ellie', text: '（もう少しだよ。みんなの光を、ひとつに集めるね。）' },
      ...guestLine(10, '声が頭の中に……！ うん、聞こえたよ！\nこの光を離さなければいいんだね！', {
        A6: 'おお、頭の中に声が。承知しました。\nこの光は、しっかり支えておきますぞ。',
        B2: 'お声は届いております。\nこちらの光も、皆さまのもとへおつなぎいたします。',
        A5: '頭の中に声が届いた！ 光をつなぐんだね。\nラリーみたいに、最後まで途切れさせないよ！',
      }),
      { speaker: 'suketto', text: '見て、結界が大きくなってる！\nあと１つつないだら、最初の１番へ戻ろう！' },
      ...guestLine(11, '客席のみんなも、せーので力を合わせよう！\n最後まで、ここで支えてるからね！', {
        A6: 'では、客席も息を合わせましょう。\n最後のひと結びまで、お支えしますぞ！',
        B2: '客席の皆さまも、どうぞご一緒に。\n最後まで、力を合わせてお支えしましょう。',
        CAT: 'しっぽまで踏ん張ってるよ！\nすけっと、猫の手はこっちにもあるからね！',
      }),
      { speaker: 'ryu', text: '最後の結び目で輪を閉じるんだ！\nせーの、みんなを守る光になれ！' },
    ], next: 'rescue' },
    'rescue-help': { lines: [
      { speaker: 'ryu', text: '大丈夫、僕たちが煙を食い止める！\nあわてず、残りの光をつなごう！' },
      ...guestLine(14, 'こっちもまだ支えられるよ！\nさっきの勝負みたいに、落ち着いて。最後まで付き合うから！', {
        A6: '私たちも、まだまだ支えられますぞ。\n急がず、一つずつ。最後までお付き合いしましょう。',
        B2: '私たちもお支えしております。\nどうぞ焦らず、一つずつ光をおつなぎください。',
        'CUTE-SHOP': 'リボンなら、いつも一緒だからね。ここは離さないよ！\n落ち着いて、残りの結び目をつなごう！',
      }),
      { speaker: 'ellie', text: '（最後に１番へ戻って、輪を閉じてね。\nそれまでは、僕たちが支えるよ。）' },
    ], next: 'rescue' },
    'finale-talk': { lines: STORY_DIALOGUES.MAGIC.flatMap(line => [
      line,
      ...(line.speaker === 'student' ? [
        ...guestLine(12, 'みんなで支えたら、本当に煙を止められたね……！\nさっきまで勝負してた相手と、こんなふうに力を合わせるなんて。', {
          A6: '君たちに渡した帳面が、ずいぶん多くの縁を結んだようですな。\nその仲間と力を合わせられて、私もうれしく思います。',
          B2: '勝負でお会いした皆さまと、今度は力を合わせられました。\nこのご縁に、重ねて感謝申し上げます。',
          CRAFT: '結び目、ほどけずに持ちこたえましたね。\n今日つながったみんなの手で、守れたんですね。',
        }),
        { speaker: 'ryu' as const, text: 'みんなが手伝ってくれたからだよ！\n僕たちだけじゃ、きっと支えきれなかった。ありがとう！' },
      ] : []),
      ...(line.speaker === 'suketto' ? guestLine(13, '待って、光の向こうへ行っちゃうの！？\nこっちはみんなで守るから、きっと戻ってきてね！', {
        A6: 'おお、光の向こうへ……！ こちらのことは、私たちにお任せを。\n帳面の続きを聞ける日を、待っておりますぞ！',
        B2: '光の向こうへ行かれるのですか……！ 客席は私たちがお守りします。\nどうか、ご無事でお戻りください！',
        LOCOMO: 'あっ、体が浮いて……！ 今は一歩ずつ、とはいかないね。\nこっちは任せて。帰ってきたら、また一緒に歩こう！',
      }) : []),
    ]) },

  }
  const dialogue = dialogueScenes[scene]


  return <section className="magic-show" data-scene={scene} data-paused={isPaused} data-dialogue={isDialogue} data-danger={danger} data-memory-success={memorySuccess} data-memory-visible={memoryVisible} aria-label="魔法学園のマジックショー">
    <div className="magic-show-inner" inert={isPaused || isDialogue || scene === 'stage-arrival'} aria-hidden={isDialogue || scene === 'stage-arrival'}>
      <header className="magic-heading">
        <div><p className="magic-eyebrow">地球版 魔法学園 <span>・</span> MAGIC SHOW</p>{scene !== 'audience-arrival' && <h2 ref={titleRef} tabIndex={-1}>{stageTitle}</h2>}</div>
        <button className="magic-pause" onClick={() => setSelfPaused(true)} aria-label="マジックショーを一時停止">Ⅱ</button>
      </header>
      <ol className="magic-act-track" aria-label="演目の進行">{ACTS.map((title, index) => <li key={title} aria-current={act === index ? 'step' : undefined} data-active={act === index} data-done={act > index}><span>{act > index ? '✓' : `0${index + 1}`}</span>{title}</li>)}</ol>

      <div className="magic-theater">
        {danger && <MagicFinaleEffects mode="smoke" baked erupting={scene === 'portal-smoke'} strength={scene.startsWith('rescue') || scene.startsWith('finale') ? runes.length : 0} retreat={['rescue-seal', 'finale-talk'].includes(scene)} />}
        {(['rescue-pulse', 'rescue-seal'].includes(stageScene) || (isDialogue && scene.startsWith('rescue'))) && <MagicFinaleEffects mode="ward" strength={runes.length} />}
        <div className="magic-spotlight magic-spotlight-left" aria-hidden="true" /><div className="magic-spotlight magic-spotlight-right" aria-hidden="true" />
        <div className="magic-curtain magic-curtain-left" aria-hidden="true" /><div className="magic-curtain magic-curtain-right" aria-hidden="true" />
        <div className="magic-stage-floor" aria-hidden="true" />
        <div className="magic-stage-label"><span>{danger ? '⚠ 魔力暴走' : `第${act + 1}幕`}</span><span>{cardActive ? `${round + 1} / 3 回目` : scene === 'stars-play' ? `★ ${starCatch.caught} / ${STAR_CATCH_TARGET}　残り ${Math.ceil((STAR_SHOW_DURATION - starCatch.elapsed) / 1000)}秒` : scene === 'rescue' ? `${runes.length === 5 ? '１へ戻って結界を閉じる' : `結界 ${runes.length} / 5`}　${rescueOvertime ? '仲間が煙を押さえている' : `残り ${Math.max(0, Math.ceil((RESCUE_DURATION - time) / 1000))}秒`}` : '参加型マジックショー'}</span></div>

        <div className="magic-playfield" ref={boardRef}>
          {['program', 'audience-arrival'].includes(stageScene) && <div className="magic-host-intro">
            <div className="magic-host-orbit" aria-hidden="true">{['✦', '♠', '✧', '♥', '✦', '♣'].map((symbol, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{symbol}</span>)}</div>
            <span className="magic-host-float"><Portrait person={host} className="magic-host" /></span><span className="magic-host-name">{host.name}</span>
          </div>}
          {(scene === 'runes-reveal' || scene === 'runes-ready') && <MagicFinaleEffects mode="memories" />}
          {CUES[scene] && <MagicShowCue key={scene === 'stars-reveal' || scene === 'stars-invite' ? 'stars-intro' : scene === 'stars-prepare' || scene === 'stars-ready' ? 'hat-intro' : scene} kind={CUES[scene]} />}
          {scene === 'audience-arrival' && <div className="magic-guest-procession" aria-label="観客が左右の通路から集まってくる">
            {audience.map((person, i) => <div className="magic-arriving-guest" key={`${person.name}-${i}`} style={{
              '--arrival-delay': `${i * arrivalGap}ms`, '--arrival-from': i % 2 ? '360px' : '-360px', '--arrival-to': `${(i % 5 - 2) * 48}px`,
            } as CSSProperties}><Portrait person={person} thumb /><span>{person.name}</span></div>)}
          </div>}
          {cardActive && <div className="magic-card-table">
            {[0, 1, 2].map(id => {
              const faceUp = stageScene === 'cards-watch' || stageScene === 'cards-reveal'
              return <button key={id} type="button" className="magic-card" style={{ left: `${18 + slots[id] * 32}%`, '--card-tilt': `${(slots[id] - 1) * 7}deg` } as CSSProperties}
                data-front={faceUp} data-chosen={chosen === id} data-star={faceUp && id === trick.target} disabled={scene !== 'cards-pick'} onClick={() => pickCard(id)} aria-label={`${slots[id] + 1}番のカード${faceUp ? id === trick.target ? '・金色の星' : '・月' : ''}`}>
                <span className="magic-card-face"><span>{id === trick.target ? '★' : '☾'}</span><small>{id === trick.target ? 'STAR' : 'MOON'}</small></span>
                <span className="magic-card-back"><i>✦</i><small>MAGIC</small></span>
                <b className="magic-card-number">{slots[id] + 1}</b>
              </button>
            })}
          </div>}
          {scene === 'stars-play' && <MagicStarCatch paused={isPaused} onProgress={trackStars} onSound={starSound} onComplete={finishStars} />}
          {(runeActive || stageScene === 'incident') && <>
            <div className="magic-portal" data-open={danger || memorySuccess} aria-hidden="true"><i /><i /><i /><span>2002</span></div>
            {memoryVisible && <MagicFinaleEffects mode="success" />}
            <div className="magic-pamphlet" aria-label="2002年の大学祭のパンフレット"><small>2002</small><strong>大学祭</strong><span>思い出の扉</span></div>
            {runeActive && <div className="magic-rune-board" data-appearing={runesAppearing} onPointerMove={event => {
              if (!event.buttons || !boardRef.current) return
              const bounds = event.currentTarget.getBoundingClientRect()
              const x = (event.clientX - bounds.left) / bounds.width * 100, y = (event.clientY - bounds.top) / bounds.height * 100
              const target = RUNE_POINTS.findIndex(point => Math.hypot(x - point.x, y - point.y) < 9)
              if (target >= 0 && draggedRune.current !== target) { draggedRune.current = target; traceRune(target) }
            }} onPointerUp={() => { draggedRune.current = -1 }} onPointerCancel={() => { draggedRune.current = -1 }}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={RUNE_POINTS.map(p => `${p.x},${p.y}`).join(' ')} className="magic-rune-outline" /><polyline points={runes.map(id => `${RUNE_POINTS[id].x},${RUNE_POINTS[id].y}`).join(' ')} className="magic-rune-path" /></svg>
              {RUNE_POINTS.map((point, id) => runesAppearing && time < 250 + RUNE_ORDER.indexOf(id) * 450 ? null : <button type="button" key={id} className="magic-rune" style={{ left: `${point.x}%`, top: `${point.y}%` }} data-lit={!runesAppearing && RUNE_ROUTE[runes.length] === id} data-closing={runes.length === 5 && id === RUNE_ORDER[0]} data-linked={runes.includes(id)} disabled={!['runes-play', 'rescue'].includes(scene)} aria-label={`${RUNE_ORDER.indexOf(id) + 1}番の${danger ? '結界' : '紋章'}${runes.length === 5 && id === 0 ? '・戻って輪を閉じる' : runes.includes(id) ? '・接続済み' : ''}`} onPointerDown={event => { if (event.button !== 0) return; if (event.pointerType !== 'mouse') event.preventDefault(); draggedRune.current = id; traceRune(id) }} onClick={event => { if (event.detail === 0) traceRune(id) }}>
                {danger && audience[id] ? <Portrait person={audience[id]} thumb /> : <span aria-hidden="true">{['✦', '☾', '❋', '◇', '✧'][id]}</span>}<b>{RUNE_ORDER.indexOf(id) + 1}</b>
              </button>)}
              {burst > 0 && <span key={burst} className="magic-rune-burst" aria-hidden="true">✧</span>}
            </div>}
          </>}
          {['cards-complete', 'stars-complete'].includes(scene) && <div className="magic-clear-celebration" role="status">
            <div className="magic-clear-rays" aria-hidden="true" />
            {Array.from({ length: 16 }, (_, i) => <i key={i} aria-hidden="true" style={{ '--angle': `${i * 22.5}deg`, '--delay': `${i % 4 * 90}ms` } as CSSProperties}>✦</i>)}
            <span aria-hidden="true">{scene === 'cards-complete' ? '★ ★ ★' : '✦ ★ ✦'}</span><small>CHALLENGE CLEAR</small>
            <strong>{scene === 'cards-complete' ? 'カードマジック成功！' : '星キャッチ成功！'}</strong>
            <p>{scene === 'cards-complete' ? '３回連続で、星を見破った！' : `${starCatch.caught}個の星が、帽子いっぱいに輝いた！`}</p>
          </div>}
          {scene === 'stars-retry' && <div className="magic-act-result"><span aria-hidden="true">☆</span><strong>{starCatch.caught} / {STAR_CATCH_TARGET} 個</strong><p>もう一度、帽子を構えよう！</p></div>}
          {stageScene === 'stars-result' && <div className="magic-act-result"><span aria-hidden="true">★</span><small>{starCatch.caught > 0 ? '夜空いっぱいの星が咲いた！' : '帽子から、星があふれ出した！'}</small><strong>{starCatch.caught} 個</strong><p>客席から、大きな拍手！</p></div>}
        </div>

        {scene === 'incident' && <div className="magic-incident-copy"><span>！</span><strong>パンフレットが暴走！</strong><p>黒い煙が、観客席まで迫ってくる。</p></div>}

        <div className="magic-audience" data-entering={scene === 'audience-arrival'} aria-hidden={scene === 'stage-arrival'} aria-label={`これまでに戦ったキャラクターの観客席・${audience.length}人`}>
          <div className="magic-audience-row">{visibleAudience.map((person, index) => <div key={`${person.name}-${index}`} className="magic-spectator" title={person.name} style={{ '--guest-i': index, '--seat-delay': `${index * arrivalGap + 900}ms` } as CSSProperties}><Portrait person={person} thumb /><span>{person.name}</span><i aria-hidden="true" /></div>)}</div>
          <div className="magic-audience-count">観客 {audience.length}人{audience.length > 8 && scene !== 'audience-arrival' && <button type="button" onClick={() => setAudienceOffset(value => value + 1)} aria-label="ほかの観客を見る">客席 {audiencePage + 1}/{Math.ceil(audience.length / 8)} →</button>}</div>
        </div>
      </div>

      <div className="magic-console">
        {hint && <p className="magic-instruction" role="status">{hint}</p>}
        {scene === 'program' && <><Button onClick={() => go('opening')}>マジックショー、開幕！</Button></>}
        {scene === 'opening' && <p className="magic-instruction">さあ、不思議の幕を開こう！</p>}
        {scene === 'cards-ready' && <><p className="magic-card-invitation">第１幕、カードマジックへ。</p><p>金色の星のカードを目で追おう。<b>３回連続で見破ればクリア！</b> 外すと１回目からやり直し。</p>{time >= 1400 && <button type="button" className="magic-card-launch" aria-label="カードマジックへ" onClick={() => go('cards-deal')}><span className="magic-launch-suit" aria-hidden="true">♠</span><span>カードマジックへ<small>星の瞬間移動を、見破ろう。</small></span><i aria-hidden="true">✦</i></button>}</>}
        {scene === 'cards-deal' && <p className="magic-instruction">金色の星のカードが、もうすぐ現れる！</p>}
        {scene === 'cards-reveal' && <><p className="magic-reveal-message">{chosen === trick.target ? `大正解！ ${round + 1}回連続で見破った！` : `星は${slots[trick.target] + 1}番でした。失敗！ １回目からもう一度。`}</p>{!(chosen === trick.target && round === 2) && <Button onClick={nextCard}>{chosen !== trick.target ? '１回目からもう一度！' : round < 2 ? '次の瞬間移動へ' : 'みんなの反応を見る'}</Button>}</>}
        {scene === 'stars-reveal' && <p className="magic-instruction">カードの星が、夜空へほどけていく――。</p>}
        {scene === 'stars-invite' && <><p>次は、星を見つけるだけじゃない。<br /><b>あなたの帽子で、つかまえよう！</b></p><div className="magic-next-act"><Button onClick={() => go('stars-prepare')}>星降るシルクハットへ</Button></div></>}
        {scene === 'stars-prepare' && <p className="magic-instruction">空っぽの帽子に、ひと振りの魔法。<br />受け止める準備は、いい？</p>}
        {scene === 'stars-ready' && <><p>大きな帽子をドラッグして、降りそそぐ星を受け止めよう！ 流星も、くるくる回る星も。紫の煙はよけてね。{STAR_CATCH_TARGET}個以上キャッチでクリア！</p><Button onClick={() => go('stars-play')}>帽子を構える！</Button></>}
        {scene === 'stars-retry' && <><p>あと{STAR_CATCH_TARGET - starCatch.caught}個！ もう一度、星を集めよう。</p><Button onClick={() => { setStarCatch(createStarCatchState()); go('stars-play') }}>もう一度チャレンジ！</Button></>}
        {scene === 'stars-result' && <Button onClick={() => go('runes-talk')}>最後のマジックへ</Button>}
        {scene === 'runes-reveal' && <p className="magic-instruction">グランドフィナーレ。時を越える魔法が、始まる。</p>}
        {scene === 'runes-appear' && <p className="magic-instruction">ひとつ、またひとつ。５つの紋章に光が宿る――。</p>}
        {scene === 'rescue-appear' && <p className="magic-instruction" role="status">ひとり、またひとり。みんなの光が、結界のまわりに集まってくる――。</p>}
        {scene === 'runes-complete' && <p className="magic-instruction">輪が閉じた！ ５つの光が、過去への扉を開く――。</p>}
        {scene === 'portal-smoke' && <p className="magic-instruction" role="status">突然、光の奥から黒煙が噴き出し、舞台をのみ込んでいく――！</p>}
        {scene === 'rescue-pulse' && <p className="magic-instruction">みんなの力がリボンに宿り、黒い煙を押し返す！</p>}
        {scene === 'rescue-seal' && <p className="magic-instruction">最後の結び目が光る。客席を包む、大きな結界が完成！</p>}
        {scene === 'runes-ready' && <><p>最後は、昔の文化祭のパンフレットを使う召喚魔法。１→２→３→４→５→１と光の輪を閉じ、祭りの思い出を蘇らせよう。</p><Button onClick={() => startRunes('runes-play')}>過去の思い出を、蘇らせる！</Button></>}
        {scene === 'incident' && <><p>光る番号を順につなぎ、リボンで客席を守ろう！</p><Button onClick={() => startRunes('rescue')}>リボンの結界を張る！</Button></>}
        {scene === 'rescue' && !rescueOvertime && <RescueTimer clock={clock} />}
        {message && <p className="magic-feedback" role="status">{message}</p>}
        {(scene === 'cards-pick' || scene === 'stars-play' || scene === 'runes-play' || scene === 'rescue') && <small className="magic-controls">{scene === 'stars-play' ? 'ドラッグ・タップ / ← →・A D 長押し' : scene === 'cards-pick' ? 'カードをタップ / 数字1〜3' : '番号をタップ・なぞる / 数字1〜5'}{scene === 'cards-pick' ? '　·　３回連続正解でクリア' : scene === 'stars-play' ? `　·　星${STAR_CATCH_TARGET}個でクリア` : ''}</small>}
      </div>
      <footer className="magic-party">{allies.map(person => <span key={person.name}><Portrait person={person} /><b>{person.name}</b><small>{danger ? '結界を支えている' : 'ショーに参加中'}</small></span>)}</footer>
    </div>
    {dialogue && <div className="magic-show-dialogue" key={scene} inert={isPaused}>
      {renderDialogue(dialogue.lines, () => {
        if (dialogue.next) go(dialogue.next)
        else if (!completed.current) { completed.current = true; callbacks.current.onComplete(score) }
      })}</div>}
    {scene === 'stage-arrival' && <div className="magic-stage-summon">
      <div className="magic-summon-seal" aria-hidden="true"><i /><i /><i /><span>✦</span></div>
      <div className="magic-summon-wand" aria-hidden="true" />
      <div className="magic-summon-copy" role="status"><small>ひと振りで、教室が劇場に。</small><strong>ようこそ、<br />魔法の舞台へ。</strong><span>地球版 魔法学園</span></div>
    </div>}
    {selfPaused && !paused && <div className="magic-pause-overlay" role="dialog" aria-modal="true" aria-label="マジックショーを一時停止中" onKeyDown={event => { if (event.key === 'Tab') event.preventDefault(); if (event.key === 'Escape') setSelfPaused(false) }}><strong>幕間のひと休み</strong><p>ショーも残り時間も止まっています。</p><button className="magic-primary" autoFocus onClick={() => setSelfPaused(false)}>ショーに戻る →</button></div>}
  </section>
}
