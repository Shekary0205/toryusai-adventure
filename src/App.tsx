import RecoveryTools from './RecoveryTools'
import SaveButton from './SaveButton'
import type { StoryProgress, StoryMapId } from './storyProgress'
import { useReloadState } from './useReloadState'
import recoverAudioContext from './recoverAudioContext'
import { readBgmPreference, saveBgmPreference } from './bgmPreference'
import DragonLightVolley from './DragonLightVolley'
import FxCanvas from './BattleFxCanvas'
import TimeHoleGame, { type TimeHoleGameProps } from './TimeHoleGame'
import UtsuroBattlePresentation, { UtsuroBattleIntro } from './UtsuroBattlePresentation'
import UtsuroBattleAvatar from './UtsuroBattleAvatar'
import UtsuroCorruptedBackground from './UtsuroCorruptedBackground'
import UtsuroSecondForm, { UtsuroSecondIntro, UtsuroSecondDefeat } from './UtsuroSecondForm'
import UtsuroAttackCinematic from './UtsuroAttackCinematic'
import UtsuroOpeningDialogue from './UtsuroOpeningDialogue'
import UtsuroSupportCinematic from './UtsuroSupportCinematic'
import { utsuroStoryAtTurn, resolveUtsuroSupport, type UtsuroStoryId, type UtsuroStoryScene, type UtsuroSupportEvent } from './utsuroStoryRules'
import { UTSURO_OPENING_LINES } from './utsuroOpeningLines'
import CommitteeMemoryCinematic from './CommitteeMemoryCinematic'
import { preloadCommitteeMemories } from './committeeMemoryCharacters'
import { committeeMemoryAvailable, createCommitteeMemoryDeck, resolveCommitteeMemory, resolveMemoryCrisis, resolveMemoryRescue, FIRST_MEMORY_RESCUER, type CommitteeMemoryEvent, type CommitteeMemoryResult } from './committeeMemoryRules'
import { createUtsuroAttackDeck, resolveUtsuroAttack, type UtsuroAttackEvent } from './utsuroAttacks'
import UtsuroFinale, { UtsuroBattleDialog } from './UtsuroFinale'
import UtsuroFinaleCinematic from './UtsuroFinaleCinematic'
import UtsuroMemoryGame from './UtsuroMemoryGame'
import UtsuroMemoryPortal from './UtsuroMemoryPortal'
import { chooseMemoryGame, MEMORY_DAMAGE, MEMORY_PENALTY, type MemoryGame } from './utsuroSecondRules'
import playUtsuroFinaleSound from './utsuroFinaleAudio'
import type { UtsuroFinaleSound } from './utsuroFinaleSequence'
import type { EndingSound } from './festivalEndingSequence'
import { createUtsuroQuizDeck, UTSURO_BATTLE_ID, UTSURO_MAX_HP, UTSURO_INTRO_MS, UTSURO_SECOND_INTRO_MS, utsuroPressure, utsuroResult } from './utsuroBattleRules'
import utsuroStanding from './assets/utsuro-standing.png'
import utsuroBattleBgm from './utsuroBgm'
import utsuroSecondMusicUrl from './assets/audio/utsuro-second-overload.m4a'
import createRecordedBattleMusic from './recordedBattleMusic'
import { prepareTimeHoleArt, releaseTimeHoleArt } from './timeHoleAssets'
import DragonRuins from './DragonRuins'
import './battleIntro.css'
import { BATTLE_ANSWER_CLASS, battleAnswerStyle } from './battleAnswerAppearance'
import { INDOOR_BGM } from './indoorBgm'
import magicBattleBgm from './magicBgm'
import { pastMapBgm, pastBattleBgm, type MapMusicTheme } from './pastBgm'
import pastSmokeBgm from './pastSmokeBgm'
import createPastSmokeSynth from './pastSmokeSynth'
import councilChaseBgm from './councilChaseBgm'
import dragonBattleBgm from './dragonBgm'
import createBossSynth from './bossSynth'
import createPastCorruptionAudio from './pastCorruptionAudio'
import { pastCorruptionLevel } from './pastStoryProgress'
import kpalBattleBgm from './kpalBgm'
import oniBattleBgm from './oniBgm'
import preBossBattleBgm from './preBossBgm'
import type { BattleStyle } from './battleMusic'
import SpotlightReversal from './SpotlightReversal'
import StarProjectileAttack from './StarProjectileAttack'
import { applyThrownStar, nextStarTarget, type StarThrowSound } from './starProjectileRules'
import { spotlightBattleHit, type SpotlightSound } from './spotlightReversalRules'
import { SAVE_KEY, STORY_STOPS, FIRST_INDOOR_BATTLE, KPAL_REQUIRED_INDOOR_WINS, MAGIC_REQUIRED_POST_KPAL_WINS, readProgress, storyRoster, recordClear, stampCounts, lockReasons, isMapUnlocked, nextDestination, type IndoorEntryStep, type PastEntryStep } from './storyProgress'
import { developerProgress, type DeveloperDestination } from './developerProgress'
import { STORY_DIALOGUES, STORY_TITLES, INDOOR_ARRIVAL_LINES, INDOOR_KPAL_INVITATION_LINES, INDOOR_GACHA_INTRO_LINES, SUKETTO_BATTLE_LINES, SUKETTO_VICTORY_LINES, type DialogueLine } from './storyContent'
import { BOOTH_CHARACTERS, BOOTH_CHARACTER_ALIASES } from './boothCharacters'
import americanBoyImg from './assets/american-boy.png'
import AmericanBoyCounterAttack from './AmericanBoyCounterAttack'
import { applyAmericanBoyPunch, type AmericanBoyCounter } from './americanBoyCounter'
import { boothDialogueFor, boothRecruitmentLines, withEllieDialogue } from './boothCharacterLines'
import PotatoFryGame, { type FrySound } from './PotatoFryGame'
import { MORI_MAX_HP, POTATO_CHECKPOINTS, resolveBattleHit, type PotatoChallenge } from './potatoFryRules'
import PotatoSeasoningGame from './PotatoSeasoningGame'
import CompanionRecruitment from './SukettoRecruitment'
import IndoorChapterTransition from './IndoorChapterTransition'
import PastChapterTransition from './PastChapterTransition'
import PastMap, { type PastBattleRequest } from './PastOutdoorMap'
import { emptyPastProgress, PAST_STOPS, type PastProgress, type PastStop } from './pastStoryProgress'
import PartyFormation from './PartyFormation'
import { rollBoothRecruitment, type BoothRecruitment, type NormalCompanionId } from './boothRecruitmentRules'
import { battleFormation, formationUnlocked, normalizeFormation, type PartyId } from './partyRules'
import { PARTY_MEMBERS } from './partyMembers'
import { thumbnailFor } from './thumbnails'
import { perfCount } from './perf'
import { resolveCompanionSpecial, specialSummary } from './companionSpecials'
import { battleAttackPower, battleDamageTaken, completeEllieEffectTurn, drawEllieSpecial, resolveEllieSpecial, type AllySpecial, type BattleAllyEffects, type EllieSpecialEffect } from './ellieSpecialRules'
import { PAST_ARRIVAL_LINES, PAST_BATTLES, createPastQuizDeck } from './pastStoryContent'
import IndoorGachaGame from './IndoorGachaGame'
import DialogueWindow from './DialogueWindow'
import DialoguePortrait from './DialoguePortrait'
import KpalGacha from './KpalGacha'
import { drawGacha, applyGachaReward, nextKpalAlly, craneTarget, planBusTrip, kpalQuizCounter, drawRiddle, type BusTrip, type KpalMode, type KpalRiddle, type GachaPhase, type GachaReward, type GachaSound } from './kpalGachaRules'
import KpalEvent, { type KpalEventResult } from './KpalEvent'
import MagicShow from './MagicShow'
import { audienceIds, magicAssistantIds } from './magicShowRules'
import OniBattleAtmosphere from './OniBattleAtmosphere'
import OniAssembly, { type OniAssemblySound } from './OniAssembly'
import TakoEncounter from './TakoEncounter'
import SummonSprite from './SummonSprite'
import TakoBarOcclusion from './TakoBarOcclusion'
import TakoDefeat from './TakoDefeat'
import InternalOrderAttack from './InternalOrderAttack'
import { battleRhythmPosition, battleTimingQuality } from './battleTiming'
import BattleTimingZones from './BattleTimingZones'
import DepartmentBattleEffects, { type DepartmentAttack } from './DepartmentBattleEffects'
import PaintReflectionEffect from './PaintReflectionEffect'
import { departmentFor, departmentPaintMode, INITIAL_DEPARTMENT_STATE, resolveDepartmentAnswer } from './departmentCombatRules'
import { SUMMON_APPEARANCES } from './gakuyukaiSummons'
import { TAKO_SUMMON_HP, SUMMON_ORDER, SUMMON_MAX_HP, SUMMON_HIT_DAMAGE, createPastTakoEncounter, hitPastTakoEncounter, continuePastTakoEncounter, pastTakoAttack, retryPastTakoEncounter, type PastTakoEncounter, type TakoPreviewStart } from './pastTakoRules'
import { COMMITTEE_DAMAGE, EMPTY_ONI_EFFECTS, ONI_MOTIONS, oniMotionEffect, createOniAssemblySchedule, nextOniAssembly, passOniMotion, resolveOniAnswer, type OniAssemblySession, type OniMotionId } from './oniAssemblyRules'
import { createQuizDeck, getBoothQuizzes, type QuizDeck, type QuizKind } from './boothQuiz'
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, useSyncExternalStore, memo, type CSSProperties, type ReactNode } from 'react'
import shinryuIcon from './assets/ryuryu-hd.png'
import ryuryuStampBookImg from './assets/ryuryu-stamp-book-hands.png'
import ryuryuPinkRibbonImg from './assets/ryuryu-pink-ribbon-hands.png'
import sukettoStampingImg from './assets/suketto-stamping.png'
import ellieStampingImg from './assets/ellie-stamping.png'
// ブース専用の敵キャラ画像
import sukettoImg from './assets/suketto-hd.png'
import ellieImg from './assets/ellie-hd.png'
import oniImg from './assets/gakuyukai-oni-hd.png'
import { PAST_COMMITTEE_CHARACTERS } from './pastCommitteeCharacters'
import gyoretsuDragonImg from './assets/gyoretsu-dragon.png'
import gyoretsuDragonBustImg from './assets/gyoretsu-dragon-bust.png'
import gyoretsuDragonStandingImg from './assets/gyoretsu-dragon-standing.png'
import gyoretsuDragonFlightImg from './assets/gyoretsu-dragon-flight.png'
import DragonBattleEffects from './DragonBattleEffects'
import DragonFireBreath from './DragonFireBreath'
import DragonTailSlam from './DragonTailSlam'
import DragonWindAttack from './DragonWindAttack'
import DragonRubbleAttack, { DragonRubblePile } from './DragonRubbleAttack'
import DragonStoryScene, { DragonStoryStage, DragonAnswerTrail } from './DragonStoryScene'
import { createDragonStory, hitDragonStory, DRAGON_FINAL_QUESTION, type DragonStoryScene as DragonScene } from './dragonStoryRules'
import playDragonStorySound, { type DragonStorySound } from './dragonStoryAudio'
import { createDragonBattle, completeDragonTurn, dragonTimingWindows, DRAGON_BREATH_MS, DRAGON_FIRE_MS, DRAGON_TAIL_MS, DRAGON_WIND_MS, DRAGON_WIND_DAMAGE, DRAGON_LIGHT_MS, DRAGON_LIGHT_DAMAGE, applyDragonLight, DRAGON_RUBBLE_MS, DRAGON_RUBBLE_DAMAGE, applyDragonRubble, applyDragonWind, applyDragonFire } from './dragonBattleRules'
// 実録打楽器サンプル (CC0 / VSCO-2-CE https://github.com/sgossner/VSCO-2-CE)
import taikoDonHardUrl from './assets/taiko-don-hard.wav'
import taikoDonSoftUrl from './assets/taiko-don-soft.wav'
import taikoKaUrl from './assets/taiko-ka.wav'

const DEVELOPER_MENU_ENABLED = import.meta.env.DEV

// ── Responsive helper ───────────────────────────────────────────────────────
function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(max-width: ${breakpoint - 1}px)`).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [breakpoint])
  return isMobile
}

// ── Types ──────────────────────────────────────────────────────────────────
type MapId = StoryMapId
type StageStatus = 'cleared' | 'available' | 'locked'
type Role = 'stage' | 'facility' | 'zone'

interface ExhibitionInfo {
  name: string
  food?: string
  items?: string
  mapLabel?: string
  organizer?: string
  shopName?: string
  payPay?: boolean
  location?: string
  schedule?: string
  hours?: string
  price?: string // 公開確認済みの価格。価格幅や割引条件も明記する
  notice?: string // 来場者向けの補足
  mascot?: string // 制作用メモ。出展紹介には表示しない
}

export interface Room extends ExhibitionInfo {
  id: string
  map: MapId
  role: Role
  code?: string          // A1, D1, B2 …
  name: string           // 団体名 / 部屋名
  food?: string          // 黄色いメニュー札
  x: number; y: number; w: number; h: number  // % of canvas
  fac?: string           // facility icon key
  tag?: string           // highlight tag (救護 / 藤龍祭実行委員会 …)
  reserved?: boolean     // 準備中ゾーン
  listOnly?: boolean     // 配置図のない企画は出展一覧から案内する
  items?: string         // 売り物・値段の詳細 (未設定は food を表示)
}

// ── Festival palette (和風: 竹林の緑を基調に、藤色のアクセント + 祭の金) ──────
const FUJI = '#8a6bbe'        // 藤色 — accent
const FUJI_DEEP = '#5d4a91'
const GOLD = '#f5b301'
const GOLD_DEEP = '#d97706'   // readable gold for text on light backgrounds
const BAMBOO = '#2f8f5b'      // 若竹 — primary green
const BAMBOO_DEEP = '#1d6b40'
const STALL = '#b9e7cb'       // 団体ボックス (bamboo light)
const STALL_LINE = '#2f8f5b'
const FOOD = '#fde047'        // メニュー札 (yellow, reference)
const CLEAR = '#8a6bbe'       // 訪問済み = 藤色スタンプ

// ── Map data ────────────────────────────────────────────────────────────────
const ROOMS: Room[] = [
  // ═══ 1号館屋外 ═══════════════════════════════════════════════════════════
  // A列 — 添付配置図に合わせて、左から A10 → A1
  { id:'A1',  map:'outdoor', role:'stage', code:'A1',  name:'せるさー', food:'鳥キノコ温うどん', items:'鳥キノコ温うどん', x:88.5, y:16, w:7.5, h:15 },
  { id:'A2',  map:'outdoor', role:'stage', code:'A2',  name:'アグリビジネス研究室', mapLabel:'アグリビジネス\n研究室', food:'梅みそうどん',items:'梅みそうどん',payPay:false, x:80, y:16, w:7.5, h:15 },
  { id:'A3',  map:'outdoor', role:'stage', code:'A3',  name:'たまごぼ〜ろ', food:'ベビーカステラ', items:'ベビーカステラ',payPay:true, x:71.5, y:16, w:7.5, h:15 },
  { id:'A4',  map:'outdoor', role:'stage', code:'A4',  name:'ハンドボールサークル', mapLabel:'ハンドボール\nサークル', food:'チュロス・ワッフル', items:'チュロス・ワッフル', payPay:true,price:'チュロス 1個300円／2個500円',notice:'ワッフルの価格は当日会場でご確認ください。', x:63, y:16, w:7.5, h:15 },
  { id:'A5',  map:'outdoor', role:'stage', code:'A5',  name:'ソフトテニス部', food:'焼き鳥', items:'焼き鳥',price:'1本100円',payPay:false, x:54.5, y:16, w:7.5, h:15 },
  { id:'A6',  map:'outdoor', role:'stage', code:'A6',  name:'食品学研究室', food:'カレー・コーラ・漬物',items:'スパイスカレー・クラフトコーラ\nきゅうりの一本漬け・梅干し・福神漬けなど',price:'スパイスカレー 500円\nクラフトコーラ 300円\nきゅうりの一本漬け・その他漬物 各200〜300円',notice:'漬物類の品ごとの価格は当日会場でご確認ください。',payPay:true, x:46, y:16, w:7.5, h:15 },
  { id:'A7',  map:'outdoor', role:'stage', code:'A7',  name:'タコカフェ', food:'タコス・バタービール',items:'タコス・バタービール',price:'タコス 500円\nバタービール 300円',payPay:true, x:37.5, y:16, w:7.5, h:15 },
  { id:'A8',  map:'outdoor', role:'stage', code:'A8',  name:'お料理サークル', food:'アメリカンドッグ', items:'アメリカンドッグ', payPay:true, mascot:'アメリカンボーイ',  x:29, y:16, w:7.5, h:15 },
  { id:'A9',  map:'outdoor', role:'stage', code:'A9',  name:'健康栄養学科有志', food:'豚キムチ鍋',items:'豚キムチ鍋',price:'1杯400円\n同時に2杯以上購入で1杯350円',payPay:false, x:20.5, y:16, w:7.5, h:15 },
  { id:'A10', map:'outdoor', role:'stage', code:'A10', name:'もりプロ', shopName:'ポテトを揚げようプロジェクト', food:'ポテト・缶ジュース', items:'ポテト・缶ジュース', price:'ポテト 通常350円／Instagramフォローで300円\n缶ジュース 100円', notice:'フォロー割引の確認方法は、当日の売り場でご確認ください。', payPay:true, mascot:'すけっと',  x:12, y:16, w:7.5, h:15 },
  // B列 — 左側
  { id:'B1',  map:'outdoor', role:'stage', code:'B1', name:'事務局有志', food:'焼きそば', items:'焼きそば', payPay:true, price:'500円', x:3, y:37, w:8, h:13 },
  { id:'B2',  map:'outdoor', role:'stage', code:'B2', name:'学友会', shopName:'帰ってきた！オーシャンゼリぜ', food:'ジュース・ホットドッグ', items:'フルーツを使ったジュース・ホットドッグ', price:'300円', notice:'注文する品と金額は売り場でもご確認ください。',payPay:true, x:3, y:58, w:8, h:13 },
  // C列 — 中央の3ブースと、車展示の左下の C4
  { id:'C1',  map:'outdoor', role:'stage', code:'C1', name:'作物学研究室', food:'精米・玄米',items:'精米・玄米',price:'各1.5kg 1,500円',payPay:false, x:22, y:53, w:8, h:13 },
  { id:'C2',  map:'outdoor', role:'stage', code:'C2', name:'食品微生物学研究室', food:'冷やし味噌こんにゃく',shopName:'微研の冷やし味噌こんにゃく',items:'冷やし味噌こんにゃく',price:'300円',payPay:true, x:32, y:53, w:8, h:13 },
  { id:'C3',  map:'outdoor', role:'stage', code:'C3', name:'楢府ゼミ', food:'チュロス',items:'チュロス（ココア・シュガー・イチゴ・シナモン）',price:'300円',payPay:true, x:42, y:53, w:8, h:13 },
  { id:'C4',  map:'outdoor', role:'stage', code:'C4', name:'KPAL', food:'冷凍フルーツ', shopName:'KPAL凍果堂', items:'冷凍フルーツ（いちご・みかん・ブルーベリー・パイン・ミックス）',price:'各200円',payPay:true, x:56, y:68, w:8, h:13 },
  // D列 — 右側。消防は1日目のみ
  { id:'D1', map:'outdoor', role:'facility', code:'D1', name:'本部テント', fac:'hq', tag:'お化け屋敷券販売', x:89, y:40, w:8, h:11 },
  { id:'D2', map:'outdoor', role:'facility', code:'D2', name:'消防', fac:'fire', tag:'1日目のみ', x:89, y:53, w:8, h:11 },
  { id:'D3', map:'outdoor', role:'stage', code:'D3', name:'キューピット大作戦', x:89, y:66, w:8, h:11 },
  { id:'D4', map:'outdoor', role:'stage', code:'D4', name:'健康安全対策委員会', x:89, y:79, w:8, h:11 },
  { id:'E1', map:'outdoor', role:'stage', code:'E1', name:'犬部', schedule:'本祭2日目の午後のみ', tag:'2日目午後のみ', items:'企画の詳細は確認中です。',payPay:false, x:28, y:77, w:8, h:13 },
  // 飲食スペースは左下と車展示の右下の2か所
  { id:'FS', map:'outdoor', role:'facility', name:'飲食スペース', fac:'foodspace', x:3, y:84, w:18, h:10 },
  { id:'FS2',map:'outdoor', role:'facility', name:'飲食スペース', fac:'foodspace', x:66, y:77, w:13, h:10 },

  // 1号館1階（詳細版4ページ）。事務室等は施設として表示する。
  { id:'WC1', map:'indoor', role:'facility', name:'女子トイレ', fac:'wc-w', x:15, y:18, w:6, h:10 },
  { id:'EV', map:'indoor', role:'facility', name:'EV', fac:'ev', x:15, y:30, w:6, h:8 },
  { id:'STAIRS', map:'indoor', role:'facility', name:'階段', fac:'stairs', x:4, y:18, w:7, h:13 },
  { id:'AED', map:'indoor', role:'facility', name:'AED', fac:'aed', x:3, y:33, w:5, h:7 },
  { id:'R-hijou', map:'indoor', role:'zone', name:'非常勤講師控室', x:22, y:18, w:8, h:20 },
  { id:'R-hoken', map:'indoor', role:'facility', name:'保健室・救護', fac:'aid', x:31, y:18, w:8, h:20 },
  { id:'R-insatsu', map:'indoor', role:'zone', name:'印刷室', x:51, y:18, w:6, h:20 },
  { id:'R-kaigi2', map:'indoor', role:'zone', name:'第2会議室', x:58, y:18, w:9, h:20 },
  { id:'R-nyushi', map:'indoor', role:'zone', name:'入試広報センター', x:68, y:18, w:9, h:20 },
  { id:'R-kaigi1', map:'indoor', role:'facility', name:'藤龍祭実行委員会', fac:'hq', tag:'第1会議室', x:80, y:18, w:16, h:20 },
  { id:'NOENTRY', map:'indoor', role:'zone', name:'関係者以外立入禁止', x:40, y:40, w:56, h:20 },
  { id:'R-offices', map:'indoor', role:'zone', name:'事務局・事務局長室・学長室・事務室・理事長室', x:33, y:62, w:58, h:29 },
  { id:'YANASE-LOBBY', map:'indoor', role:'stage', name:'柳瀬橋自動車教習所', mapLabel:'柳瀬橋', items:'ロビー出展', x:8, y:42, w:9, h:17 },
  { id:'POLICE', map:'indoor', role:'stage', name:'警察', items:'犯罪被害者等支援の広報啓発', organizer:'群馬県警察 犯罪被害者支援室', x:20, y:42, w:9, h:13 },
  { id:'POLA', map:'indoor', role:'stage', name:'POLA', x:30, y:42, w:9, h:13 },
  { id:'R-love', map:'indoor', role:'stage', name:'ラブレター企画', x:18, y:58, w:14, h:12 },
  { id:'SPONSOR', map:'indoor', role:'stage', name:'協賛', x:8, y:73, w:9, h:17 },
  { id:'ADMISSIONS', map:'indoor', role:'stage', name:'入試', x:24, y:74, w:8, h:13 },
  { id:'WC-LOBBY', map:'indoor', role:'facility', name:'トイレ', fac:'wc-mw', x:2, y:53, w:4, h:11 },
  { id:'WC-LOBBY-M', map:'indoor', role:'facility', name:'男子トイレ', fac:'wc-m', x:92, y:81, w:4, h:10 },
  { id:'ENTin', map:'indoor', role:'facility', name:'エントランス自動扉', fac:'door', x:13, y:93, w:20, h:5 },

  // ═══ 1号館2階 — 上段206〜211、廊下を挟んで下段201〜205 ═════════
  { id:'CAT', map:'indoor2', role:'stage', code:'206', name:'猫部', food:'ステッカー・ポストカード', items:'ステッカー・ポストカードの販売と展示', x:15.5, y:26, w:11.0, h:10 },
  { id:'LOCOMO', map:'indoor2', role:'stage', code:'206', name:'ロコモを知ろう！みんなでロコチャレンジ', mapLabel:'ロコモを知ろう！', items:'ロコモティブシンドロームの紹介\n体力・ロコモ測定', organizer:'解良研究室',schedule:'本祭1日目のみ',tag:'1日目のみ',payPay:false, x:15.5, y:37, w:11.0, h:10 },
  { id:'MENARD', map:'indoor2', role:'stage', code:'207', name:'メナード化粧品', items:'ハンドケア・ストラップ作り・ガチャポン', x:28.5, y:26, w:11.0, h:21 },
  { id:'CHILDCARE', map:'indoor2', role:'stage', code:'208', name:'狩猟サークル射的', mapLabel:'狩猟サークル\n射的', items:'射的', x:41.5, y:26, w:11.0, h:21 },
  { id:'RYU-STORE', map:'indoor2', role:'stage', code:'209', name:'りゅうりゅうくんストア', mapLabel:'りゅうりゅう\nくんストア', items:'りゅうりゅうくんのグッズが盛りだくさん！', x:54.5, y:26, w:11.0, h:10 },
  { id:'CRAFT', map:'indoor2', role:'stage', code:'209', name:'ものづくりサークル', mapLabel:'ものづくり\nサークル', items:'イラスト・ポストカード・部誌・ハンドメイド作品の販売',payPay:false, x:54.5, y:37, w:11.0, h:10 },
  { id:'AROMA', map:'indoor2', role:'stage', code:'210', name:'薬学を体験！アロマ・チャーム・実験！！', mapLabel:'薬学を体験！', items:'アクセサリーづくり・科学実験・薬剤師体験', organizer:'薬学イベントサークル',payPay:false, x:67.5, y:26, w:11.0, h:21 },
  { id:'SMASH', map:'indoor2', role:'stage', code:'211', name:'スマブラ藤龍祭2026', mapLabel:'スマブラ\n藤龍祭2026', items:'大乱闘スマッシュブラザーズ SPECIAL トーナメント大会', x:80.5, y:26, w:11.0, h:10 },
  { id:'INFO', map:'indoor2', role:'stage', code:'211', name:'情報サークル', items:'展示・自作ゲーム体験', payPay:false, x:80.5, y:37, w:11.0, h:10 },
  { id:'DRIVING', map:'indoor2', role:'stage', code:'201', name:'柳瀬橋自動車教習所', mapLabel:'柳瀬橋\n自動車教習所', items:'自動車教習所の出展', schedule:'1日目のみ', tag:'1日目のみ', x:19.5, y:70, w:13.0, h:11 },
  { id:'BEER', map:'indoor2', role:'stage', code:'201', name:'ピアサークル', items:'ビーズブレスレットづくり・クイズラリー・サークル紹介', schedule:'2日目のみ', tag:'2日目のみ', x:19.5, y:82, w:13.0, h:11 },
  { id:'PHOTO', map:'indoor2', role:'stage', code:'202', name:'フォトスポット', items:'星空を楽しめるフォトスポット', x:34.5, y:70, w:13.0, h:23 },
  { id:'ATELIER', map:'indoor2', role:'stage', code:'203', name:'箱庭のアトリエ', organizer:'放課後アトリエ', items:'イラスト・漫画の冊子、ステッカー、アクリルキーホルダーの販売と展示',payPay:false, x:49.5, y:70, w:13.0, h:11 },
  { id:'CUTE-SHOP', map:'indoor2', role:'stage', code:'203', name:'かわいいもの屋さん', mapLabel:'かわいいもの\n屋さん', organizer:'チーム麻辣湯', items:'ハンドメイド作品の販売・フリーマーケット',payPay:false, x:49.5, y:82, w:13.0, h:11 },
  { id:'MAGIC', map:'indoor2', role:'stage', code:'204', name:'地球版 魔法学園', organizer:'マジック倶楽部', items:'マジック実演・タロット占い', shopName:'魔法学園',price:'マジック 100円\nタロット占い 300円',payPay:false, x:64.5, y:70, w:13.0, h:23 },
  { id:'KPAL-INDOOR', map:'indoor2', role:'stage', code:'205', name:'KPALそうじゃないんだよな展', mapLabel:'KPAL\nそうじゃないんだよな展', items:'ガチャゲーム・そうじゃない展示',organizer:'KPAL',payPay:false, x:79.5, y:70, w:13.0, h:23 },
  { id:'STAIRS2-W', map:'indoor2', role:'facility', name:'階段', fac:'stairs', x:3, y:19, w:6, h:13 },
  { id:'WC2-W', map:'indoor2', role:'facility', name:'女子トイレ', fac:'wc-w', x:10, y:23, w:4, h:9 },
  { id:'EV2', map:'indoor2', role:'facility', name:'EV', fac:'ev', x:9, y:36, w:5, h:8 },
  { id:'STAIRS2-E', map:'indoor2', role:'facility', name:'階段', fac:'stairs', x:94, y:65, w:4, h:13 },
  { id:'WC2-M', map:'indoor2', role:'facility', name:'男子トイレ', fac:'wc-m', x:94, y:82, w:4, h:9 },

  // ═══ 2号館2階 — 食堂 ═══════════════════════════════════════════
  { id:'ATARIBA', map:'cafeteria', role:'stage', name:'わたりば', location:'2号館2階 食堂・手前入口側', items:'おだまき・ワッフルの販売', food:'おだまき・ワッフル',price:'おだまき 300円\nワッフル 400円',payPay:false, x:7, y:64, w:37, h:19 },
  { id:'VSC', map:'cafeteria', role:'stage', name:'VSC学生スタッフ', food:'クッキー・パウンドケーキ', items:'クッキー・パウンドケーキ\nパンの販売は確認中です。', location:'2号館2階 学生食堂', mascot:'ボラぴよ',payPay:false, x:7, y:23, w:37, h:29 },
  { id:'CONCEPT-CAFE', map:'cafeteria', role:'stage', name:'コンセプトカフェ', location:'2号館2階 食堂', food:'カレー・ナン・パスタなど', items:'カレーとナンのセット\nワッフル・カルボナーラ・トマトのパスタ\nホットドッグ・揚げパン（ココア・きなこ・シュガー）\nドリンク（ファンタグレープ・カルピス・烏龍茶）', organizer:'異文化カフェ',hours:'カレーとナンのセットは11時から販売',price:'カレーとナン 500円／ワッフル 200円\nパスタ各400円／ホットドッグ 300円\n揚げパン 300円／ドリンク 200円',payPay:true, x:52, y:23, w:36, h:60 },

  { id:'CAFE-COUNTER', map:'cafeteria', role:'zone', name:'食堂カウンター', x:90, y:20, w:7, h:65 },
  { id:'CAFE-ENT1', map:'cafeteria', role:'facility', name:'入口（手前）', fac:'door', x:9, y:89, w:20, h:7 },
  { id:'CAFE-ENT2', map:'cafeteria', role:'facility', name:'入口（奥）', fac:'door', x:73, y:89, w:17, h:7 },
  { id:'CAFE-VEND', map:'cafeteria', role:'zone', name:'自販機', x:44, y:89, w:24, h:7 },

  // 来場者向け会場。出演者控室は出展として登録しない。
  { id:'CHILD-HALL', map:'building8', role:'stage', name:'こども教育学科', location:'8号館1階・2階', items:'こどものための遊び場',notice:'このマップには1階を表示しています。',payPay:false, x:16, y:76, w:27, h:18 },
  { id:'CHILD-LOBBY', map:'building8', role:'zone', name:'子ども教育', x:37, y:47, w:29, h:18 },
  { id:'CHILD-CENTER', map:'building8', role:'zone', name:'子ども・家庭支援センター', x:15, y:17, w:33, h:22 },
  { id:'B8-WC', map:'building8', role:'facility', name:'トイレ', fac:'wc-mw', x:49, y:17, w:12, h:22 },
  { id:'B8-STAIRS', map:'building8', role:'facility', name:'外部階段', fac:'stairs', x:6, y:17, w:8, h:22 },
  { id:'B8-ADMIN', map:'building8', role:'zone', name:'学部長室・会議室', x:73, y:17, w:24, h:22 },
  { id:'B8-STUDY', map:'building8', role:'zone', name:'ロッカー室・学習室', x:6, y:48, w:27, h:18 },
  { id:'B8-OFFICE', map:'building8', role:'zone', name:'事務室・各種施設', x:71, y:48, w:26, h:20 },
  { id:'B8-INSTRUMENTS', map:'building8', role:'zone', name:'楽器庫', x:6, y:68, w:17, h:7 },

  { id:'HAUNTED', map:'building10', role:'stage', name:'お化け屋敷', location:'10号館2階 204〜207教室・自習室エリア', items:'チケットは屋外の本部テント（D1）で販売', x:32, y:70, w:62, h:23 },
  { id:'B10-201', map:'building10', role:'zone', name:'201教室', x:4, y:17, w:20, h:31 },
  { id:'B10-202', map:'building10', role:'zone', name:'202教室', x:25, y:17, w:21, h:23 },
  { id:'B10-203', map:'building10', role:'zone', name:'203教室', x:47, y:17, w:15, h:23 },
  { id:'B10-WC-W', map:'building10', role:'facility', name:'女子トイレ', fac:'wc-w', x:31, y:49, w:7, h:9 },
  { id:'B10-WC-M', map:'building10', role:'facility', name:'男子トイレ', fac:'wc-m', x:57, y:49, w:5, h:9 },
  { id:'B10-EV', map:'building10', role:'facility', name:'EV', fac:'ev', x:68, y:49, w:6, h:9 },
  { id:'B10-STAIRS', map:'building10', role:'facility', name:'階段', fac:'stairs', x:48, y:49, w:8, h:9 },

]

const MAPS: { id: MapId; title: string; sub: string }[] = [
  { id: 'outdoor', title: '1号館屋外', sub: '模擬店エリア（藤龍門を入ってすぐ）' },
  { id: 'indoor', title: '1号館1階', sub: 'ロビー企画・救護・各種施設' },
  { id: 'indoor2', title: '1号館2階', sub: '201〜211教室の出展' },
  { id: 'cafeteria', title: '2号館2階', sub: '学生ホール（食堂）' },
  { id: 'building8', title: '8号館1階', sub: '子ども教育・イベントホール' },
  { id: 'building10', title: '10号館2階', sub: 'お化け屋敷' },
]

const MAP_SURFACES: Record<MapId, { ground: string; stall: string; line: string }> = {
  outdoor: { ground: '#f5f1e7', stall: 'linear-gradient(155deg, #fff5d8, #ffe7ad)', line: '#ae8644' },
  indoor: { ground: '#f3f6f9', stall: 'linear-gradient(155deg, #effaff, #d9eaf4)', line: '#6596aa' },
  indoor2: { ground: '#f4f7f4', stall: 'linear-gradient(155deg, #ffffff, #e8f4ed)', line: '#719b85' },
  cafeteria: { ground: '#faf3e8', stall: 'linear-gradient(155deg, #fffaf0, #f7dfbc)', line: '#b38b5a' },
  building8: { ground: '#f5f8ef', stall: 'linear-gradient(155deg, #fff9da, #e9f3ce)', line: '#8b9d5d' },
  building10: { ground: '#f3f0f7', stall: 'linear-gradient(155deg, #eee5f8, #d8c6e9)', line: '#9273ad' },
}

function OutdoorLandscape() {
  return <>
    <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 1600 980" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="lawn-texture" width="34" height="30" patternUnits="userSpaceOnUse">
          <path d="M8 19l-2-6m2 6l3-5M26 8l-1-4m1 4l2-3" stroke="#6eaa69" strokeWidth="1.4" opacity=".35" fill="none" />
        </pattern>
        <linearGradient id="lawn-color" x2="1" y2="1"><stop stopColor="#cce5b5"/><stop offset="1" stopColor="#a8d297"/></linearGradient>
      </defs>
      <rect x="30" y="136" width="1540" height="803" rx="28" fill="#eeeadf" />
      <path d="M195 437H1330M288 458V890M801 467V907" stroke="#faf8f1" strokeWidth="70" strokeLinecap="round" fill="none" />
      <rect x="376" y="715" width="470" height="220" rx="35" fill="url(#lawn-color)" stroke="#87b978" strokeWidth="3" />
      <rect x="376" y="715" width="470" height="220" rx="35" fill="url(#lawn-texture)" />
      <path d="M1200 392H1360Q1392 392 1392 416V867Q1392 913 1364 873L1173 450Q1150 392 1200 392Z" fill="#d3dce0" stroke="#b7c5cb" strokeWidth="3" />
    </svg>
    <div className="absolute left-[40%] top-[83%] text-[#356837] font-bold flex flex-col items-center" style={{fontSize:'1.6cqw'}}><span style={{fontSize:'2cqw'}}>♧</span>芝生</div>
    <div className="absolute left-[3%] top-[11%] flex gap-[1.4cqw] font-semibold text-slate-600" style={{fontSize:'1cqw'}}>
      <span>🟩 芝生</span><span>🟨 模擬店</span><span>🍽 飲食スペース</span>
    </div>
  </>
}

// 個別フロア図のない会場も出展一覧から案内する。
const ADDITIONAL_EXHIBITIONS: (ExhibitionInfo & { id: string })[] = [
  { id: 'PLAY', name: '遊びの広場', location: '10号館付近（屋外）', items: '詳細確認中' },
  { id: 'ENNICH', name: '縁日', items: 'ガチャガチャ・ミニゲーム', payPay: false },
  { id: 'MUSIC', name: '軽音楽部', items: 'ライブ', schedule: '1日目 10:00〜10:50／15:00〜15:50\n2日目 10:00〜10:50／13:50〜15:50', payPay: false },
  { id: 'POMP', name: 'ダンスサークルPOMP', items: 'ダンスパフォーマンス', payPay: false },
  { id: 'BINGO', name: 'ビンゴ', items: 'ビンゴカード販売・ビンゴ企画', price: 'ビンゴカード 1枚100円', payPay: false },
  { id: 'RB', name: 'レッドブル車展示', items: '車の展示・ドリンクのサンプリング', location: '屋外（詳細は会場でご確認ください）' },
]

const ADDITIONAL_STAGES: Room[] = ADDITIONAL_EXHIBITIONS.map(exhibition => ({
  ...exhibition, map: 'outdoor', role: 'stage', listOnly: true, x: 0, y: 0, w: 0, h: 0,
}))
const ALL_ROOMS = [...ROOMS, ...ADDITIONAL_STAGES]
const venueFor = (room: Room) => room.listOnly
  ? room.location ?? '会場は当日ご確認ください'
  : room.location ?? `${MAPS.find(map => map.id === room.map)!.title}${room.code ? ` ${room.code}` : ''}`

function ExhibitionDetails({ exhibition, location }: { exhibition: ExhibitionInfo; location: string }) {
  const rows = [
    { label: '出展名', value: exhibition.name },
    ...(exhibition.organizer ? [{ label: '団体名', value: exhibition.organizer }] : []),
    ...(exhibition.shopName ? [{ label: '店舗名', value: exhibition.shopName }] : []),
    { label: '場所', value: location },
    ...(exhibition.schedule ? [{ label: '開催予定', value: exhibition.schedule }] : []),
    ...(exhibition.hours ? [{ label: '開催時間', value: exhibition.hours }] : []),
    { label: '出展内容', value: exhibition.items ?? exhibition.food ?? '詳細確認中' },
    ...(exhibition.price ? [{ label: '料金', value: exhibition.price }] : []),
    ...(exhibition.notice ? [{ label: 'ご案内', value: exhibition.notice }] : []),
    ...(exhibition.payPay ? [{ label: 'お支払い', value: 'PayPay利用可能' }] : []),
  ]
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(row => (
        <div key={row.label} className="flex items-start gap-3">
          <dt className="w-16 shrink-0 text-slate-500 font-semibold">{row.label}</dt>
          <dd className="min-w-0 whitespace-pre-line break-words text-slate-800 font-semibold">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}


// Colour tones that bake a static CSS filter or group opacity into the fills, so swaying parts need no per-frame filter pass.
// Both are linear in sRGB, so the baked colours match the filtered/composited result (up to 8-bit rounding).
type Tone = (hex: string) => string
const keepTone: Tone = hex => hex
function toneRgb(hex: string, map: (rgb: number[]) => number[]) {
  const n = parseInt(hex.slice(1), 16)
  return '#' + map([n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255)).map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')
}
// The battle bamboo's former `filter: brightness(.45) saturate(.7)`.
const BATTLE_BAMBOO_TONE: Tone = hex => toneRgb(hex, rgb => {
  const [r, g, b] = rgb.map(v => v * .45), s = .7
  return [(.213 + .787 * s) * r + (.715 - .715 * s) * g + (.072 - .072 * s) * b, (.213 - .213 * s) * r + (.715 + .285 * s) * g + (.072 - .072 * s) * b, (.213 - .213 * s) * r + (.715 - .715 * s) * g + (.072 + .928 * s) * b]
})
// The battle canopy's former `filter: brightness(.92)`.
const BATTLE_WISTERIA_TONE: Tone = hex => toneRgb(hex, rgb => rgb.map(v => v * .92))
// The title scenery's former 65% group opacity over its paper (#f8f6ed), pre-mixed so the racemes can sway as separate layers.
const TITLE_SCENERY_TONE: Tone = hex => toneRgb(hex, rgb => [0xf8, 0xf6, 0xed].map((paper, i) => paper / 255 + (rgb[i] - paper / 255) * .65))

// ── Start screen bamboo backdrop (pure SVG — no image assets, works offline) ─
function BambooSide({ tone = keepTone }: { tone?: Tone }) {
  const stalks = [
    { x: 24, w: 22, fill: '#7eba90', node: '#639b77', o: 0.95, off: 40 },
    { x: 68, w: 13, fill: '#a5cfb0', node: '#8ab896', o: 0.8, off: 100 },
    { x: 106, w: 8, fill: '#c8e2ce', node: '#b0d2b8', o: 0.65, off: 20 },
    { x: 138, w: 5, fill: '#dceede', node: '#c8e2ce', o: 0.5, off: 70 },
  ]
  return (
    <>
      {stalks.map((s, i) => (
        <g key={i} opacity={s.o}>
          <rect x={s.x - s.w / 2} y={-12} width={s.w} height={924} rx={s.w / 2} fill={tone(s.fill)} />
          {Array.from({ length: 7 }).map((_, k) => (
            <rect key={k} x={s.x - s.w / 2 - 1.5} y={s.off + k * 150} width={s.w + 3} height={i < 2 ? 6 : 4} rx={3} fill={tone(s.node)} />
          ))}
        </g>
      ))}
      <g fill={tone('#8fc6a0')} opacity={0.85}>
        <path d="M35 120 Q65 108 92 116" stroke={tone('#7eba90')} strokeWidth={3} fill="none" />
        <ellipse cx={64} cy={104} rx={24} ry={6.5} transform="rotate(-26 64 104)" />
        <ellipse cx={86} cy={112} rx={26} ry={7} transform="rotate(-10 86 112)" />
        <ellipse cx={104} cy={124} rx={20} ry={6} transform="rotate(6 104 124)" />
        <ellipse cx={92} cy={438} rx={22} ry={6} transform="rotate(-14 92 438)" />
        <ellipse cx={112} cy={452} rx={18} ry={5} transform="rotate(4 112 452)" />
        <ellipse cx={56} cy={694} rx={22} ry={6} transform="rotate(-22 56 694)" />
        <ellipse cx={76} cy={706} rx={18} ry={5} transform="rotate(-4 76 706)" />
      </g>
    </>
  )
}

function BambooBackground() {
  const width = 'clamp(88px, 15vw, 190px)'
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <svg className="absolute left-0 top-0 h-full" style={{ width }} viewBox="0 0 160 900" preserveAspectRatio="xMinYMid slice">
        <BambooSide tone={TITLE_SCENERY_TONE} />
      </svg>
      <svg className="absolute right-0 top-0 h-full -scale-x-100" style={{ width }} viewBox="0 0 160 900" preserveAspectRatio="xMinYMid slice">
        <BambooSide tone={TITLE_SCENERY_TONE} />
      </svg>
    </div>
  )
}

// A canopy box whose racemes share the old one-SVG layout: viewBox 0 0 1440 300 with 'xMidYMin slice',
// expressed as one viewBox unit in CSS pixels (--wisteria-unit) so each raceme can be its own small layer.
const WISTERIA_GRID = { containerType: 'size', '--wisteria-unit': 'max(100cqw / 1440, 100cqh / 300)' } as CSSProperties

// Hanging wisteria raceme (藤棚) — pea-blossom pairs (旗弁+竜骨弁) on a curved
// rachis, opening wide and pale at the top and tapering into deep-purple buds.
// Each raceme sways as an HTML box (a compositor transform) instead of a <g> that repaints the whole SVG every frame.
function WisteriaCluster({ x, len, delay, hue, swayDur, tone = keepTone, opacity }: { x: number; len: number; delay: number; hue: 0 | 1; swayDur?: number; tone?: Tone; opacity?: number }) {
  const rows = Math.max(6, Math.floor(len / 16))
  const banner = (hue
    ? ['#ece5fa', '#d4c6f0', '#b39bdf', '#9075c7']
    : ['#f1ecfc', '#ddd1f5', '#c0abe7', '#9d82d1']).map(tone)
  const keel = (hue
    ? ['#b7a4e2', '#9d84d2', '#7d61b4', '#5d4a91']
    : ['#c9b8ea', '#ab93da', '#8a6bbe', '#6b539f']).map(tone)
  const bend = (x % 2 === 0 ? 1 : -1) * (6 + (x % 3) * 3)
  const wob = (i: number) => Math.sin(i * 1.7 + x) * 3
  // Box in viewBox units around the raceme with room to spare; it pivots on the rachis top (x, 0) like the old <g>.
  const left = x - 48, top = -8, width = 96, height = len + 56
  const unit = (n: number) => `calc(${n} * var(--wisteria-unit))`
  return (
    <div className="absolute" style={{ left: `calc(50% + ${left - 720} * var(--wisteria-unit))`, top: unit(top), width: unit(width), height: unit(height), opacity, transformOrigin: `50% ${(-top / height * 100).toFixed(3)}%`, animation: `sway ${swayDur ?? 5 + delay}s ${delay}s ease-in-out infinite both` }}>
    <svg className="w-full h-full" viewBox={`${left} ${top} ${width} ${height}`}>
      {/* rachis */}
      <path d={`M ${x} 0 Q ${x + bend} ${len * 0.5} ${x + bend * 0.5} ${len + 30}`} stroke={tone('#7d9a72')} strokeWidth={2.5} fill="none" />
      {/* leaflets at the top */}
      <ellipse cx={x - 14} cy={14} rx={13} ry={4.5} fill={tone('#8fc6a0')} transform={`rotate(-30 ${x - 14} 14)`} />
      <ellipse cx={x + 14} cy={18} rx={13} ry={4.5} fill={tone('#9bcaa8')} transform={`rotate(24 ${x + 14} 18)`} />
      <ellipse cx={x - 10} cy={26} rx={11} ry={4} fill={tone('#7fb591')} transform={`rotate(-58 ${x - 10} 26)`} />
      {/* flower rows */}
      {Array.from({ length: rows }).map((_, i) => {
        const t = i / (rows - 1)
        const cy = 26 + i * 16
        const cx = x + bend * (t * 0.6) + wob(i)
        const spread = 4 + (1 - t * 0.7) * 12
        const rx = 8 - t * 4
        const ry = 6 - t * 2.8
        const ci = Math.min(3, Math.floor(t * 4))
        const rot = 24 + t * 10
        return (
          <g key={i}>
            <ellipse cx={cx - spread} cy={cy} rx={rx} ry={ry} fill={banner[ci]} transform={`rotate(${-rot} ${cx - spread} ${cy})`} />
            <ellipse cx={cx - spread + rx * 0.45} cy={cy + ry * 0.55} rx={rx * 0.55} ry={ry * 0.6} fill={keel[ci]} transform={`rotate(${-rot} ${cx - spread} ${cy})`} />
            <ellipse cx={cx + spread} cy={cy + 3} rx={rx} ry={ry} fill={banner[ci]} transform={`rotate(${rot} ${cx + spread} ${cy + 3})`} />
            <ellipse cx={cx + spread - rx * 0.45} cy={cy + 3 + ry * 0.55} rx={rx * 0.55} ry={ry * 0.6} fill={keel[ci]} transform={`rotate(${rot} ${cx + spread} ${cy + 3})`} />
            {i % 2 === 0 && i < rows - 2 && (
              <ellipse cx={cx} cy={cy + 6} rx={rx * 0.8} ry={ry * 0.75} fill={keel[Math.max(0, ci - 1)]} />
            )}
          </g>
        )
      })}
      {/* tip buds */}
      <circle cx={x + bend * 0.45 - 4} cy={len + 27} r={4.2} fill={tone('#7a5cae')} />
      <circle cx={x + bend * 0.6 + 4} cy={len + 29} r={4} fill={tone('#7a5cae')} />
      <circle cx={x + bend * 0.55} cy={len + 34} r={3.6} fill={tone('#6b539f')} />
    </svg>
    </div>
  )
}

function WisteriaCanopy() {
  const clusters = [
    { x: 60, len: 180 }, { x: 150, len: 230 }, { x: 240, len: 150 },
    { x: 380, len: 210 }, { x: 520, len: 160 }, { x: 640, len: 225 },
    { x: 800, len: 225 }, { x: 920, len: 160 }, { x: 1060, len: 210 },
    { x: 1200, len: 150 }, { x: 1290, len: 230 }, { x: 1380, len: 180 },
  ]
  return (
    <div className="absolute top-0 left-0 w-full overflow-hidden pointer-events-none" style={{ ...WISTERIA_GRID, height: 'clamp(160px, 24vh, 280px)' }} aria-hidden="true">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMin slice">
        <rect x={-10} y={-4} width={1460} height={12} rx={6} fill={TITLE_SCENERY_TONE('#7a9b82')} opacity={0.45} />
      </svg>
      {clusters.map((c, i) => (
        <WisteriaCluster key={i} x={c.x} len={c.len} delay={(i % 4) * 0.7} hue={(i % 2) as 0 | 1} tone={TITLE_SCENERY_TONE} />
      ))}
    </div>
  )
}

// ── Start Screen ───────────────────────────────────────────────────────────
function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <main className="festival-title">
      <div className="festival-title-scenery" aria-hidden="true">
        <BambooBackground />
        <WisteriaCanopy />
      </div>
      <div className="festival-title-content">
        <p className="festival-title-university">高崎健康福祉大学</p>
        <div className="festival-title-scene">
          <div className="festival-title-heading">
            <p className="festival-title-invitation">りゅうりゅうくんと巡る。</p>
            <h1>藤龍祭</h1>
            <p className="festival-title-subtitle">出展紹介アドベンチャー</p>
          </div>
          <img className="festival-title-mascot" src={shinryuIcon} alt="藤の花を手にしたりゅうりゅう" draggable={false} />
        </div>
        <p className="festival-title-copy">気になる屋台も、はじめての出会いも。<br />スタンプ帳を片手に、お祭りを歩こう。</p>
        <button type="button" className="festival-title-start" onClick={onStart}>
          <span>冒険をはじめる</span><span aria-hidden="true">→</span>
        </button>
        <p className="festival-title-note">ブースをめぐって、スタンプを集めよう</p>
      </div>
    </main>
  )
}

export default function App({ kpalPreview, oniPreview, takoPreview, moriPreview, recruitmentPreview, indoorGachaPreview, pastChapterPreview, magicPreview, pastMapPreview, departmentPreview, dragonPreview }: { kpalPreview?: { reward: GachaReward; onFinish: (won: boolean) => void }; oniPreview?: { checkpoint?: 1 | 2; onFinish: (won: boolean) => void }; takoPreview?: { checkpoint?: TakoPreviewStart; onFinish: (won: boolean) => void }; moriPreview?: { checkpoint?: 1 | 2; onFinish: (won: boolean) => void }; recruitmentPreview?: { nextId?: string }; indoorGachaPreview?: boolean; pastChapterPreview?: boolean | 'door'; magicPreview?: boolean; pastMapPreview?: boolean | 'entrance' | 'recruitment' | 'dragon-return'; dragonPreview?: { nearDefeat?: boolean; onFinish: (won: boolean) => void }; departmentPreview?: { kind: 'external'; onFinish: (won: boolean) => void } } = {}) {
  // The time hole art (about 100MB once decoded) is not prepared at launch. The past map starts it from the dragon's
  // unlock, the shooter loads it itself (behind its loading screen) on any other entry, and the recovery and
  // developer dialogs below prepare it too.
  const [savedScreen, setScreen] = useReloadState<'start' | 'map' | 'time-hole' | 'time-hole-boss' | 'subspace' | 'utsuro-battle' | 'utsuro-defeat'>('app.screen', 'start')
  const screen = !DEVELOPER_MENU_ENABLED && savedScreen !== 'map' ? 'start' : savedScreen
  const [fadeOut, setFadeOut] = useState(false)
  const [restoredProgress, setRestoredProgress] = useState<StoryProgress | undefined>()
  const [restoreRevision, setRestoreRevision] = useState(0)
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const latestProgress = useRef<StoryProgress | null>(null)
  const captureProgress = useCallback((progress: StoryProgress) => { latestProgress.current = progress }, [])
  const getRecoveryProgress = () => {
    if (latestProgress.current) return latestProgress.current
    try { return readProgress(localStorage.getItem(SAVE_KEY), ALL_ROOMS) }
    catch { return readProgress(null, ALL_ROOMS) }
  }
  const restoreProgress = (progress: StoryProgress) => {
    // Discard transient scenes from the old game before mounting the restored game.
    try {
      const prefix = `ryuryu-view-v1:${window.location.pathname}:`
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i)
        if (key?.startsWith(prefix)) sessionStorage.removeItem(key)
      }
    } catch { /* Recovery must also work when browser storage is unavailable. */ }
    latestProgress.current = progress
    setRestoredProgress(progress)
    setRestoreRevision(value => value + 1)
    setDeveloperSkip(null)
    setFadeOut(false)
    setScreen('map')
  }

  const [developerSkip, setDeveloperSkip] = useState<{ destination: DeveloperDestination; revision: number } | null>(null)
  const [developerOpen, setDeveloperOpen] = useState(false)
  // A restored code (or a developer skip) can reach the time hole at once, so prepare its art while that dialog is
  // open; once it is cached (or preparing) this returns at once.
  useEffect(() => { if (recoveryOpen || developerOpen) void prepareTimeHoleArt().catch(() => {}) }, [recoveryOpen, developerOpen])

  const skipTo = (destination: DeveloperDestination) => {
    if (!DEVELOPER_MENU_ENABLED) return
    setDeveloperSkip(previous => ({ destination, revision: (previous?.revision ?? 0) + 1 }))
    setDeveloperOpen(false)
    setScreen('map')
  }

  const handleStart = useCallback(() => {
    setFadeOut(true)
    setTimeout(() => setScreen('map'), 500)
  }, [])

  // The separate local review page uses the real battle without changing saved progress.
  if (screen === 'time-hole' || screen === 'time-hole-boss' || screen === 'subspace' || screen === 'utsuro-battle' || screen === 'utsuro-defeat') return <TimeHoleAdventure previewUtsuroDefeat={screen === 'utsuro-defeat'} previewBattle={screen === 'utsuro-battle'} previewSubspace={screen === 'subspace'} previewBoss={screen === 'time-hole-boss'} onExit={() => { setFadeOut(false); setScreen('start') }} exitLabel="タイトルへ戻る" />
  if (import.meta.env.DEV && dragonPreview) return <PastBattle stop={PAST_STOPS.find(stop => stop.id === 'PAST-DRAGON')!} oniJoined
    previewDragonDefeat={dragonPreview.nearDefeat} onFinish={dragonPreview.onFinish} onEscape={() => dragonPreview.onFinish(false)} />
  if (import.meta.env.DEV && departmentPreview) return <PastBattle stop={PAST_STOPS.find(stop => departmentFor(stop.id) === departmentPreview.kind)!} oniJoined formation={['ryu', 'A10', 'C4']} onFinish={departmentPreview.onFinish} onEscape={() => departmentPreview.onFinish(false)} />
  if (import.meta.env.DEV && takoPreview) return <PastBattle stop={PAST_STOPS.find(stop => stop.id === 'PAST-ONI')!} oniJoined={false}
    previewTako={takoPreview.checkpoint} onFinish={takoPreview.onFinish} onEscape={() => takoPreview.onFinish(false)} />
  if (import.meta.env.DEV && pastMapPreview) return <MapScreen developerDestination="past-entry" pastPreview pastMapPreview={pastMapPreview} />
  if (import.meta.env.DEV && magicPreview) return <MapScreen developerDestination="MAGIC" magicPreview />
  if (import.meta.env.DEV && pastChapterPreview) {
    return <MapScreen developerDestination={pastChapterPreview === 'door' ? 'past-entry' : 'MAGIC'} pastPreview />
  }
  if (import.meta.env.DEV && indoorGachaPreview) {
    return <MapScreen developerDestination="KPAL-INDOOR" gachaPreview />
  }
  if (import.meta.env.DEV && recruitmentPreview) {
    return <MapScreen recruitmentPreview={recruitmentPreview} />
  }
  if (import.meta.env.DEV && moriPreview) {
    return <Battle room={ROOMS.find(room => room.id === 'A10')!} recruited={[]} hasStampBook canEscape={false}
      previewPotato={moriPreview.checkpoint} onFinish={moriPreview.onFinish} onEscape={() => {}} />
  }
  if (import.meta.env.DEV && kpalPreview) {
    return <Battle room={ROOMS.find(room => room.id === 'C4')!} recruited={['A10']} hasStampBook canEscape={false}
      previewReward={kpalPreview.reward} onFinish={kpalPreview.onFinish} onEscape={() => {}} />
  }
  if (import.meta.env.DEV && oniPreview) {
    return <Battle room={ROOMS.find(room => room.id === 'B2')!} recruited={['A10', 'C4']} hasStampBook canEscape
      previewAssembly={oniPreview.checkpoint} onFinish={oniPreview.onFinish} onEscape={() => oniPreview.onFinish(false)} />
  }

  return <>
    {screen === 'start' ? (
      <div style={{ opacity: fadeOut ? 0 : 1, transition: 'opacity 0.5s ease' }}>
        <StartScreen onStart={handleStart} />
      </div>
    ) : <MapScreen key={`${restoreRevision}:${developerSkip?.revision ?? 0}`} developerDestination={developerSkip?.destination} initialProgress={restoredProgress} onProgressSnapshot={captureProgress} onOpenRecovery={() => setRecoveryOpen(true)} />}
    {recoveryOpen && <RecoveryTools getProgress={getRecoveryProgress} onRestore={restoreProgress} rooms={ALL_ROOMS} onClose={() => setRecoveryOpen(false)} />}
    {DEVELOPER_MENU_ENABLED && <div className="fixed top-3 left-3 z-[100] max-h-[calc(100dvh-1.5rem)] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-slate-600 bg-slate-950 p-2 text-white shadow-lg">
      <button type="button" aria-expanded={developerOpen} aria-controls="developer-skip-panel"
        onClick={() => setDeveloperOpen(open => !open)} className="rounded-lg px-3 py-2 text-xs font-bold hover:bg-slate-800">
        開発者メニュー {developerOpen ? '閉じる' : '開く'}
      </button>
      {developerOpen && <div id="developer-skip-panel" className="flex w-72 max-w-full flex-col gap-2 p-2">
        <p className="text-xs leading-relaxed text-slate-300">選んだ戦闘や場面に進みます。保存済みの進行もこの状態に置き換わります。</p>
        <button type="button" onClick={() => { setDeveloperOpen(false); setScreen('time-hole') }} className="rounded-lg bg-teal-800 px-3 py-3 text-sm font-bold hover:bg-teal-700">タイムホールで飛ぶ（進行は変更しません）</button>
        <button type="button" onClick={() => { setDeveloperOpen(false); setScreen('time-hole-boss') }} className="rounded-lg bg-teal-800 px-3 py-3 text-sm font-bold hover:bg-teal-700">タイムホールの中ボス戦から開始（進行は変更しません）</button>
        <button type="button" onClick={() => { setDeveloperOpen(false); setScreen('subspace') }} className="rounded-lg bg-violet-800 px-3 py-3 text-sm font-bold hover:bg-violet-700">亜空間への移行演出（進行は変更しません）</button>
        <button type="button" onClick={() => { setDeveloperOpen(false); setScreen('utsuro-battle') }} className="rounded-lg bg-violet-800 px-3 py-3 text-sm font-bold hover:bg-violet-700">ウツロ戦の開始へ（進行は変更しません）</button>
        <button type="button" onClick={() => { setDeveloperOpen(false); setScreen('utsuro-defeat') }} className="rounded-lg bg-violet-800 px-3 py-3 text-sm font-bold hover:bg-violet-700">ウツロ撃破〜エンディング（進行は変更しません）</button>
        <button type="button" onClick={() => skipTo('A10')} className="rounded-lg bg-emerald-700 px-3 py-3 text-sm font-bold hover:bg-emerald-600">すけっと戦の直前へ（A10）</button>
        <button type="button" onClick={() => skipTo('C4')} className="rounded-lg bg-purple-700 px-3 py-3 text-sm font-bold hover:bg-purple-600">屋外KPAL戦の直前へ（C4）</button>
        <button type="button" onClick={() => skipTo('B2')} className="rounded-lg bg-red-800 px-3 py-3 text-sm font-bold hover:bg-red-700">学友会の鬼戦の直前へ（B2）</button>
        <button type="button" onClick={() => skipTo('indoor-entry')} className="rounded-lg bg-amber-800 px-3 py-3 text-sm font-bold hover:bg-amber-700">室内編へ（鬼に勝利後の会話から）</button>
        <button type="button" onClick={() => skipTo('indoor-third-battle')} className="rounded-lg bg-emerald-800 px-3 py-3 text-sm font-bold hover:bg-emerald-700">室内3つ目のバトルへ</button>
        <button type="button" onClick={() => skipTo('KPAL-INDOOR')} className="rounded-lg bg-pink-800 px-3 py-3 text-sm font-bold hover:bg-pink-700">室内KPALのガチャへ（3勝後）</button>
        <button type="button" onClick={() => skipTo('MAGIC')} className="rounded-lg bg-indigo-800 px-3 py-3 text-sm font-bold hover:bg-indigo-700">地球版 魔法学園の直前へ（204教室）</button>
        <button type="button" onClick={() => skipTo('magic-finale')} className="rounded-lg bg-indigo-800 px-3 py-3 text-sm font-bold hover:bg-indigo-700">魔法学園のグランドフィナーレマジック直前へ</button>
        <button type="button" onClick={() => skipTo('past-smoke')} className="rounded-lg bg-teal-900 px-3 py-3 text-sm font-bold hover:bg-teal-800">過去の黒煙浄化へ（3つのミニゲーム）</button>
        <button type="button" onClick={() => skipTo('past-entry')} className="rounded-lg bg-amber-900 px-3 py-3 text-sm font-bold hover:bg-amber-800">過去編の扉へ（ハプニング後）</button>
        <p className="border-t border-slate-700 pt-2 text-xs font-black tracking-wider text-violet-200">2002年・紫祭</p>
        <button type="button" onClick={() => skipTo('PAST-GATE')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">入口の実行委員戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-HQ')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">本部メンバー戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-ENTRANCE')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">エントランスの本部・案内担当戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-ONI')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">過去の学友会の鬼戦の直前へ</button>
        <button type="button" onClick={() => skipTo('past-oni-last-hit')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">あと一撃で学友会の鬼を撃破（加入・編成チュートリアル確認）</button>
        <button type="button" onClick={() => skipTo('past-tako-before')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">学友会のタコ登場直前から開始</button>
        <button type="button" onClick={() => skipTo('PAST-INTERNAL')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">内部部門戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-EXTERNAL')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">外部部門戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-PUBLICITY')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">広報部門戦の直前へ</button>
        <button type="button" onClick={() => skipTo('PAST-DRAGON')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">大行列ドラゴン戦の直前へ</button>
        <button type="button" onClick={() => skipTo('past-dragon-after')} className="rounded-lg bg-violet-900 px-3 py-3 text-sm font-bold hover:bg-violet-800">大行列ドラゴン撃破後へ</button>
        <p className="text-xs text-slate-300">KPALではすけっと、学友会ではすけっと・エリーちゃん加入済みです。</p>
      </div>}
    </div>}
  </>
}

// ── Facility glyphs ─────────────────────────────────────────────────────────
function FacilityGlyph({ room }: { room: Room }) {
  const box = (bg: string, fg: string, icon: string, label?: string) => (
    <div className="w-full h-full flex flex-col items-center justify-center rounded-[0.4cqw] gap-[0.3cqw]"
      style={{ background: bg, color: fg }}>
      <span style={{ fontSize: '2.4cqw', lineHeight: 1 }}>{icon}</span>
      {label && <span className="font-bold" style={{ fontSize: '1cqw', lineHeight: 1.1 }}>{label}</span>}
    </div>
  )
  switch (room.fac) {
    case 'wc-w':  return box('#dc2626', '#fff', '🚺')
    case 'wc-m':  return box('#2563eb', '#fff', '🚹')
    case 'wc-mw': return (
      <div className="w-full h-full flex flex-col rounded-[0.4cqw] overflow-hidden">
        <div className="flex-1 flex items-center justify-center" style={{ background:'#2563eb', fontSize:'1.8cqw' }}>🚹</div>
        <div className="flex-1 flex items-center justify-center" style={{ background:'#dc2626', fontSize:'1.8cqw' }}>🚺</div>
      </div>
    )
    case 'ev':    return box('#cbd5e1', '#475569', '', 'EV')
    case 'aed':   return box('#fff', '#dc2626', '❤️', 'AED')
    case 'aid':   return box('#e0f2fe', '#0f172a', '⛑️', room.name)
    case 'stairs':return (
      <div className="w-full h-full rounded-[0.4cqw] border-2 flex flex-col justify-around p-[0.4cqw]" style={{ borderColor:'#94a3b8', background:'#fff' }}>
        {[0,1,2,3].map(i=>(<div key={i} style={{ height:'0.5cqw', background:'#cbd5e1' }} />))}
      </div>
    )
    case 'door':  return (
      <div className="w-full h-full flex items-center justify-center rounded-[0.3cqw] border-2 border-dashed" style={{ borderColor:'#334155', background:'#f8fafc' }}>
        <span className="font-bold text-slate-700" style={{ fontSize:'1cqw' }}>🚪 {room.name}</span>
      </div>
    )
    case 'gate':  return (
      <div className="w-full h-full flex items-center justify-center rounded-[0.4cqw]" style={{ background:'#dc2626', color:'#fff', writingMode:'vertical-rl' }}>
        <span className="font-black tracking-widest" style={{ fontSize:'1.8cqw' }}>{room.name}</span>
      </div>
    )
    case 'foodspace': return (
      <div className="w-full h-full rounded-[0.4cqw] flex items-center justify-center p-[0.6cqw] text-center" style={{ background:'#fff3d5', color:'#785629', border:'2px solid #d9b878', boxShadow:'0 3px 8px #78562912' }}>
        <span className="font-bold" style={{ fontSize:'1.3cqw', lineHeight:1.3 }}>🍽️ {room.name}</span>
      </div>
    )
    case 'hq': return box('#fef3c7', '#78350f', '⛺', room.name)
    case 'police': return box('#dbeafe', '#1e3a8a', '👮', room.name)
    case 'fire':   return box('#fee2e2', '#991b1b', '🚒', room.name)
    default:       return box('#e2e8f0', '#334155', '📍', room.name)
  }
}

// Mobile pan/zoom: on small screens the floor plan keeps a readable fixed width
// and the surrounding container scrolls (swipe / drag) instead of shrinking.
const MAP_CANVAS_WIDTH = 1200
const ZOOM_MIN = 0.3
const ZOOM_MAX = 1.6
const ZOOM_STEP = 0.15
const CAFETERIA_ZOOM = 0.45

function MapScreen({ initialProgress, onProgressSnapshot, onOpenRecovery, developerDestination, recruitmentPreview, gachaPreview, pastPreview, magicPreview, pastMapPreview }: { initialProgress?: StoryProgress; onProgressSnapshot?: (progress: StoryProgress) => void; onOpenRecovery?: () => void; developerDestination?: DeveloperDestination; recruitmentPreview?: { nextId?: string }; gachaPreview?: boolean; pastPreview?: boolean; magicPreview?: boolean; pastMapPreview?: boolean | 'entrance' | 'recruitment' | 'dragon-return' }) {
  const isolatedRecruitment = import.meta.env.DEV ? recruitmentPreview : undefined
  const isolatedGacha = import.meta.env.DEV && gachaPreview
  const isolatedMagic = import.meta.env.DEV && magicPreview
  const isolatedPast = import.meta.env.DEV && pastPreview
  const skipDestination = DEVELOPER_MENU_ENABLED ? developerDestination : undefined
  const viewKey = (name: string) => isolatedRecruitment || isolatedGacha || isolatedMagic || isolatedPast ? null : `map.${name}`
  const oniCheckpoint = skipDestination === 'past-tako-before' ? 'before-tako' : skipDestination === 'past-oni-last-hit' ? 'oni-defeat' : undefined
  const [saved] = useState(() => {
    if (isolatedRecruitment) return developerProgress('A10')
    if (isolatedPast && pastMapPreview === 'dragon-return') return { ...developerProgress('PAST-DRAGON'),
      pastProgress: { ...developerProgress('PAST-DRAGON').pastProgress, cleared: PAST_STOPS.map(stop => stop.id), activeMap: 'indoor', dragonGateReturn: 'warning', formationTutorialSeen: true, oniRecruitment: 'joined' } satisfies PastProgress }
    if (isolatedPast && pastMapPreview === 'recruitment') return { ...developerProgress('past-entry'),
      pastProgress: { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI'], activeMap: 'indoor', entranceSeen: true, oniRecruitment: 'conversation' } satisfies PastProgress }
    if (isolatedPast && pastMapPreview === 'entrance') return { ...developerProgress('past-entry'),
      pastProgress: { cleared: ['PAST-GATE', 'PAST-HQ'], activeMap: 'outdoor' } satisfies PastProgress }
    if (skipDestination) return developerProgress(skipDestination)
    if (initialProgress) return initialProgress
    try { return readProgress(localStorage.getItem(SAVE_KEY), ALL_ROOMS) }
    catch { return readProgress(null, ALL_ROOMS) }
  })
  const [indoorKpalInvitationSeen, setIndoorKpalInvitationSeen] = useState(saved.indoorKpalInvitationSeen === true)
  const [endingSeen, setEndingSeen] = useState(saved.endingSeen === true)
  const [indoorEntry, setIndoorEntry] = useState<IndoorEntryStep | null>(saved.indoorEntry ?? null)
  const [pastEntry, setPastEntry] = useState<PastEntryStep | null>(isolatedPast && pastMapPreview ? 'map' : saved.pastEntry ?? null)
  const [pastMapRevealed, setPastMapRevealed] = useState(false)
  const [pastProgress, setPastProgress] = useState<PastProgress>(() => saved.pastProgress ?? emptyPastProgress())
  const [savedActiveMap, setActiveMap] = useReloadState<MapId>(viewKey('activeMap'), () => saved.activeMap ?? (saved.endingSeen ? 'indoor2' : saved.pastEntry || saved.indoorEntry === 'guide' || skipDestination === 'indoor-third-battle' || skipDestination === 'KPAL-INDOOR' || skipDestination === 'MAGIC' || skipDestination === 'magic-finale' ? 'indoor2'
    : saved.indoorEntry === 'arrival' || saved.indoorEntry === 'tutorial' ? 'indoor2' : 'outdoor'), !skipDestination)
  const mapTutorialOpen = indoorEntry === 'tutorial'
  const mapInteractionBlocked = indoorEntry !== null && indoorEntry !== 'guide'
  const indoorBoothRef = useRef<HTMLDivElement>(null)
  const indoorSwitchRef = useRef<HTMLButtonElement>(null)
  const mobileMapSwitchRef = useRef<HTMLSelectElement>(null)
  const [cleared, setCleared] = useState<Set<string>>(() => new Set(saved.cleared))
  const activeMap = isMapUnlocked(savedActiveMap, cleared, endingSeen) ? savedActiveMap : 'outdoor'
  const [recruited, setRecruited] = useState<NormalCompanionId[]>(saved.recruited ?? [])
  const [formation, setFormation] = useState<PartyId[] | undefined>(saved.formation ?? saved.pastProgress?.formation)
  const [formationTutorialSeen, setFormationTutorialSeen] = useState(saved.formationTutorialSeen === true || saved.pastProgress?.formationTutorialSeen === true)
  const [formationOpen, setFormationOpen] = useReloadState(viewKey('formationOpen'), false, !skipDestination)
  const [boothRecruitment, setBoothRecruitment] = useReloadState<BoothRecruitment | null>(viewKey('boothRecruitment'), saved.pendingRecruitment ?? null, !skipDestination)
  const [pendingNextId, setPendingNextId] = useReloadState<string | null>(viewKey('pendingNextId'), null, !skipDestination)
  const roster = storyRoster({ cleared: [...cleared], recruited, pastProgress })
  const needsFormationTutorial = formationUnlocked(roster) && !formationTutorialSeen
  const confirmFormation = (members: PartyId[]) => {
    setFormation(normalizeFormation(members, roster))
    setFormationTutorialSeen(true)
  }
  const battleFinished = useRef(false)
  const indoorKpalRoom = ROOMS.find(room => room.id === 'KPAL-INDOOR')!
  const kpalGuideReady = !cleared.has(indoorKpalRoom.id) && lockReasons(indoorKpalRoom, ALL_ROOMS, cleared, endingSeen).length === 0
  const guidedIndoorBooth = kpalGuideReady ? indoorKpalRoom.id : indoorEntry === 'guide' ? FIRST_INDOOR_BATTLE : null
  const firstBattleDone = cleared.has('A6')
  const [storyEvent, setStoryEvent] = useReloadState<{ id: string; stars?: number; nextId?: string } | null>(viewKey('storyEvent'), () => isolatedRecruitment ? { id: 'A10', stars: 3, nextId: isolatedRecruitment.nextId } : skipDestination === 'indoor-entry' ? { id: 'B2', stars: 3 } : null, !skipDestination)
  const [recruitment, setRecruitment] = useReloadState<{ companionId: Exclude<PartyId, 'ryu'>; nextId?: string } | null>(viewKey('recruitment'), null, !skipDestination)
  const [indoorGachaStage, setIndoorGachaStage] = useReloadState<'intro' | 'transition' | 'game' | null>(viewKey('indoorGachaStage'), null, !skipDestination)
  const indoorGachaOpen = indoorGachaStage === 'transition' || indoorGachaStage === 'game'
  useEffect(() => {
    if (!indoorGachaOpen) return
    const mapAudio = getFestivalAudio()
    if (!mapAudio) return
    const previouslyMuted = mapAudio.isMuted()
    mapAudio.setMuted(true)
    return () => { mapAudio.setMuted(!(readBgmPreference() ?? !previouslyMuted)) }
  }, [indoorGachaOpen])
  const [saveFailed, setSaveFailed] = useState(false)
  const mapSwitchUnlocked = cleared.has('B2') // 学友会執行部のクリアで会場切り替えを解放
  const switchMap = (map: MapId) => {
    if (!isMapUnlocked(map, cleared, endingSeen)) return
    setActiveMap(map)
    if (mapTutorialOpen && map === 'indoor2') setIndoorEntry('guide')
  }
  const [stars, setStars] = useState<Record<string, number>>(saved.stars)
  const [savedSelected, setSelected] = useReloadState<Room | null>(viewKey('selected'), () => ALL_ROOMS.find(room => room.id === (skipDestination === 'indoor-third-battle' ? 'LOCOMO' : skipDestination)) ?? null, !skipDestination)
  const selected = ALL_ROOMS.find(room => room.id === savedSelected?.id) ?? null
  const [savedPlaying, setPlaying] = useReloadState<string | null>(viewKey('playing'), skipDestination === 'magic-finale' ? 'MAGIC' : null, !skipDestination)
  const playingRoom = ALL_ROOMS.find(room => room.id === savedPlaying)
  const playing = playingRoom && !lockReasons(playingRoom, ALL_ROOMS, cleared, endingSeen).length ? savedPlaying : null
  const [result, setResult] = useReloadState<{ won: boolean; stars: number; hpRatio: number; companionId?: NormalCompanionId } | null>(viewKey('result'), null, !skipDestination)

  // First-visit notice (BGM opt-in) shows on the white screen, then the
  // cloud-reveal entrance plays once the visitor has chosen
  const [noticeOpen, setNoticeOpen] = useReloadState(viewKey('noticeOpen'), !skipDestination && !isolatedRecruitment && readBgmPreference() === null, !skipDestination)
  useLayoutEffect(() => {
    if (noticeOpen) return
    // Restore before child scene effects select their music. If autoplay is
    // blocked, recoverAudioContext retries on the first tap or key press.
    restoreFestivalAudio(pastEntry === 'arrival' || pastEntry === 'map' ? 'past' : 'present')
  }, [noticeOpen, pastEntry])
  const [entering, setEntering] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useReloadState(viewKey('welcomeOpen'), !firstBattleDone, !skipDestination)    // りゅうりゅうくんの歓迎会話
  const [guideTutorial, setGuideTutorial] = useReloadState(viewKey('guideTutorial'), false)  // 歓迎会話後のチュートリアルブース誘導 (初戦開始まで表示, !skipDestination)
  const [stampBookOpen, setStampBookOpen] = useReloadState(viewKey('stampBookOpen'), false, !skipDestination)
  const [exhibitionsOpen, setExhibitionsOpen] = useReloadState(viewKey('exhibitionsOpen'), false, !skipDestination)
  const beginExploring = (withBgm: boolean) => {
    setFestivalAudioEnabled(withBgm, pastEntry === 'arrival' || pastEntry === 'map' ? 'past' : 'present')
    setNoticeOpen(false)
    setEntering(true)
    window.setTimeout(() => setEntering(false), 1700)
  }

  useEffect(() => {
    if (pastEntry !== 'chapter' || pastMapRevealed || noticeOpen || entering) return
    const audio = getFestivalAudio()
    // Keep the current phrase when handing off from the magic show.
    audio?.setBattleStyle(ROOM_BGM.MAGIC, false)
    audio?.setIntensity('battle')
    return () => { getFestivalAudio()?.setIntensity('map') }
  }, [pastEntry, pastMapRevealed, noticeOpen, entering])

  const pastMapMusic = pastEntry === 'arrival' || pastEntry === 'map' || (pastEntry === 'chapter' && pastMapRevealed)
  const pastDarkness = endingSeen ? 0 : pastCorruptionLevel(pastProgress)
  useEffect(() => {
    // Remember the stage even before the player opts into audio, including saves.
    setPastMusicCorruption(pastDarkness)
  }, [pastDarkness])
  useEffect(() => {
    if (noticeOpen || entering) return
    const audio = getFestivalAudio()
    audio?.setMapTheme(pastMapMusic ? 'past' : 'present')
    // Begin the new theme as the map appears through the light, before the dialogue.
    if (pastMapMusic && pastMapRevealed) audio?.fadeBgm(1, 2400)
  }, [pastMapMusic, pastMapRevealed, noticeOpen, entering])

  const isMobile = useIsMobile()
  const compactMapSwitcher = useIsMobile(640)
  const [zoom, setZoom] = useState(() => typeof window === 'undefined' ? 1 : window.innerWidth < 768 ? 0.6 : Math.min(1, (window.innerWidth - 48) / MAP_CANVAS_WIDTH, (window.innerHeight - 190) / (MAP_CANVAS_WIDTH * 980 / 1600)))
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const prevZoom = useRef(zoom)
  const drag = useRef<{ x: number; y: number; sl: number; st: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)

  // Keep the viewport centre stable while zooming
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el && prevZoom.current !== zoom) {
      const ratio = zoom / prevZoom.current
      el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * ratio - el.clientWidth / 2
      el.scrollTop = (el.scrollTop + el.clientHeight / 2) * ratio - el.clientHeight / 2
    }
    prevZoom.current = zoom
  }, [zoom])

  // 2号館2階は45%で開き、ほかの会場へ戻るときは元の倍率に戻す。
  const zoomBeforeCafeteria = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (activeMap === 'cafeteria' && zoomBeforeCafeteria.current === null) {
      zoomBeforeCafeteria.current = zoom
      setZoom(CAFETERIA_ZOOM)
    } else if (activeMap !== 'cafeteria' && zoomBeforeCafeteria.current !== null) {
      setZoom(zoomBeforeCafeteria.current)
      zoomBeforeCafeteria.current = null
    }
  }, [activeMap]) // eslint-disable-line react-hooks/exhaustive-deps

  // Start each map centred when panning is active
  useEffect(() => {
    const el = scrollRef.current
    if (el && isMobile) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
      el.scrollTop = 0
    }
  }, [activeMap, isMobile])

  useEffect(() => {
    if (noticeOpen || entering) return
    if (mapTutorialOpen) {
      const control = compactMapSwitcher ? mobileMapSwitchRef.current : indoorSwitchRef.current
      // Keep the native selection menu closed until the player taps it.
      control?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    if (guidedIndoorBooth && activeMap === 'indoor2') {
      const booth = indoorBoothRef.current
      const viewport = scrollRef.current
      if (booth && viewport) {
        const rect = booth.getBoundingClientRect()
        const bounds = viewport.getBoundingClientRect()
        viewport.scrollTo({
          left: viewport.scrollLeft + rect.left - bounds.left - (viewport.clientWidth - rect.width) / 2,
          top: viewport.scrollTop + rect.top - bounds.top - (viewport.clientHeight - rect.height) / 2,
        })
        booth.focus({ preventScroll: true })
      }
    }
  }, [guidedIndoorBooth, mapTutorialOpen, activeMap, isMobile, compactMapSwitcher, noticeOpen, entering])

  // Mouse drag-to-pan (touch devices scroll natively)
  const onPanStart = (e: React.PointerEvent) => {
    const el = scrollRef.current
    if (!el || e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop, moved: false }
  }
  const onPanMove = (e: React.PointerEvent) => {
    const d = drag.current
    const el = scrollRef.current
    if (!d || !el) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true
    el.scrollLeft = d.sl - dx
    el.scrollTop = d.st - dy
  }
  const onPanEnd = () => {
    if (drag.current?.moved) suppressClick.current = true
    drag.current = null
  }
  const onMapClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      suppressClick.current = false
      e.preventDefault()
      e.stopPropagation()
    }
  }

  useEffect(() => {
    if (isolatedRecruitment || isolatedGacha || isolatedPast || isolatedMagic) return
    const progress: StoryProgress = { cleared: [...cleared], stars, activeMap,
      recruited: recruited.length ? recruited : undefined, formation, formationTutorialSeen: formationTutorialSeen || undefined,
      pendingRecruitment: boothRecruitment ?? undefined, indoorKpalInvitationSeen, endingSeen: endingSeen || undefined, indoorEntry: indoorEntry ?? undefined, pastEntry: pastEntry ?? undefined, pastProgress: pastEntry || endingSeen ? pastProgress : undefined }
    onProgressSnapshot?.(progress)
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(progress))
      setSaveFailed(false)
    } catch { setSaveFailed(true) }
  }, [cleared, stars, activeMap, recruited, formation, formationTutorialSeen, boothRecruitment, indoorKpalInvitationSeen, endingSeen, indoorEntry, pastEntry, pastProgress, isolatedRecruitment, isolatedGacha, isolatedPast, isolatedMagic, onProgressSnapshot])

  const getStatus = useCallback((room: Room): StageStatus => {
    if (lockReasons(room, ALL_ROOMS, cleared, endingSeen).length) return 'locked'
    return cleared.has(room.id) ? 'cleared' : 'available'
  }, [cleared, endingSeen])

  const awardStamp = (id: string, earned?: number) => {
    setCleared(prev => recordClear(ALL_ROOMS, prev, id))
    if (id === FIRST_INDOOR_BATTLE) setIndoorEntry(null)
    if (earned) setStars(prev => ({ ...prev, [id]: Math.max(prev[id] ?? 0, earned) }))
  }
  const startGame = (room: Room) => {
    if (lockReasons(room, ALL_ROOMS, cleared, endingSeen).length) return
    setSelected(null)
    if (!isMapUnlocked(room.map, cleared, endingSeen)) return
    setActiveMap(room.map)
    setResult(null)
    setPlaying(null)
    if (room.id === 'KPAL-INDOOR') {
      setIndoorGachaStage('intro')
      return
    }
    battleFinished.current = false
    setPlaying(room.id); setResult(null); setGuideTutorial(false)
  }

  const openNextBooth = (room: Room) => {
    if (!isMapUnlocked(room.map, cleared, endingSeen) || lockReasons(room, ALL_ROOMS, cleared, endingSeen).length) return
    setActiveMap(room.map)
    // Show Ellie's invitation on the map before opening the newly unlocked booth.
    if (room.id === 'KPAL-INDOOR' && !indoorKpalInvitationSeen && !cleared.has(room.id)) {
      setSelected(null)
      return
    }
    setSelected(room)
  }

  const handleResult = (room: Room, won: boolean, nextId?: string) => {
    if (!result) return
    const needsStory = won && !cleared.has(room.id) && !!STORY_DIALOGUES[room.id]
    setPendingNextId(nextId ?? null)
    if (won) {
      if (needsStory) setStoryEvent({ id: room.id, stars: result.stars, nextId })
      else awardStamp(room.id, result.stars)
      if (result.companionId && !recruited.includes(result.companionId)) {
        setBoothRecruitment({ boothId: room.id, companionId: result.companionId, nextId })
      }
    }
    setPlaying(null); setResult(null); setSelected(null)
  }

  // An opaque full-screen layer hides the floor plan (a battle, the indoor gacha, the recruitment dialog):
  // its idle loops are held rather than drawn unseen. They may look still while that layer fades, never while usable.
  const mapCovered = !!playing && !result || !!indoorGachaStage || !!recruitment

  // 加入・チュートリアルを挟んでも、確定済みの進行で次の目的地を開く。
  const mapFlowReady = !noticeOpen && !entering && !welcomeOpen && !playing && !result
    && !storyEvent && !recruitment && !boothRecruitment && !mapInteractionBlocked
    && !indoorGachaStage && !pastEntry && !stampBookOpen && !exhibitionsOpen
  useEffect(() => {
    if (mapFlowReady && needsFormationTutorial) setFormationOpen(true)
  }, [mapFlowReady, needsFormationTutorial])
  useEffect(() => {
    if (!pendingNextId || !mapFlowReady || needsFormationTutorial || formationOpen) return
    const next = ALL_ROOMS.find(room => room.id === pendingNextId)
    setPendingNextId(null)
    if (next) openNextBooth(next)
  }, [pendingNextId, mapFlowReady, needsFormationTutorial, formationOpen, cleared])

  // Wait for the third battle's result and any story/recruitment overlays to finish.
  const indoorKpalInvitationOpen = kpalGuideReady && !indoorKpalInvitationSeen
    && !noticeOpen && !entering && !playing && !result && !storyEvent && !recruitment && !boothRecruitment && !formationOpen && !needsFormationTutorial
    && !mapInteractionBlocked && !indoorGachaStage && !pastEntry && !isolatedGacha
    && !stampBookOpen && !exhibitionsOpen && !welcomeOpen

  const companions = roster.filter(id => id !== 'ryu').map(id => ({ id, ...PARTY_MEMBERS[id] }))

  const mapRooms = ROOMS.filter(r => r.map === activeMap)
  const allStages = ALL_ROOMS.filter(r => r.role === 'stage')
  const stampMaps = MAPS.filter(m => !['indoor', 'building8', 'building10'].includes(m.id))
  const stampStages = allStages.filter(r => !r.listOnly && stampMaps.some(m => m.id === r.map))
  const mapStages = mapRooms.filter(r => r.role === 'stage')
  // 未獲得の過去編スタンプは、空欄や総数にも含めず伏せておく。
  const earnedPastStamps = PAST_STOPS.filter(stop => pastProgress.cleared.includes(stop.id))
  const totalCleared = stampStages.filter(s => cleared.has(s.id)).length + earnedPastStamps.length
  const mapCleared = mapStages.filter(s => cleared.has(s.id)).length
  const cafeteriaStages = ROOMS.filter(r => r.map === 'cafeteria' && r.role === 'stage')
  const cafeteriaComplete = cafeteriaStages.every(s => cleared.has(s.id))

  const renderStampBook = (close: () => void) => (
    <StampBookMusic mapTheme={pastMapMusic ? 'past' : 'present'}>
      {(play, playing) => (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-emerald-950/35 px-4"
          onClick={close}>
          <div className="panel-enter w-full max-w-lg max-h-[82dvh] overflow-y-auto rounded-2xl border bg-white p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
            style={{ borderColor: FUJI + '66', boxShadow: `0 12px 40px ${FUJI}33` }}>
            <div className="flex items-center justify-between mb-1">
              <div className="font-black text-lg text-slate-900" style={{ fontFamily: '"Lora", "Hiragino Mincho ProN", "Yu Mincho", serif' }}>スタンプ帳</div>
              <button onClick={close} className="text-slate-400 hover:text-slate-800 transition-colors text-xl leading-none">✕</button>
            </div>
            <div className="text-xs text-slate-500 mb-4">
              集めたスタンプ: <b style={{ color: FUJI_DEEP }}>{totalCleared}</b> / {stampStages.length + earnedPastStamps.length}
            </div>
            <p className="mb-3 text-xs text-violet-700" role="status">
              {playing ? `♪ 再生中：${playing.name} ／ ${BATTLE_STYLES[battleStyleFor(playing)].name}` : '獲得したスタンプを押すと、そのキャラの戦闘曲が流れます。'}
            </p>
            {stampMaps.map(m => (
              <div key={m.id} className="mb-4">
                <div className="text-xs font-bold mb-2" style={{ color: BAMBOO_DEEP }}>{m.title}</div>
                <div className="grid grid-cols-4 gap-2">
                  {stampStages.filter(r => r.map === m.id).map(r => {
                    const st = getStatus(r)
                    return (
                      <div key={r.id} className="flex flex-col items-center gap-1">
                        <button type="button" disabled={st !== 'cleared'} onClick={() => play(r)}
                          aria-label={st === 'cleared' ? `${r.name}の戦闘曲を再生` : `${r.name}：未獲得`}
                          aria-pressed={playing?.id === r.id}
                          className="relative w-12 h-12 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden enabled:cursor-pointer enabled:hover:ring-2 enabled:hover:ring-violet-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 aria-pressed:ring-2 aria-pressed:ring-violet-500"
                          style={st === 'cleared'
                            ? { borderColor: FUJI, background: '#efe9fa', color: FUJI_DEEP, transform: 'rotate(-8deg)' }
                            : { borderColor: '#d5d0c2', borderStyle: 'dashed', background: '#faf9f4', color: '#b9b4a3' }}>
                          {st === 'cleared'
                            ? <EnemyStampIcon roomId={r.id} emojiClass="text-xl" thumb />
                            : st === 'locked' ? <span className="text-sm">🔒</span> : null}
                        </button>
                        <div className="h-3 text-[9px] text-amber-500 leading-none">{st === 'cleared' ? '★'.repeat(stars[r.id] ?? 0) : ''}</div>
                        <div className="text-[9px] text-slate-600 font-semibold text-center leading-tight w-full truncate">{r.name}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            {earnedPastStamps.length > 0 && <div className="mb-4">
              <div className="text-xs font-bold mb-2" style={{ color: BAMBOO_DEEP }}>紫祭の思い出</div>
              <div className="grid grid-cols-4 gap-2">
                {earnedPastStamps.map(stop => {
                  const committee = PAST_COMMITTEE_CHARACTERS[stop.id]
                  const content = PAST_BATTLES[stop.id]
                  const appearance = { ...content.enemy, ...(committee ? { img: committee.image, fullBody: true }
                    : stop.id === 'PAST-DRAGON' ? { img: gyoretsuDragonStandingImg, fullBody: true } : {}) }
                  return <div key={stop.id} className="flex flex-col items-center gap-1">
                    <button type="button" onClick={() => play(stop)} aria-label={`${stop.name}の戦闘曲を再生`}
                      aria-pressed={playing?.id === stop.id}
                      className="relative w-12 h-12 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-violet-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 aria-pressed:ring-2 aria-pressed:ring-violet-500"
                      style={{ borderColor: FUJI, background: '#efe9fa', color: FUJI_DEEP, transform: 'rotate(-8deg)' }}>
                      <EnemyStampIcon roomId={stop.id} emojiClass="text-xl" appearance={appearance} thumb />
                    </button>
                    <div className="text-[9px] text-slate-600 font-semibold text-center leading-tight w-full">{stop.name}</div>
                  </div>
                })}
              </div>
            </div>}
          </div>
        </div>
      )}
    </StampBookMusic>
  )

  if (pastEntry && !noticeOpen && !entering) {
    return <div className="relative h-dvh bg-[#100b1e]">
      {(pastEntry !== 'chapter' || pastMapRevealed) && <div className="h-full" inert={pastEntry !== 'map'} aria-hidden={pastEntry !== 'map'}>
        <PastMap reloadStateEnabled={!!viewKey('past')} restoreView={!skipDestination} active={pastEntry === 'map'} saveFailed={saveFailed} progress={pastProgress} onProgress={setPastProgress}
          stampCount={totalCleared} renderStampBook={renderStampBook} onOpenRecovery={onOpenRecovery}
          party={{ roster, formation, tutorialSeen: formationTutorialSeen, onConfirm: confirmFormation }}
          onSmokeSound={sound => getFestivalAudio()?.sfx(sound === 'sweep' ? 'american-swing' : sound === 'clear' ? 'special' : sound === 'perfect' ? 'fry-perfect' : sound === 'miss' ? 'fry-soft' : sound === 'start' ? 'gacha-open' : 'fry-good')}
          onRecruit={() => getFestivalAudio()?.sfx('recruit')}
          renderSmokeAudio={() => <PastSmokeAudioControl />}
          renderJourneyAudio={racing => <CouncilJourneyAudio racing={racing} />}
          renderTimeHole={props => <TimeHoleAdventure {...props} onExit={() => { getFestivalAudio()?.setMapTheme('past'); props.onExit() }}
            onEndingComplete={() => { setEndingSeen(true); setActiveMap('indoor2') }} onEndingExit={() => {
              setEndingSeen(true); setPastEntry(null); setActiveMap('indoor2'); setSelected(null)
              setPastProgress(previous => ({ ...previous, timeHoleStage: 'ready' }))
              const audio = getFestivalAudio(); audio?.setPastCorruption(0); audio?.setMapTheme('present'); audio?.setIntensity('map'); audio?.fadeBgm(1, 600)
            }} />}
          baseRooms={ROOMS} outdoorLandscape={<OutdoorLandscape />} renderFacility={room => <FacilityGlyph room={room} />}
          renderDialogue={(lines, onDone) => <DialogueOverlay lines={lines} onDone={onDone} />}
          developerStopId={oniCheckpoint ? 'PAST-ONI' : skipDestination?.startsWith('PAST-') ? skipDestination as PastStop['id'] : undefined}
          developerStartBattle={!!oniCheckpoint}
          renderBattle={request => <PastBattle key={request.stop.id} {...request} previewTako={request.stop.id === 'PAST-ONI' ? oniCheckpoint : undefined} />} />
      </div>}
      {storyEvent && <DialogueOverlay lines={STORY_DIALOGUES[storyEvent.id]} onDone={() => setStoryEvent(null)} />}
      {pastEntry === 'chapter' && <PastChapterTransition
        onRewindStart={(durationMs, delayMs) => getFestivalAudio()?.fadeBgm(0, durationMs, delayMs)}
        onReveal={() => setPastMapRevealed(true)} onDone={() => setPastEntry('arrival')} />}
      {pastEntry === 'arrival' && <DialogueOverlay lines={PAST_ARRIVAL_LINES} onDone={() => setPastEntry('map')} />}
    </div>
  }

  return (
    <div className="relative w-full h-dvh bg-[#e7f1ea] overflow-hidden flex flex-col" style={{ animation: 'map-reveal 0.9s 0.4s ease-out both' }}>
      {/* ── Header HUD ── */}
      <div inert={(mapInteractionBlocked && !mapTutorialOpen) || indoorGachaStage === 'intro'} className={`relative ${mapTutorialOpen ? 'z-50' : 'z-20'} flex items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 sm:gap-4 sm:px-5 sm:py-3 bg-white/90 border-b border-emerald-900/15 flex-wrap`}>
        <div className="flex items-center gap-2 sm:gap-3">
          <span style={{ fontFamily: 'Lora, serif', fontWeight: 700, color: BAMBOO_DEEP }} className="text-lg sm:text-xl tracking-wide">藤龍祭</span>
          <span className="text-slate-500 text-sm hidden sm:inline">会場マップ</span>
        </div>

        {/* Map switcher — drops to its own centred row on small screens */}
        <div className={`hidden sm:flex items-center gap-1 p-1 max-w-full overflow-x-auto rounded-full bg-emerald-900/5 border border-emerald-900/15 order-3 mx-auto w-full justify-start lg:justify-center ${mapTutorialOpen ? 'indoor-switcher-guide' : ''}`}>
          {MAPS.filter(m => isMapUnlocked(m.id, cleared, endingSeen)).map(m => {
            const on = m.id === activeMap
            return (
              <button key={m.id} onClick={() => switchMap(m.id)}
                ref={m.id === 'indoor2' ? indoorSwitchRef : undefined}
                aria-pressed={on} aria-describedby={mapTutorialOpen ? 'indoor-map-instructions' : undefined}
                className={`shrink-0 px-3 py-1.5 text-[13px] sm:px-4 sm:text-sm rounded-full font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${mapTutorialOpen && m.id === 'indoor2' ? 'indoor-switch-target' : ''}`}
                style={{
                  background: on ? `linear-gradient(135deg, ${BAMBOO}, #4aa876)` : 'transparent',
                  color: on ? '#fff' : '#64748b',
                  boxShadow: on ? `0 2px 12px ${BAMBOO}55` : 'none',
                }}>
                {m.title}
              </button>
            )
          })}
        </div>

        <label className={`order-3 w-full sm:hidden text-sm font-bold text-emerald-950 rounded-xl ${mapTutorialOpen ? 'indoor-switcher-guide' : ''}`}>
          <span className="sr-only">会場を選択</span>
          <select ref={mobileMapSwitchRef} aria-label="会場を選択" value={activeMap} disabled={!mapSwitchUnlocked}
            aria-describedby={mapTutorialOpen ? 'indoor-map-instructions' : undefined}
            onChange={event => switchMap(event.target.value as MapId)} className="w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 disabled:opacity-60 disabled:cursor-not-allowed">
            {MAPS.filter(map => isMapUnlocked(map.id, cleared, endingSeen)).map(map => <option key={map.id} value={map.id}>{map.title} — {map.sub}</option>)}
          </select>
        </label>

        <div className="flex max-w-full flex-wrap items-center justify-end gap-1.5 sm:gap-5">
          {onOpenRecovery && <SaveButton onClick={onOpenRecovery} disabled={mapTutorialOpen} />}
          <div className="text-center">
            <div className="text-[10px] text-slate-500">この会場</div>
            <div className="font-bold text-base sm:text-lg leading-none" style={{ color: BAMBOO_DEEP }}>{mapCleared}/{mapStages.length}</div>
          </div>
          {formationUnlocked(roster) && <button type="button" disabled={mapTutorialOpen} onClick={() => setFormationOpen(true)}
            className="party-map-button" aria-haspopup="dialog">👥 メンバー編成</button>}
          <button disabled={mapTutorialOpen} onClick={() => setExhibitionsOpen(true)}
            className="rounded-full border border-emerald-900/20 bg-white px-2 py-1.5 text-xs font-bold text-emerald-900 sm:px-3 sm:text-sm">
            出展一覧
          </button>
          <button disabled={mapTutorialOpen} onClick={() => setStampBookOpen(true)}
            className="flex items-center gap-1 bg-white px-2 py-1.5 rounded-full border border-amber-300 transition-transform hover:scale-105 active:scale-95 sm:gap-1.5 sm:px-3">
            <span className="text-amber-500 text-sm">🏆</span>
            <span className="text-slate-800 font-bold text-sm">{totalCleared}</span>
            <span className="text-[10px] text-slate-500 font-bold">スタンプ帳</span>
          </button>
        </div>
      </div>

      {mapTutorialOpen && !noticeOpen && !entering && <>
        <div className="absolute inset-0 z-40 bg-emerald-950/55" aria-hidden="true" />
        <section className="indoor-map-tutorial relative z-50 shrink-0" aria-labelledby="indoor-map-title">
          <div className="mx-auto max-w-2xl">
            <p className="font-bold text-amber-800">↑ 上の会場選択から移動できるよ</p>
            <h2 id="indoor-map-title">マップを切り替えられるようになったよ！</h2>
            <p id="indoor-map-instructions">
              {compactMapSwitcher ? '上の会場名をタップして、一覧から' : '上の会場ボタンから'}<strong>「1号館2階」</strong>を選べるよ。<br />
              最初の目的地は、<strong>206教室の「猫部」</strong>だよ。
            </p>
            <small>今は屋外と1号館2階を移動できるよ。ほかの会場は、これから順番に解放されるよ！</small>
            <p className="mt-3 text-sm">今は切り替えずに、そのまま次へ進んでも大丈夫だよ。</p>
            <button onClick={() => {
              setIndoorEntry('guide')
              const firstIndoorBooth = ROOMS.find(room => room.id === FIRST_INDOOR_BATTLE)
              if (firstIndoorBooth) openNextBooth(firstIndoorBooth)
            }} className="mt-3 rounded-xl bg-amber-400 px-5 py-3 font-black text-emerald-950 shadow-sm">次へ進む →</button>
          </div>
        </section>
      </>}

      <div className="contents" inert={mapInteractionBlocked || indoorGachaStage === 'intro'}>
      {saveFailed && <p role="status" className="shrink-0 bg-[#f6f2fc] px-3 py-2 text-xs text-red-700 sm:px-5">このブラウザでは進行を保存できません。閉じる前に「セーブ」からコードを発行し、保管してください。</p>}

      {/* クリア後は1号館2階に戻るので、食堂を回り終えるまではどの会場でも解放を知らせる。 */}
      {endingSeen && (activeMap === 'cafeteria' || !cafeteriaComplete) && <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950" role="status">
        <strong>{cafeteriaComplete ? '2号館2階のスタンプ、コンプリート！' : 'ストーリークリア！ 2号館2階が解放されたよ'}</strong>
        <p className="mt-0.5 text-xs text-amber-800">{cafeteriaComplete ? 'もう一度挑戦したり、ほかの会場をめぐったり、お祭りを楽しもう。'
          : activeMap === 'cafeteria' ? '食堂の3つのブースで、クイズバトルと新しい出会いを楽しもう。'
          : '上の会場選択から「2号館2階」へ移動して、食堂の3つのブースでクイズバトルを楽しもう。'}</p>
      </div>}

      {/* ── Floor-plan canvas ── */}
      <div className="relative flex-1 min-h-0" data-map-covered={mapCovered || undefined}
        style={{ background: 'radial-gradient(ellipse at 50% 0%, #f2f8f3 0%, #d8ebde 70%)' }}>
        <div ref={scrollRef}
          className="absolute inset-0 overflow-auto overscroll-contain select-none flex p-2 sm:p-4"
          onPointerDown={onPanStart} onPointerMove={onPanMove} onPointerUp={onPanEnd}
          onPointerLeave={onPanEnd} onClickCapture={onMapClickCapture}>
        <div className="@container relative shrink-0 m-auto"
          style={{
            width: MAP_CANVAS_WIDTH * zoom,
            aspectRatio: '1600 / 980',
            background: MAP_SURFACES[activeMap].ground,
            borderRadius: 16,
            boxShadow: '0 18px 50px rgba(29,107,64,0.22), 0 0 0 3px #9dc3ab',
            fontFamily: 'Nunito, sans-serif',
          }}>
          {/* building outer wall */}
          <div className="absolute inset-[1.5%] border-2 border-slate-500/40 rounded-[12px] pointer-events-none" />

          {/* Title plate */}
          <div className="absolute left-[2.5%] top-[3%] border border-emerald-900/15 bg-emerald-50 px-[1.2cqw] py-[0.6cqw] rounded-[0.4cqw]">
            <span className="font-black text-slate-900" style={{ fontSize: '2.8cqw', lineHeight: 1 }}>
              {MAPS.find(m => m.id === activeMap)!.title}
            </span>
          </div>
          <div className="absolute right-[3%] top-[3.5%] text-slate-600 font-semibold" style={{ fontSize: '1.6cqw' }}>
            {MAPS.find(map => map.id === activeMap)!.sub}
          </div>

          {activeMap === 'outdoor' && <OutdoorLandscape />}

          {activeMap === 'indoor2' && <div className="absolute left-[3%] right-[3%] top-[48%] h-[13%] flex items-center justify-center border-y border-[#cbd3c5] bg-[#e4eadd] text-[#65725e]" style={{ fontSize: '1.6cqw' }}>廊下</div>}
          {activeMap === 'cafeteria' && <>
            <div className="absolute left-[47%] top-[18%] w-[2%] h-[68%] bg-[#ebddc7] border-x border-[#d1bd9d]" />
            <div className="absolute left-[5%] top-[57%] w-[41%] h-[3%] bg-[#ebddc7] border-y border-[#d1bd9d]" />
          </>}
          {activeMap === 'indoor2' && [
            ...['206', '207', '208', '209', '210', '211'].map((code, i) => ({code, x: 15 + i * 13, y: 18, w: 12, h: 30})),
            ...['201', '202', '203', '204', '205'].map((code, i) => ({code, x: 19 + i * 15, y: 62, w: 14, h: 32})),
          ].map(group => <div key={group.code} className="absolute rounded-[0.8cqw] border-2 border-emerald-900/25 bg-emerald-50/70 pointer-events-none" style={{left: `${group.x}%`, top: `${group.y}%`, width: `${group.w}%`, height: `${group.h}%`}}>
            <div className="px-[0.8cqw] pt-[0.5cqw] font-black text-emerald-950" style={{fontSize:'2cqw'}}>{group.code}<span className="ml-[0.3cqw] font-medium" style={{fontSize:'1cqw'}}>教室</span></div>
          </div>)}
          {activeMap === 'building8' && <div className="absolute left-[6%] right-[3%] top-[41%] h-[5%] bg-[#e3e7db] text-center text-slate-600" style={{fontSize:'1.3cqw'}}>廊下</div>}
          {activeMap === 'building10' && <div className="absolute left-[30%] right-[4%] top-[60%] h-[7%] bg-[#e3e7db] text-center text-slate-600" style={{fontSize:'1.3cqw'}}>廊下・お化け屋敷はこちら ↓</div>}

          {/* Rooms */}
          {mapRooms.map(room => {
            const status = getStatus(room)
            const roomStars = stars[room.id]
            const clickable = room.role === 'stage'   // ロック中も解放条件の確認用に開ける
            const pos = { left: `${room.x}%`, top: `${room.y}%`, width: `${room.w}%`, height: `${room.h}%` }

            if (room.role === 'facility') {
              return (
                <div key={room.id} className="absolute" style={pos}>
                  <FacilityGlyph room={room} />
                  {room.code && <span className="absolute top-[0.2cqw] left-[0.4cqw] font-black text-slate-700" style={{ fontSize: '1.1cqw' }}>{room.code}</span>}
                  {room.tag && <span className="absolute bottom-0 inset-x-0 text-center font-bold text-red-800 bg-red-50" style={{ fontSize: '0.9cqw' }}>{room.tag}</span>}
                </div>
              )
            }

            if (room.role === 'zone') {
              const noEntry = room.id === 'NOENTRY'
              return (
                <div key={room.id} className="absolute flex items-center justify-center text-center rounded-[0.4cqw]" style={pos}>
                  <div className="absolute inset-0 rounded-[0.4cqw] border-[3px] border-dashed"
                    style={{ borderColor: noEntry ? GOLD : '#94a3b8', background: noEntry ? 'repeating-linear-gradient(135deg, #fff5d6, #fff5d6 10px, #faedc4 10px, #faedc4 20px)' : '#e7edf1' }} />
                  <span className="relative font-black px-[0.8cqw]"
                    style={{ fontSize: noEntry ? '1.8cqw' : '1.3cqw', color: noEntry ? '#111' : '#64748b', background: noEntry ? '#fff' : 'transparent' }}>
                    {noEntry ? room.name : `${room.code ? room.code + ' ' : ''}${room.name}`}
                  </span>
                </div>
              )
            }

            // 仲間が加わるもりプロ・屋外KPALは、挑戦可能になると同じピンクの光で目立たせる。
            const companionEvent = (room.id === 'A10' || room.id === 'C4') && status === 'available'
            const bg = status === 'locked'
              ? MAP_SURFACES[room.map].stall
              : status === 'cleared'
                ? 'linear-gradient(160deg, #e0d7f4, #efeaf9)'
                : companionEvent ? 'linear-gradient(150deg, #fff3cc, #ffd9e9 58%, #ffc2da)' : `linear-gradient(160deg, ${STALL}, #ddf3e4)`
            const border = status === 'locked' ? MAP_SURFACES[room.map].line : status === 'cleared' ? CLEAR : companionEvent ? '#d94780' : STALL_LINE

            return (
              <div key={room.id} className={`absolute stage-node ${status === 'available' ? 'current' : ''} ${companionEvent ? 'stage-node--companion-event' : ''}`}
                ref={room.id === guidedIndoorBooth ? indoorBoothRef : undefined}
                style={{ ...pos, zIndex: 5 }}
                role="button" tabIndex={0} aria-label={`${room.code ? room.code + ' ' : ''}${room.name}の詳細`}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(room) } }}
                onClick={() => clickable && setSelected(room)}>
                {status === 'available' && (
                  <div className={`absolute inset-0 rounded-[0.5cqw] ${companionEvent ? 'companion-event-glow' : 'map-pulse-ring'}`} style={{ color: border }} />
                )}
                <div className="relative w-full h-full flex flex-col items-center justify-center rounded-[0.5cqw] border-2 px-[0.4cqw] text-center overflow-hidden"
                  style={{
                    background: bg, borderColor: border,
                    cursor: 'pointer',
                    opacity: 1,
                    boxShadow: status !== 'locked' ? `0 2px 10px ${border}55` : `0 3px 8px ${border}22, inset 0 1px 0 #ffffffbb`,
                  }}>
                  {room.code && room.map !== 'indoor2' && (
                    <span className="font-black leading-none"
                      style={{ fontSize: '2cqw', color: status === 'cleared' ? FUJI_DEEP : companionEvent ? '#a72e60' : BAMBOO_DEEP }}>
                      {room.code}
                    </span>
                  )}
                  {room.map === 'cafeteria' && <img src={enemyKindFor(room.id).img} alt="" draggable={false}
                    className="h-[5cqw] w-[7cqw] shrink-0 object-contain" />}
                  <span className="font-bold text-slate-900 leading-snug whitespace-pre-line" style={{ fontSize: room.map === 'cafeteria' || room.map === 'building10' ? '2.2cqw' : room.map === 'outdoor' ? '1.3cqw' : room.map === 'indoor2' ? '1.35cqw' : '1.5cqw' }}>
                    {room.mapLabel ?? room.name}
                  </span>
                  {room.tag && (
                    <span className="mt-[0.3cqw] font-bold rounded px-[0.4cqw]" style={{ fontSize: '1cqw', color: '#b91c1c', border: '1.5px solid #dc2626' }}>
                      {room.tag}
                    </span>
                  )}

                  {status === 'locked' && <span className="absolute right-[0.3cqw] bottom-[0.2cqw] text-slate-400" style={{fontSize:'0.8cqw'}} aria-label="ゲーム未開放">🔒</span>}
                  {room.map === 'cafeteria' && <span className="mt-[1cqw] max-w-[90%] text-slate-600 font-medium" style={{fontSize:'1.6cqw'}}>{room.food ?? 'ワッフル・おだまき'}</span>}
                  {status === 'cleared' && (
                    <div className="absolute top-[0.3cqw] right-[0.3cqw] w-[1.8cqw] h-[1.8cqw] rounded-full flex items-center justify-center text-white font-black"
                      style={{ background: CLEAR, fontSize: '1.1cqw' }}>✓</div>
                  )}
                </div>

                {/* Food label */}
                {room.food && room.map === 'outdoor' && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-[0.4cqw] rounded-[0.3cqw] px-[0.5cqw] py-[0.3cqw] font-bold text-slate-900 shadow text-center leading-tight"
                    style={{ background: FOOD, fontSize: '1.05cqw', zIndex: 6, width: 'max-content', maxWidth: room.map === 'outdoor' ? '105%' : '175%' }}>
                    {room.food}
                  </div>
                )}

                {/* Stars */}
                {roomStars && (
                  <div className="absolute left-1/2 -translate-x-1/2 -top-[2cqw] whitespace-nowrap"
                    style={{ fontSize: '1.3cqw', color: GOLD, textShadow: '0 0 6px #f59e0b' }}>
                    {'★'.repeat(roomStars)}{'☆'.repeat(3 - roomStars)}
                  </div>
                )}

                {/* チュートリアル誘導: 最初のブースへのナビゲーション */}
                {(room.id === TUTORIAL_BOOTH_ID && guideTutorial || room.id === guidedIndoorBooth) && (
                  <>
                    <div className="map-pulse-ring absolute rounded-[0.8cqw] pointer-events-none"
                      style={{ inset: '-0.6cqw', border: `3px solid ${GOLD}`, color: GOLD, '--pulse-duration': '1.2s', '--pulse-inset': '-3px', zIndex: 8 } as CSSProperties} />
                    <div className="indoor-guide-marker absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                      style={{ bottom: '105%', zIndex: 9, animation: 'guide-bounce 0.9s ease-in-out infinite' }}>
                      <div className="font-black rounded-full whitespace-nowrap"
                        style={{ background: GOLD, color: '#1c1917', fontSize: '1.3cqw', padding: '0.4cqw 1cqw', boxShadow: `0 0 12px ${GOLD}` }}>
                        {room.id === 'KPAL-INDOOR' ? '次はガチャへ！' : room.id === FIRST_INDOOR_BATTLE ? '室内の初バトル！' : 'ここからスタート！'}
                      </div>
                      <div style={{ width: 0, height: 0, borderLeft: '0.7cqw solid transparent', borderRight: '0.7cqw solid transparent', borderTop: `1cqw solid ${GOLD}` }} />
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
        </div>

        {/* Zoom controls (small screens) */}
        {(
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-2xl border border-emerald-900/15 bg-white/95 p-1 shadow-lg">
            <button onClick={() => { const el = scrollRef.current; if (el) setZoom(Math.max(ZOOM_MIN, Math.min(1, (el.clientWidth - 32) / MAP_CANVAS_WIDTH, (el.clientHeight - 32) / (MAP_CANVAS_WIDTH * 980 / 1600)))) }} className="px-3 py-2 text-sm font-bold text-emerald-900">全体</button>
            <span className="w-12 text-center text-xs text-slate-500">{Math.round(zoom * 100)}%</span>
            <button aria-label="マップを拡大" disabled={zoom >= ZOOM_MAX}
              onClick={() => setZoom(z => Math.min(ZOOM_MAX, z + ZOOM_STEP))}
              className="w-11 h-11 rounded-full bg-white/95 border border-[#9dc3ab] text-emerald-900 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 transition-transform disabled:opacity-40">
              ＋
            </button>
            <button aria-label="マップを縮小" disabled={zoom <= ZOOM_MIN}
              onClick={() => setZoom(z => Math.max(ZOOM_MIN, z - ZOOM_STEP))}
              className="w-11 h-11 rounded-full bg-white/95 border border-[#9dc3ab] text-emerald-900 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 transition-transform disabled:opacity-40">
              －
            </button>
          </div>
        )}
      </div>

      {exhibitionsOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-emerald-950/35 p-3"
          onClick={() => setExhibitionsOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="exhibitions-title"
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl"
            onClick={event => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-emerald-900/10 px-5 py-4">
              <h2 id="exhibitions-title" className="text-lg font-black text-emerald-900">出展一覧</h2>
              <button aria-label="出展一覧を閉じる" onClick={() => setExhibitionsOpen(false)} className="px-3 py-2 text-slate-600">✕</button>
            </div>
            <div className="overflow-y-auto space-y-4 p-5">
              {allStages.map(exhibition => (
                <article key={`${exhibition.name}-${exhibition.location ?? ''}`} className="rounded-xl border border-emerald-900/15 bg-emerald-50/40 p-4">
                  <h3 className="mb-3 font-black text-emerald-950">{exhibition.shopName ?? exhibition.name}</h3>
                  <ExhibitionDetails exhibition={exhibition} location={venueFor(exhibition)} />
                  <div className="mt-4 flex items-center gap-3 border-t border-emerald-900/10 pt-3">
                    {enemyKindFor(exhibition.id).img && <img src={thumbnailFor(enemyKindFor(exhibition.id).img!)} alt={enemyKindFor(exhibition.id).name} className="h-16 w-16 shrink-0 object-contain" loading="lazy" />}
                    <button onClick={() => { setExhibitionsOpen(false); setSelected(exhibition) }}
                      className="min-h-11 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white">
                      {getStatus(exhibition) === 'locked' ? '挑戦条件を見る' : exhibition.id === 'C4' ? 'ガチャバトルへ' : exhibition.id === 'MAGIC' ? 'マジックバトルへ' : exhibition.id === 'KPAL-INDOOR' ? 'イベントを開く' : 'クイズバトルへ'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ── Stage detail panel ── */}
      {selected && !playing && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-emerald-950/35"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} onClick={() => setSelected(null)}>
          <div className="panel-enter w-full max-w-lg mb-3 mx-3 sm:mb-6 sm:mx-4 max-h-[82dvh] overflow-y-auto rounded-2xl border" onClick={e => e.stopPropagation()}
            style={{ background: 'linear-gradient(165deg, #ffffff, #f4f1fa 55%, #eef6f0)', borderColor: FUJI + '66', boxShadow: `0 12px 40px ${FUJI}33` }}>
            <div className="px-6 pt-5 pb-4 border-b" style={{ borderColor: FUJI + '30' }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full border"
                      style={{ color: FUJI_DEEP, borderColor: FUJI + '66', background: FUJI + '1a' }}>
                      {selected.listOnly ? '出展一覧の企画' : MAPS.find(m => m.id === selected.map)!.title}{selected.code ? ` — ${selected.code}` : ''}
                    </span>
                  </div>
                  <div className="text-slate-900 font-black text-xl sm:text-2xl" style={{ fontFamily: 'Lora, serif' }}>{selected.shopName ?? selected.name}</div>
                  {selected.tag && <div className="text-red-600 text-xs mt-0.5">{selected.tag}</div>}
                </div>
                <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-800 transition-colors text-xl leading-none mt-1">✕</button>
              </div>
              {selected.food && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-bold text-slate-900" style={{ background: FOOD }}>
                  🍽️ {selected.food}
                </div>
              )}
              {stars[selected.id] && (
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-xs text-slate-500">ベストスコア</span>
                  <span className="text-amber-500 text-base" style={{ textShadow: '0 0 8px rgba(245,158,11,0.45)' }}>
                    {'★'.repeat(stars[selected.id])}{'☆'.repeat(3 - stars[selected.id])}
                  </span>
                </div>
              )}
            </div>

            <div className="px-6 py-4">
              <div className="text-xs text-slate-500 mb-3 font-semibold uppercase tracking-wider">出店情報</div>
              <ExhibitionDetails exhibition={selected}
                location={venueFor(selected)} />
              {selected.map === 'cafeteria' && getStatus(selected) !== 'locked' && <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <img src={enemyKindFor(selected.id).img && thumbnailFor(enemyKindFor(selected.id).img!)} alt="" className="h-20 w-20 shrink-0 object-contain" />
                <div><p className="text-xs text-amber-800">このブースの対戦相手</p><p className="font-bold text-slate-900">{enemyKindFor(selected.id).name}</p><p className="mt-1 text-xs text-slate-600">お店のクイズに答えて、スタンプを集めよう！</p></div>
              </div>}
            </div>

            {!firstBattleDone && selected.id !== TUTORIAL_BOOTH_ID ? (
              <div className="px-6 pb-5">
                <div className="mb-3 rounded-xl border px-4 py-3 text-sm font-bold text-center leading-relaxed"
                  style={{ background: '#f3f0fa', borderColor: FUJI + '66', color: FUJI_DEEP }}>
                  🐲 はじめての戦いは【{TUTORIAL_BOOTH_NAME}】から！<br />まずはそこで戦い方を覚えよう
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setSelected(null)}
                    className="flex-1 py-3 rounded-xl border font-bold text-sm transition-all hover:bg-violet-50"
                    style={{ borderColor: FUJI + '66', color: FUJI_DEEP }}>もどる</button>
                  <button onClick={() => setSelected(ROOMS.find(r => r.id === TUTORIAL_BOOTH_ID)!)}
                    className="flex-[2] py-3 rounded-xl font-black text-sm transition-all hover:scale-105 active:scale-95"
                    style={{ background: `linear-gradient(135deg, ${GOLD}, #fde68a)`, color: '#1c1917', boxShadow: `0 4px 20px ${GOLD}60` }}>
                    🐲 {TUTORIAL_BOOTH_NAME}を開く
                  </button>
                </div>
              </div>
            ) : getStatus(selected) === 'locked' ? (
              <div className="px-6 pb-5">
                <div className="mb-3 rounded-xl border px-4 py-3 text-sm font-bold text-center"
                  style={{ background: '#f6f4ec', borderColor: '#c9c4b4', color: '#6b6552' }}>
                  <div className="mb-2">🔒 ブースの開放条件</div>
                  {lockReasons(selected, ALL_ROOMS, cleared, endingSeen).map(reason => <p key={reason}>{reason}</p>)}
                </div>
                <button onClick={() => setSelected(null)}
                  className="w-full py-3 rounded-xl border font-bold text-sm transition-all hover:bg-violet-50"
                  style={{ borderColor: FUJI + '66', color: FUJI_DEEP }}>もどる</button>
              </div>
            ) : (
              <div className="px-6 pb-5 flex gap-3">
                <button onClick={() => setSelected(null)}
                  className="flex-1 py-3 rounded-xl border font-bold text-sm transition-all hover:bg-violet-50"
                  style={{ borderColor: FUJI + '66', color: FUJI_DEEP }}>もどる</button>
                <div className="relative flex-[2]">
                  {(guideTutorial && selected.id === TUTORIAL_BOOTH_ID || selected.id === guidedIndoorBooth) && (
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 flex flex-col items-center pointer-events-none z-10"
                      style={{ animation: 'guide-bounce 0.9s ease-in-out infinite' }}>
                      <div className="font-black text-xs rounded-full whitespace-nowrap px-3 py-1"
                        style={{ background: GOLD, color: '#1c1917', boxShadow: `0 0 12px ${GOLD}` }}>
                        ここをタップ！
                      </div>
                      <div style={{ width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: `8px solid ${GOLD}` }} />
                    </div>
                  )}
                  <button onClick={() => startGame(selected)}
                    className="w-full py-3 rounded-xl font-black text-sm transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                    style={{ background: `linear-gradient(135deg, ${GOLD}, #fde68a)`, color: '#1c1917', boxShadow: `0 4px 20px ${GOLD}60` }}>
                    {selected.id === 'C4' || selected.id === 'KPAL-INDOOR' ? '▶ スタート！' : selected.id === 'MAGIC' ? cleared.has(selected.id) ? '✨ もう一度ショーに挑戦' : '▶ マジックバトルへ！' : cleared.has(selected.id) ? '🔄 もう一度めぐる' : '▶ スタート！'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Battle overlay ── */}
      {playing && !result && (
        <Battle
          room={ALL_ROOMS.find(s => s.id === playing)!}
          recruited={companions.map(ally => ally.id)}
          formation={formation}
          encountered={[...cleared]}
          developerMagicFinale={skipDestination === 'magic-finale'}
          hasStampBook={firstBattleDone}
          canEscape={firstBattleDone || playing !== TUTORIAL_BOOTH_ID}
          onFinish={(won, hpRatio) => {
            if (battleFinished.current) return
            battleFinished.current = true
            const earned = won ? (hpRatio >= 0.8 ? 3 : hpRatio >= 0.4 ? 2 : 1) : 0
            if (won && playing === 'MAGIC' && !endingSeen) {
              // The final dialogue is still on the stage. Enter the chapter in the same render,
              // so neither the current map nor its result/story overlays can flash between them.
              awardStamp('MAGIC', earned)
              setPlaying(null)
              setResult(null)
              setSelected(null)
              setIndoorEntry(null)
              setPastEntry('chapter')
              return
            }
            setResult({ won, stars: earned, hpRatio, companionId: rollBoothRecruitment(playing, won, recruited) })
          }}
          onEscape={() => {
            if (!firstBattleDone && playing === TUTORIAL_BOOTH_ID) return
            setPlaying(null)
          }}
        />
      )}

      {/* ── Result overlay ── */}
      {result && playing && (() => {
        const room = ALL_ROOMS.find(s => s.id === playing)!
        const won = result.won
        const earned = result.stars
        const progress = won ? recordClear(ALL_ROOMS, cleared, room.id) : cleared
        const nextId = won ? nextDestination(ALL_ROOMS, progress, endingSeen) : undefined
        const next = ALL_ROOMS.find(r => r.id === nextId)
        return (
          <div className="absolute inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(233,241,235,0.93)' }}>
            <div className="panel-enter text-center max-w-sm w-full mx-6">
              <div className="rounded-2xl p-6 sm:p-8 border"
                style={{
                  background: won ? 'linear-gradient(160deg, #ffffff, #f3effa)' : 'linear-gradient(160deg, #ffffff, #f2f1ea)',
                  borderColor: won ? FUJI + '99' : '#c9c4b4',
                  boxShadow: won ? `0 14px 50px ${FUJI}44` : '0 14px 40px rgba(80,90,80,0.2)',
                }}>
                <div className="text-6xl mb-4">{won ? '🎉' : '😵'}</div>
                <div className="font-black text-3xl mb-2" style={{ fontFamily: 'Lora, serif', color: won ? FUJI_DEEP : '#6b7280' }}>
                  {won ? 'スタンプGET！' : '大混雑…'}
                </div>
                <div className="text-slate-500 text-sm mb-6">{room.name}</div>
                {won && (
                  <div className="mb-6">
                    <div className="text-3xl text-amber-500 mb-1" style={{ textShadow: '0 0 20px rgba(245,158,11,0.5)' }}>
                      {'★'.repeat(earned)}{'☆'.repeat(3 - earned)}
                    </div>
                    <div className="text-xs text-slate-500">{earned}スター獲得！（{room.id === 'MAGIC' ? 'ショースコア' : '残りHP'} {Math.round(result.hpRatio * 100)}{room.id === 'MAGIC' ? '点' : '%'}）</div>
                  </div>
                )}
                {won && <p className="text-sm text-slate-600 mb-4">
                  {room.id === 'MAGIC' ? '観客を守ったリボンが、古いパンフレットへの道を開いた……。' : room.id === 'B2' && !cleared.has('B2') ? '室内への道が開いた！仲間と次の会場へ進もう。' : nextId === 'KPAL-INDOOR' ? '室内のバトルを3つクリア！205教室のKPALでガチャを回そう！' : next ? `次は「${next.shopName ?? next.name}」` : '今の会場のブースをクリアしました！'}
                </p>}
                <div className="flex flex-col gap-3">
                  {won && next && room.id !== 'MAGIC' && <button onClick={() => handleResult(room, true, next.id)}
                    className="w-full py-3 rounded-xl font-black text-sm transition-transform hover:scale-105 active:scale-95"
                    style={{ background: `linear-gradient(135deg, ${GOLD}, #fde68a)`, color: '#1c1917', boxShadow: `0 4px 20px ${GOLD}60` }}>
                    {room.id === 'B2' && !cleared.has('B2') ? '室内編へ進む ▶' : nextId === 'KPAL-INDOOR' ? 'KPALのガチャへ ▶' : '次のブースへ ▶'}
                  </button>}
                  <button onClick={() => handleResult(room, won)}
                    className="flex-1 py-3 rounded-xl font-bold text-sm border transition-all hover:bg-emerald-50"
                    style={{ borderColor: '#b7c4bb', color: '#5c6b60' }}>{room.id === 'MAGIC' && !cleared.has('MAGIC') ? '光の先へ進む ▶' : 'マップへ戻る'}</button>
                  {!won && (
                    <button onClick={() => { setResult(null); startGame(room) }}
                      className="flex-[2] py-3 rounded-xl font-black text-sm transition-all hover:scale-105 active:scale-95"
                      style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)', color: '#fff', boxShadow: '0 4px 20px #ef444440' }}>
                      🔄 もう一度
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* ── Bottom hint bar ── */}
      {!selected && !playing && (
        <div className="relative z-20 py-2 px-3 sm:px-6 bg-white/90 border-t border-emerald-900/15 flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2"
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
          <span className="sm:hidden">ブースをタップ　|　スワイプでマップ移動</span>
          <span className="hidden sm:inline">ブースをクリックして体験　|　会場切り替え・右下で拡大</span>
          <span className="flex items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-1"><span className="text-amber-500">★★★</span> 完全制覇</span>
            <span className="flex items-center gap-1"><span style={{ color: FUJI }}>✓</span> 訪問済み</span>
            <span className="flex items-center gap-1"><span>🔒</span> ゲーム未開放</span>
          </span>
        </div>
      )}

      {/* ── Cloud-reveal entrance overlay ── */}
      {entering && (
        <div className="absolute inset-0 z-[60] overflow-hidden pointer-events-none">
          <div className="absolute inset-0 bg-[#f6faf4]" style={{ animation: 'cloud-base-fade 0.55s 0.15s ease-out both' }} />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="absolute rounded-full"
              style={{
                left: '-20vw',
                width: '140vw',
                height: '22vh',
                top: `${i * 15 - 5}vh`,
                background: i % 3 === 0 ? 'rgba(240,236,250,0.96)' : i % 3 === 1 ? 'rgba(255,255,255,0.97)' : 'rgba(233,244,236,0.96)',
                filter: 'blur(10px)',
                animation: `${i % 2 ? 'cloud-part-r' : 'cloud-part-l'} 1.05s ${0.2 + i * 0.07}s cubic-bezier(0.65, 0, 0.35, 1) both`,
              }} />
          ))}
        </div>
      )}

      {/* 現代編・過去編で同じ帳面を開く。 */}
      {stampBookOpen && renderStampBook(() => setStampBookOpen(false))}

      </div>

      {(indoorGachaStage === 'intro' || indoorGachaStage === 'transition') && <Battle
        room={indoorKpalRoom} recruited={companions.map(ally => ally.id)} hasStampBook={firstBattleDone}
        canEscape={false} onEscape={() => setIndoorGachaStage(null)} onFinish={() => {}}
        onGachaReady={() => setIndoorGachaStage('transition')} />}

      {indoorGachaOpen && <IndoorGachaGame soundEnabled={getFestivalAudio() ? !getFestivalAudio()!.isMuted() : true}
        transitionFromBattle onArrivalComplete={() => setIndoorGachaStage('game')}
        onExit={() => { setIndoorGachaStage(null); setSelected(indoorKpalRoom) }}
        onComplete={() => {
          setIndoorGachaStage(null)
          setStoryEvent({ id: 'KPAL-INDOOR', nextId: nextDestination(ALL_ROOMS, new Set([...cleared, 'KPAL-INDOOR']), endingSeen) })
        }} />}

      {storyEvent && <DialogueOverlay key={storyEvent.id} lines={STORY_DIALOGUES[storyEvent.id]} onDone={() => {
        const recruitId = storyEvent.id === 'A10' || storyEvent.id === 'C4' ? storyEvent.id : null
        const firstRecruitment = recruitId && !cleared.has(recruitId)
        const firstIndoorEntry = storyEvent.id === 'B2' && !cleared.has('B2')
        const firstPastEntry = storyEvent.id === 'MAGIC' && !cleared.has('MAGIC')
        awardStamp(storyEvent.id, storyEvent.stars)
        setStoryEvent(null)
        if (firstPastEntry) {
          setSelected(null)
          setIndoorEntry(null)
          setPastEntry('chapter')
          return
        }
        if (firstIndoorEntry) {
          setSelected(null)
          setIndoorEntry('chapter')
          return
        }
        if (firstRecruitment) {
          setRecruitment({ companionId: recruitId, nextId: storyEvent.nextId })
          getFestivalAudio()?.sfx('recruit')
          return
        }
        if (storyEvent.nextId) setPendingNextId(storyEvent.nextId)
      }} />}

      {!noticeOpen && !entering && indoorEntry === 'chapter' && <IndoorChapterTransition onReveal={() => setActiveMap('indoor2')} onDone={() => {
        setIndoorEntry('arrival')
      }} />}

      {!noticeOpen && !entering && indoorEntry === 'arrival' && <DialogueOverlay
        lines={INDOOR_ARRIVAL_LINES} onDone={() => setIndoorEntry('tutorial')} />}

      {indoorKpalInvitationOpen && <DialogueOverlay lines={INDOOR_KPAL_INVITATION_LINES} onDone={() => {
        setIndoorKpalInvitationSeen(true)
        setActiveMap(indoorKpalRoom.map)
        setSelected(indoorKpalRoom)
      }} />}

      {recruitment && <CompanionRecruitment companionId={recruitment.companionId}
        party={normalizeFormation(formation, roster.filter(id => id !== recruitment.companionId))} onContinue={() => {
        if (recruitment.nextId) setPendingNextId(recruitment.nextId)
        setRecruitment(null)
      }} />}

      {boothRecruitment && !noticeOpen && !entering && <DialogueOverlay key={`join-${boothRecruitment.companionId}`}
        enemy={enemyKindFor(boothRecruitment.boothId)}
        lines={boothRecruitmentLines(boothRecruitment.companionId, PARTY_MEMBERS[boothRecruitment.companionId].name)} onDone={() => {
          setRecruited(previous => [...new Set([...previous, boothRecruitment.companionId])])
          setRecruitment({ companionId: boothRecruitment.companionId, nextId: boothRecruitment.nextId })
          setBoothRecruitment(null)
          getFestivalAudio()?.sfx('recruit')
        }} />}

      {formationOpen && mapFlowReady && <PartyFormation roster={roster} formation={formation}
        tutorial={!formationTutorialSeen} onConfirm={confirmFormation} onClose={() => setFormationOpen(false)} />}

      {/* ── りゅうりゅうくんの歓迎会話 (雲演出の後に一度だけ) ── */}
      {!noticeOpen && !entering && welcomeOpen && (
        <DialogueOverlay lines={WELCOME_LINES} onDone={() => { setWelcomeOpen(false); setGuideTutorial(true) }} />
      )}

      {/* ── First-visit notice: BGM opt-in on the white screen, before the reveal ── */}
      {noticeOpen && (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-[#f6faf4] px-6">
          <div className="w-full max-w-md rounded-2xl border bg-white p-6 sm:p-8 text-center"
            style={{ borderColor: FUJI + '55', boxShadow: `0 16px 50px ${FUJI}22`, animation: 'slide-up 0.5s ease-out both' }}>
            <div className="text-3xl mb-2">🎵</div>
            <div className="font-black text-lg sm:text-xl text-slate-900 mb-2"
              style={{ fontFamily: '"Lora", "Hiragino Mincho ProN", "Yu Mincho", serif' }}>
              はじめる前に
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              本サイトは<span className="font-bold" style={{ color: BAMBOO_DEEP }}>音量をオン</span>にすることでより楽しめます。<br />
              BGMをオンにしますか？
            </p>
            <div className="flex flex-col gap-2">
              <button onClick={() => beginExploring(true)}
                className="w-full py-3 rounded-xl font-black text-base transition-all hover:scale-[1.02] active:scale-95"
                style={{ background: `linear-gradient(135deg, #f59e0b, ${GOLD}, #fde68a)`, color: '#1c1917', boxShadow: `0 4px 20px ${GOLD}55` }}>
                🔊 BGMをオンにしてスタート
              </button>
              <button onClick={() => beginExploring(false)}
                className="w-full py-2.5 rounded-xl border font-bold text-sm transition-all hover:bg-slate-50"
                style={{ borderColor: '#c9c4b4', color: '#6b7280' }}>
                🔇 BGMなしでスタート
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Battle screen ────────────────────────────────────────────────────────────
interface Ally extends BattleAllyEffects { name: string; emoji: string; img?: string; hp: number; maxHp: number; power: number; special: AllySpecial; abducted?: boolean; busHp?: number }
interface EnemyAppearance { name: string; emoji: string; tint: string; img?: string; portraitImg?: string; fullBody?: boolean }
interface Enemy extends EnemyAppearance { hp: number; maxHp: number }

// Emoji avatars — photos clashed with the flat festival art style (and broke offline)
const ENEMY_KINDS = [
  { name: '迷子ドラゴン', emoji: '🐉', tint: '#2f8f5b' },   // A6の固有キャラ「行列ドラゴン」とは別個体
  { name: '混雑ゴーレム', emoji: '🗿', tint: '#5b7d94' },
  { name: '売り切れ魔王', emoji: '👿', tint: '#dc2626' },
]

// ブース専用の敵キャラ (画像付き) — 未登録のブースは ENEMY_KINDS から自動選択
// portraitImg: 会話パートの立ち絵だけ差し替える (上半身クロップなど)
const boothImages = import.meta.glob<string>('./assets/enemies/*.png', { eager: true, import: 'default', query: '?url' })
const GENERATED_ENEMIES: Record<string, EnemyAppearance> = Object.fromEntries(Object.entries(BOOTH_CHARACTERS).map(([id, character]) => [id, {
  name: character.name, emoji: character.emoji, tint: character.tint,
  img: boothImages[`./assets/enemies/${character.imageFile}`], fullBody: true,
}]))
const ROOM_ENEMY: Record<string, EnemyAppearance> = {
  ...GENERATED_ENEMIES,
  ...Object.fromEntries(Object.entries(BOOTH_CHARACTER_ALIASES).map(([id, target]) => [id, GENERATED_ENEMIES[target]])),
  A6: { name: '行列ドラゴン', emoji: '🐉', tint: '#2f8f5b', img: gyoretsuDragonImg, portraitImg: gyoretsuDragonBustImg },
  A8: { name: 'アメリカンボーイ', emoji: '🌭', tint: '#c5a86d', img: americanBoyImg, fullBody: true },
  A10: { name: 'すけっと', emoji: '🐱', tint: '#e8899a', img: sukettoImg },
  C4: { name: 'エリーちゃん', emoji: '🦎', tint: '#d98fd0', img: ellieImg },
  'KPAL-INDOOR': { name: 'エリーちゃん', emoji: '🦎', tint: '#d98fd0', img: ellieImg },
  'RYU-STORE': { name: 'りゅうりゅうくん', emoji: '🐲', tint: '#2f8f5b', img: shinryuIcon },
  B2: { name: '学友会の鬼', emoji: '👹', tint: '#dc2626', img: oniImg },
}

// ブースの敵キャラ — 戦闘・スタンプ演出・スタンプ帳で共通の解決ロジック
const enemyKindFor = (roomId: string): (typeof ROOM_ENEMY)[string] => ROOM_ENEMY[roomId] ?? ENEMY_KINDS[hashId(roomId) % ENEMY_KINDS.length]

// スタンプの絵柄: 倒した敵キャラのアイコン (画像は頭部中心ズーム / 絵文字はそのまま)
// 親要素は relative + overflow-hidden + rounded-full であること
// thumb: only for the 48px stamp-book buttons (drawn about 56px); the large stamp reveal keeps the full art.
function EnemyStampIcon({ roomId, emojiClass, appearance, thumb }: { roomId: string; emojiClass: string; appearance?: EnemyAppearance; thumb?: boolean }) {
  const k = roomId === 'PAST-ONI' ? SUMMON_APPEARANCES.tako : appearance ?? enemyKindFor(roomId)
  return k.img
    ? <img src={thumb ? thumbnailFor(k.img) : k.img} alt={k.name} className="absolute inset-0 w-full h-full object-cover"
        style={{ objectPosition: 'center top', transform: `scale(${k.fullBody ? 1.12 : 1.28})`, transformOrigin: '50% 18%' }} />
    : <span className={emojiClass}>{k.emoji}</span>
}

function useFestivalAudioToggle(onToggle: (enabled: boolean) => void) {
  const playing = useFestivalAudioPlaying()
  const enableOnPress = useRef<boolean | null>(null)
  const toggle = () => {
    // Gesture recovery can start audio between pointerdown and click. Preserve
    // the action shown when the press began, so the same tap never mutes it again.
    const enabled = enableOnPress.current ?? !playing
    enableOnPress.current = null
    onToggle(enabled)
  }
  const pressProps = {
    onPointerDown: () => { enableOnPress.current = !playing },
    onPointerCancel: () => { enableOnPress.current = null },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) enableOnPress.current = !playing
    },
    onBlur: () => { enableOnPress.current = null },
  }
  return { playing, toggle, pressProps }
}

function PastSmokeAudioControl() {
  const { playing, toggle, pressProps } = useFestivalAudioToggle(enabled => {
    const audio = setFestivalAudioEnabled(enabled, 'past')
    if (audio && enabled) selectSong(audio)
  })
  const muted = !playing
  const selectSong = (audio: FestivalAudio) => {
    audio.setMapTheme('past')
    audio.setBattleStyle(BATTLE_STYLES.indexOf(pastSmokeBgm), false)
    audio.setIntensity('battle')
  }
  useEffect(() => {
    const audio = restoreFestivalAudio('past')
    if (audio) selectSong(audio)
    return () => { getFestivalAudio()?.setIntensity('map') }
  }, [])
  return <button type="button" aria-label={muted ? '黒煙溜まりのBGMをオンにする' : '黒煙溜まりのBGMをオフにする'}
    aria-pressed={!muted} {...pressProps} onClick={toggle}>{muted ? '🔇' : '🔊'} BGM</button>
}

export function CouncilJourneyAudio({ racing }: { racing: boolean }) {
  const { playing, toggle, pressProps } = useFestivalAudioToggle(enabled => {
    const existing = getFestivalAudio()
    const audio = setFestivalAudioEnabled(enabled, 'past')
    if (!existing && audio && enabled) {
      selectSong(audio)
      audio.fadeBgm(racing ? 1 : .45, 0)
    }
  })
  const muted = !playing
  const selectSong = (audio: FestivalAudio) => {
    audio.setMapTheme('past')
    audio.setBattleStyle(BATTLE_STYLES.indexOf(councilChaseBgm))
    audio.setIntensity('battle')
  }
  useEffect(() => {
    const audio = restoreFestivalAudio('past')
    if (audio) selectSong(audio)
    return () => {
      // The next encounter selects its own song; leaving a standalone preview
      // restores the map. Keep the user's master mute setting throughout.
      const current = getFestivalAudio()
      current?.setIntensity('map')
      current?.fadeBgm(1, 250)
    }
  }, [])
  useEffect(() => {
    getFestivalAudio()?.fadeBgm(racing ? 1 : .45, 320)
  }, [racing])
  return <button type="button" className="chase-audio" aria-pressed={!muted}
    aria-label={muted ? '階段のBGMをオンにする' : '階段のBGMをオフにする'} {...pressProps} onClick={toggle}>{muted ? '🔇' : '🔊'} BGM</button>
}

// ── Battle BGM: festival rock arrangements (Web Audio) ──────────
// Taiko four-on-the-floor + snare backbeat + driven bass/lead on 平調子 (A B C E F).
export const BPM = 140
const BEAT_SEC = 60 / BPM          // one beat — visual animations lock to multiples of this
const SIXTEENTH = 60 / BPM / 4
// 2-bar patterns, one entry per 16th note (0 = rest), frequencies in Hz
const BASS_PATTERN = [
  55, 0, 55, 0, 65.4, 0, 55, 0, 82.4, 0, 87.3, 0, 65.4, 0, 55, 0,
  55, 0, 55, 0, 65.4, 0, 55, 0, 87.3, 0, 82.4, 0, 65.4, 0, 61.7, 0,
]
const LEAD_PATTERN = [
  220, 0, 0, 246.9, 261.6, 0, 329.6, 0, 349.2, 0, 329.6, 0, 261.6, 0, 246.9, 0,
  220, 0, 0, 246.9, 261.6, 0, 349.2, 0, 440, 0, 329.6, 0, 261.6, 246.9, 220, 0,
]

// Battle arrangements — the shared clock never stops, so switching is
// seamless. Simple styles layer onto the map loop; `replaceBase` styles duck the map
// melody and play a full song of their own, structured in 2-bar sections (`seq`
// orders them — repeated indices = Aメロ, the lifted section = サビ).
const BATTLE_STYLES: BattleStyle[] = [
  {
    name: '王道ロック',
    sections: [{
      bass: BASS_PATTERN, bassDur: 1.8, bassCutoff: 420,
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    }],
    seq: [0],
  },
  {
    name: '疾走ロック',
    sections: [{
      bass: [55, 0, 55, 0, 65.4, 0, 65.4, 0, 82.4, 0, 87.3, 0, 82.4, 0, 65.4, 0, 55, 0, 55, 0, 65.4, 0, 65.4, 0, 110, 0, 87.3, 0, 82.4, 0, 61.7, 0],
      bassDur: 1.5, bassCutoff: 520,
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hatDouble: true,
      arp: LEAD_PATTERN.map(n => n * 2),
    }],
    seq: [0],
  },
  {
    name: '重厚ロック',
    sections: [{
      bass: [55, 0, 0, 0, 0, 0, 0, 0, 82.4, 0, 0, 0, 0, 0, 0, 0, 55, 0, 0, 0, 0, 0, 0, 0, 87.3, 0, 0, 0, 65.4, 0, 0, 0],
      bassDur: 7, bassCutoff: 300,
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      pad: [110, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    }],
    seq: [0],
  },
  {
    name: '祭囃子ロック',
    sections: [{
      bass: [0, 0, 55, 0, 0, 0, 65.4, 0, 0, 0, 82.4, 0, 0, 0, 65.4, 0, 0, 0, 55, 0, 0, 0, 65.4, 0, 0, 0, 87.3, 0, 0, 0, 82.4, 0],
      bassDur: 1.2, bassCutoff: 520,
      snare: [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1],
      hatDouble: true,
      arp: [440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0],
    }],
    seq: [0],
  },
  {
    name: '龍神の舞',     // 1号館1階: 雄大なAメロ×2 → 高揚のサビ×2 (8小節構成)
    replaceBase: true,
    sections: [
      { // Aメロ — call phrase over a slow walking bass
        bass: [55, 0, 0, 0, 65.4, 0, 0, 0, 82.4, 0, 0, 0, 65.4, 0, 0, 0, 55, 0, 0, 0, 61.7, 0, 0, 0, 65.4, 0, 0, 0, 82.4, 0, 0, 0],
        bassDur: 3.5, bassCutoff: 380,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        lead: [220, 0, 0, 0, 261.6, 0, 220, 0, 329.6, 0, 0, 0, 261.6, 0, 220, 0, 246.9, 0, 0, 0, 261.6, 0, 246.9, 0, 220, 0, 0, 0, 0, 0, 0, 0],
      },
      { // サビ — soaring hook + chord pads + running bass
        bass: [110, 0, 110, 0, 130.8, 0, 130.8, 0, 164.8, 0, 164.8, 0, 130.8, 0, 110, 0, 110, 0, 110, 0, 130.8, 0, 130.8, 0, 174.6, 0, 164.8, 0, 130.8, 0, 110, 0],
        bassDur: 1.5, bassCutoff: 520,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        hatDouble: true,
        lead: [440, 0, 0, 0, 523.3, 0, 0, 0, 440, 0, 349.2, 0, 329.6, 0, 0, 0, 440, 0, 0, 0, 659.3, 0, 523.3, 0, 440, 0, 349.2, 0, 329.6, 0, 261.6, 0],
        pad: [220, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 220, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        arp: [220, 261.6, 329.6, 440, 0, 0, 0, 0, 220, 261.6, 329.6, 440, 0, 0, 0, 0, 220, 261.6, 329.6, 440, 0, 0, 0, 0, 220, 261.6, 329.6, 440, 0, 0, 0, 0],
      },
    ],
    seq: [0, 0, 1, 1],
  },
  {
    name: '宵闇の追走',   // 1号館1階: 緊迫の刻み ⇄ 疾走サビが交互に来る追走曲
    replaceBase: true,
    sections: [
      { // Aメロ — muted ostinato + low murmuring lead
        bass: [55, 0, 55, 0, 55, 0, 65.4, 0, 55, 0, 55, 0, 61.7, 0, 65.4, 0, 55, 0, 55, 0, 55, 0, 65.4, 0, 82.4, 0, 65.4, 0, 61.7, 0, 55, 0],
        bassDur: 1.1, bassCutoff: 340,
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        lead: [110, 0, 0, 130.8, 0, 0, 110, 0, 0, 0, 123.5, 0, 110, 0, 0, 0, 110, 0, 0, 130.8, 0, 0, 164.8, 0, 0, 0, 130.8, 0, 110, 0, 0, 0],
      },
      { // サビ — octave-jump bass + four-on-the-floor snare + fast run hook
        bass: [55, 0, 110, 0, 55, 0, 110, 0, 65.4, 0, 130.8, 0, 65.4, 0, 130.8, 0, 55, 0, 110, 0, 55, 0, 110, 0, 87.3, 0, 174.6, 0, 82.4, 0, 164.8, 0],
        bassDur: 1.2, bassCutoff: 520,
        snare: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        hatDouble: true,
        lead: [440, 0, 349.2, 329.6, 0, 261.6, 0, 246.9, 220, 0, 246.9, 261.6, 329.6, 0, 349.2, 0, 440, 0, 349.2, 329.6, 0, 523.3, 0, 440, 349.2, 0, 329.6, 261.6, 246.9, 0, 220, 0],
      },
    ],
    seq: [0, 1],
  },
  {
    name: '金襴の凱歌',   // 1号館1階: 琴のスカ調Aメロ×2 → 凱歌アンセムのサビ (6小節構成)
    replaceBase: true,
    sections: [
      { // Aメロ — offbeat bass + koto arpeggio
        bass: [0, 0, 110, 0, 0, 0, 110, 0, 0, 0, 130.8, 0, 0, 0, 130.8, 0, 0, 0, 110, 0, 0, 0, 110, 0, 0, 0, 164.8, 0, 0, 0, 130.8, 0],
        bassDur: 1.2, bassCutoff: 520,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        arp: [440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0],
      },
      { // サビ — anthem lead in long notes + chord pads + quarter-note bass
        bass: [110, 0, 0, 0, 110, 0, 0, 0, 130.8, 0, 0, 0, 130.8, 0, 0, 0, 110, 0, 0, 0, 110, 0, 0, 0, 164.8, 0, 0, 0, 174.6, 0, 0, 0],
        bassDur: 3, bassCutoff: 460,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
        hatDouble: true,
        lead: [349.2, 0, 0, 0, 329.6, 0, 0, 0, 440, 0, 0, 0, 0, 0, 329.6, 349.2, 440, 0, 0, 0, 523.3, 0, 0, 0, 440, 0, 349.2, 0, 329.6, 0, 0, 0],
        pad: [220, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 220, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
    ],
    seq: [0, 0, 1],
  },
  {
    name: 'モンスターバトル', // もりプロ専用: ロックのAメロ → サビだけ8bitが飛び込むハイブリッド
    replaceBase: true,
    sections: [
      { // Aメロ — 歪んだギャロップベースと低音リフの戦闘ロック
        bass: [110, 0, 110, 110, 0, 110, 110, 0, 110, 0, 110, 110, 0, 123.5, 130.8, 0, 110, 0, 110, 110, 0, 110, 110, 0, 130.8, 0, 130.8, 130.8, 0, 123.5, 110, 0],
        bassDur: 1.2, bassCutoff: 480,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        hatDouble: true,
        lead: [220, 0, 220, 261.6, 0, 220, 0, 196, 220, 0, 220, 261.6, 293.7, 0, 261.6, 0, 220, 0, 220, 261.6, 0, 220, 0, 329.6, 293.7, 261.6, 220, 0, 196, 0, 220, 0],
      },
      { // Bメロ — 半音階で上昇する橋渡し: 8bitアルペジオが遠くから忍び込み、サビへの伏線を張る
        bass: [110, 0, 0, 0, 110, 0, 110, 0, 130.8, 0, 0, 0, 130.8, 0, 130.8, 0, 146.8, 0, 0, 0, 146.8, 0, 146.8, 0, 164.8, 0, 164.8, 0, 174.6, 0, 164.8, 0],
        bassDur: 1.6, bassCutoff: 460,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
        hatDouble: true,
        lead: [220, 0, 261.6, 0, 293.7, 0, 0, 0, 261.6, 0, 293.7, 0, 329.6, 0, 0, 0, 293.7, 0, 329.6, 0, 349.2, 0, 0, 0, 392, 0, 415.3, 0, 440, 0, 0, 0],
        chipArp: [220, 0, 261.6, 0, 329.6, 0, 261.6, 0, 246.9, 0, 293.7, 0, 349.2, 0, 293.7, 0, 220, 0, 261.6, 0, 329.6, 0, 261.6, 0, 415.3, 0, 493.9, 0, 587.3, 0, 493.9, 0],
      },
      { // Bメロ3回目 — Bの上昇を引き継ぎつつ、大音量ライザーとスネアロールでサビへ雪崩れ込む
        bass: [110, 0, 0, 0, 110, 0, 110, 0, 130.8, 0, 0, 0, 130.8, 0, 130.8, 0, 146.8, 0, 146.8, 0, 164.8, 0, 164.8, 0, 174.6, 0, 174.6, 0, 164.8, 164.8, 174.6, 174.6],
        bassDur: 1.3, bassCutoff: 470,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1],
        hatDouble: true,
        lead: [261.6, 0, 293.7, 0, 329.6, 0, 0, 0, 293.7, 0, 329.6, 0, 349.2, 0, 0, 0, 392, 0, 415.3, 0, 440, 0, 0, 0, 440, 0, 493.9, 0, 523.3, 0, 0, 0],
        chipArp: [220, 0, 261.6, 0, 329.6, 0, 440, 0, 523.3, 0, 587.3, 0, 659.3, 0, 880, 0, 220, 261.6, 329.6, 440, 523.3, 587.3, 659.3, 880, 440, 523.3, 659.3, 880, 659.3, 880, 1046.5, 1318.5],
        chipArpVol: 0.14,
      },
      { // サビ — ハイブリッド: バンド全体(リフ・パッド・和太鼓)の中で8bitがメロディを取る
        chip: true,
        bass: [110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 110, 116.5, 116.5, 123.5, 123.5, 110, 110, 110, 110, 110, 110, 110, 110, 103.8, 103.8, 103.8, 103.8, 116.5, 116.5, 123.5, 123.5],
        bassDur: 0.9, bassCutoff: 500,
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        hatDouble: true,
        chipNoise: [0, 0, 1, 0, 2, 0, 1, 1, 0, 0, 1, 0, 2, 0, 2, 2],
        riff: [220, 0, 0, 220, 0, 0, 220, 0, 261.6, 0, 0, 261.6, 0, 0, 220, 0, 220, 0, 0, 220, 0, 0, 220, 0, 207.7, 0, 0, 207.7, 0, 0, 246.9, 0],
        pad: [220, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 174.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        taiko: [0, 0, 0, 0, 110, 0, 0, 0, 0, 0, 110, 0, 110, 0, 0, 0, 0, 0, 0, 0, 110, 0, 0, 0, 0, 0, 110, 0, 130.8, 0, 0, 0],
        lead: [659.3, 0, 698.5, 659.3, 0, 659.3, 698.5, 659.3, 587.3, 0, 523.3, 0, 440, 0, 415.3, 440, 523.3, 0, 587.3, 523.3, 0, 523.3, 587.3, 523.3, 493.9, 0, 440, 0, 415.3, 0, 440, 0],
        arp: [220, 261.6, 329.6, 261.6, 220, 261.6, 329.6, 261.6, 246.9, 293.7, 349.2, 293.7, 246.9, 293.7, 349.2, 293.7, 220, 261.6, 329.6, 261.6, 220, 261.6, 329.6, 261.6, 207.7, 246.9, 293.7, 246.9, 415.3, 493.9, 587.3, 493.9],
      },
    ],
    seq: [0, 0, 0, 0, 1, 1, 2, 3, 3],
  },
  {
    name: '大太鼓の舞',       // A6ブース専用: 音程付き和太鼓がメロディを打つ
    replaceBase: true,
    sections: [
      { // Aメロ — 太鼓の呼びかけ + 締太鼓 + 低いドローン
        bass: Array(32).fill(0),
        bassDur: 1, bassCutoff: 400,
        snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
        taiko: [110, 0, 0, 0, 110, 0, 130.8, 0, 164.8, 0, 0, 0, 130.8, 0, 110, 0, 110, 0, 110, 0, 130.8, 0, 130.8, 0, 164.8, 0, 130.8, 0, 110, 0, 0, 0],
        pad: [110, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
      { // サビ — 連打の太鼓ロールと琴の彩り
        bass: Array(32).fill(0),
        bassDur: 1, bassCutoff: 400,
        snare: [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        hatDouble: true,
        taiko: [110, 110, 0, 110, 130.8, 0, 110, 0, 164.8, 164.8, 0, 164.8, 174.6, 0, 164.8, 0, 110, 110, 0, 110, 130.8, 0, 130.8, 0, 164.8, 0, 174.6, 0, 220, 0, 0, 0],
        arp: [440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0, 440, 349.2, 329.6, 261.6, 246.9, 220, 0, 0],
        pad: [110, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
    ],
    seq: [0, 1],
  },
  kpalBattleBgm,
  oniBattleBgm,
  preBossBattleBgm, // 「紫祭終章」の書き出し音源をタイムホールの飛行BGMにも使用。
  ...INDOOR_BGM.map(entry => entry.style),
  magicBattleBgm,
  pastBattleBgm,
  pastSmokeBgm,
  councilChaseBgm,
  dragonBattleBgm,
  utsuroBattleBgm,
  { ...utsuroBattleBgm, name: '終祭決戦 — 未来を取り戻せ', recording: utsuroSecondMusicUrl, bpm: 180 },
]

// Which arrangements each venue draws from (indoor = the full-song trial set)
const BATTLE_STYLE_POOLS: Record<MapId, number[]> = {
  outdoor: [0, 1, 2, 3],
  indoor: [4, 5, 6],
  indoor2: [4, 5, 6],
  cafeteria: [4, 5, 6],
  building8: [4, 5, 6],
  building10: [4, 5, 6],
}

// Per-booth overrides — these booths always play their own signature song
const ROOM_BGM: Record<string, number> = {
  ...Object.fromEntries(INDOOR_BGM.map(entry => [entry.roomId, BATTLE_STYLES.indexOf(entry.style)])),
  MAGIC: BATTLE_STYLES.indexOf(magicBattleBgm),
  B2: 10,   // 学友会の鬼 → 鬼門の咆哮
  C4: 9,    // KPAL → 氷華の激戦
  A10: 7,   // もりプロ → モンスターバトル
  A4: 3,   // ハンドボールサークル → 祭囃子ロック（従来の選曲を固定）
  A6: 3,   // 行列ドラゴン → ハンドボールサークルと同じ祭囃子ロック
  A9: 2,   // 健康栄養学科有志 → 重厚ロック（従来の選曲を固定）
}

type StampMusicRoom = Pick<Room, 'id' | 'map' | 'name'>

function battleStyleFor(room: Pick<Room, 'id' | 'map'>) {
  if (room.id === 'B2' || room.id === 'PAST-ONI') return ROOM_BGM.B2
  if (room.id === UTSURO_BATTLE_ID) return BATTLE_STYLES.indexOf(utsuroBattleBgm)
  if (room.id === 'PAST-DRAGON') return BATTLE_STYLES.indexOf(dragonBattleBgm)
  if (room.id.startsWith('PAST-')) return BATTLE_STYLES.indexOf(pastBattleBgm)
  const pool = BATTLE_STYLE_POOLS[room.map]
  return ROOM_BGM[room.id] ?? pool[hashId(room.id) % pool.length]
}

interface FestivalAudio {
  cinematicOutput: () => { context: AudioContext; output: AudioNode }
  elapsed: () => number
  beat: () => number
  isMuted: () => boolean
  isPlaying: () => boolean
  setMuted: (m: boolean) => void
  fadeBgm: (volume: number, durationMs: number, delayMs?: number) => void
  setIntensity: (mode: 'map' | 'battle') => void
  setMapTheme: (theme: MapMusicTheme) => void
  setPastCorruption: (level: number) => void
  setBattleStyle: (idx: number, restart?: boolean) => void
  sfx: (kind: 'special' | 'recruit' | 'american-swing' | 'american-punch' | FrySound | GachaSound | OniAssemblySound | DragonStorySound | SpotlightSound | StarThrowSound | UtsuroFinaleSound | EndingSound) => void
  releaseRecordings: () => void
  dispose: () => void
}

function StampBookMusic({ mapTheme, children }: {
  mapTheme: MapMusicTheme
  children: (play: (room: StampMusicRoom) => void, playing: StampMusicRoom | null) => ReactNode
}) {
  const [playing, setPlaying] = useState<StampMusicRoom | null>(null)
  const restore = useRef<(() => void) | null>(null)
  useEffect(() => () => { restore.current?.() }, [])
  const play = (room: StampMusicRoom) => {
    const previousMuted = getFestivalAudio()?.isMuted() ?? true
    const audio = getFestivalAudio() ?? startFestivalAudio(mapTheme)
    if (!audio) return
    if (!restore.current) restore.current = () => {
      audio.setMapTheme(mapTheme)
      audio.setIntensity('map')
      audio.setMuted(previousMuted)
    }
    audio.setMapTheme(room.id.startsWith('PAST-') ? 'past' : 'present')
    audio.setBattleStyle(battleStyleFor(room))
    audio.setIntensity('battle')
    audio.setMuted(false)
    setPlaying(room)
  }
  return children(play, playing)
}

// Persistent BGM singleton — started by the user's BGM opt-in on the map notice,
// it keeps playing across map ⇄ battle. Full songs can replace the map melody
// and taiko with their own voices; battle buses fade out on return to the map.
let festivalAudio: FestivalAudio | null = null
function getFestivalAudio() { return festivalAudio }
const festivalAudioListeners = new Set<() => void>()
function notifyFestivalAudio() { festivalAudioListeners.forEach(listener => listener()) }
function subscribeFestivalAudio(listener: () => void) {
  festivalAudioListeners.add(listener)
  return () => { festivalAudioListeners.delete(listener) }
}
function festivalAudioPlaying() { return festivalAudio?.isPlaying() ?? false }
function useFestivalAudioPlaying() {
  return useSyncExternalStore(subscribeFestivalAudio, festivalAudioPlaying, () => false)
}
function setFestivalAudioEnabled(enabled: boolean, theme: MapMusicTheme = 'present') {
  saveBgmPreference(enabled)
  const audio = getFestivalAudio() ?? (enabled ? startFestivalAudio(theme) : null)
  audio?.setMuted(!enabled)
  return audio
}
function restoreFestivalAudio(theme: MapMusicTheme = 'present') {
  // Each music-owning screen can restore independently of a mounted map.
  // Restoration never overwrites an explicit off choice or a temporary fade.
  return getFestivalAudio() ?? (readBgmPreference() === true ? startFestivalAudio(theme) : null)
}
let pastMusicCorruption = 0
function setPastMusicCorruption(level: number) {
  pastMusicCorruption = Number.isFinite(level) ? Math.max(0, Math.min(3, Math.floor(level))) : 0
  festivalAudio?.setPastCorruption(pastMusicCorruption)
}

function startFestivalAudio(initialTheme: MapMusicTheme = 'present'): FestivalAudio | null {
  if (festivalAudio) {
    festivalAudio.setMapTheme(initialTheme)
    return festivalAudio
  }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  const ctx = recoverAudioContext(new AC())
  const master = ctx.createGain()
  master.gain.value = 0.4
  // Scene fades affect every music voice while preserving the user's mute setting and SFX.
  const musicBus = ctx.createGain()
  musicBus.connect(master)
  const recordedMusic = createRecordedBattleMusic(ctx, musicBus)
  // mild tanh drive for the rock edge
  const shaper = ctx.createWaveShaper()
  const curve = new Float32Array(256)
  for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(2.2 * x) }
  shaper.curve = curve
  shaper.connect(musicBus)
  master.connect(ctx.destination)

  // battle-only arrangement bus — 0 on the map, 1 in battle
  const battleBus = ctx.createGain()
  battleBus.gain.value = 0
  battleBus.connect(shaper)

  // map-melody bus — ducked when a replaceBase battle song takes over
  const leadBus = ctx.createGain()
  leadBus.gain.value = 1
  leadBus.connect(shaper)

  // taiko heartbeat bus — silent on the map, opens during battles
  const drumBus = ctx.createGain()
  drumBus.gain.value = 0
  drumBus.connect(musicBus)

  // 8-bit chip voices stay clean of the shared rock drive chain.
  const chipBus = ctx.createGain()
  chipBus.gain.value = 0
  chipBus.connect(musicBus)

  const noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate)
  const nd = noiseBuf.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  // Real 和太鼓 hits (CC0 recordings) — decoded async; the synthesized voices
  // below remain as a fallback until decoding finishes (or if fetch fails)
  let donHardBuf: AudioBuffer | null = null
  let donSoftBuf: AudioBuffer | null = null
  let kaBuf: AudioBuffer | null = null
  const loadSample = (url: string, assign: (b: AudioBuffer) => void) => {
    fetch(url)
      .then(r => r.arrayBuffer())
      .then(a => ctx.decodeAudioData(a))
      .then(assign)
      .catch(() => {})
  }
  loadSample(taikoDonHardUrl, b => { donHardBuf = b })
  loadSample(taikoDonSoftUrl, b => { donSoftBuf = b })
  loadSample(taikoKaUrl, b => { kaBuf = b })
  // dur: audible length before the tail is faded — keeps fast rolls from stacking mud
  const playSample = (t: number, buf: AudioBuffer, rate: number, vol: number, dest: AudioNode, dur: number) => {
    const s = ctx.createBufferSource()
    s.buffer = buf
    s.playbackRate.value = rate
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.setTargetAtTime(0.0001, t + dur, 0.1)
    s.connect(g); g.connect(dest)
    s.start(t); s.stop(t + dur + 0.5)
  }

  // bachi "カッ" — the stick-on-skin slap transient shared by both taiko voices
  const bachiSlap = (t: number, vol: number, dest: AudioNode) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2800; f.Q.value = 0.8
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04)
    s.connect(f); f.connect(g); g.connect(dest)
    s.start(t); s.stop(t + 0.05)
  }
  const drum = (t: number, deep: boolean) => {          // taiko "don" (base heartbeat)
    if (donHardBuf && donSoftBuf) {
      // real hit: hard/soft layers + bachi attack, clean of the drive chain
      playSample(t, deep ? donHardBuf : donSoftBuf, deep ? 0.95 : 1.2, deep ? 1.05 : 0.7, drumBus, deep ? 0.7 : 0.4)
      if (kaBuf) playSample(t, kaBuf, 1.1, deep ? 0.4 : 0.25, drumBus, 0.15)
      return
    }
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(deep ? 190 : 160, t)
    o.frequency.exponentialRampToValueAtTime(deep ? 40 : 52, t + 0.09)
    g.gain.setValueAtTime(deep ? 1.15 : 0.85, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + (deep ? 0.34 : 0.22))
    o.connect(g); g.connect(drumBus)
    o.start(t); o.stop(t + (deep ? 0.36 : 0.24))
    bachiSlap(t, deep ? 0.3 : 0.18, drumBus)
  }
  // 8-bit chip voices — pulse waves with GB-style duty cycles + stepped decay
  const makePulseWave = (duty: number) => {
    const n = 32
    const real = new Float32Array(n)
    const imag = new Float32Array(n)
    for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty)
    return ctx.createPeriodicWave(real, imag)
  }
  const pulse25 = makePulseWave(0.25)
  const pulse125 = makePulseWave(0.125)
  const chipTone = (t: number, freq: number, dur: number, vol: number, wave: PeriodicWave | 'square') => {
    const o = ctx.createOscillator(); const g = ctx.createGain()
    if (wave === 'square') o.type = 'square'
    else o.setPeriodicWave(wave)
    o.frequency.value = freq
    g.gain.setValueAtTime(vol, t)
    g.gain.setValueAtTime(vol * 0.65, t + dur * 0.5)
    g.gain.setValueAtTime(vol * 0.38, t + dur * 0.78)
    g.gain.linearRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(chipBus)
    o.start(t); o.stop(t + dur + 0.02)
  }
  const chipNoiseHit = (t: number, kind: number) => {   // noise channel: 1=hat 2=snare 3=kick
    const s = ctx.createBufferSource(); s.buffer = noiseBuf
    const f = ctx.createBiquadFilter(); const g = ctx.createGain()
    if (kind === 3) { f.type = 'lowpass'; f.frequency.value = 320; g.gain.setValueAtTime(0.95, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1) }
    else if (kind === 2) { f.type = 'bandpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09) }
    else { f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(0.26, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03) }
    s.connect(f); f.connect(g); g.connect(chipBus)
    s.start(t); s.stop(t + 0.12)
  }
  // pitched 和太鼓 strike — real recording pitched via playback rate (freq 110 = A2
  // plays the sample as-is); synthesized skin+body+slap stays as the fallback
  const taikoMelody = (t: number, freq: number) => {
    if (donHardBuf) {
      playSample(t, donHardBuf, freq / 110, 1.0, battleBus, 0.55)
      if (kaBuf) playSample(t, kaBuf, 0.9 + (freq / 110) * 0.3, 0.5, battleBus, 0.15)
      return
    }
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(freq * 2.1, t)
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.06)
    g.gain.setValueAtTime(1.0, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55)
    o.connect(g); g.connect(battleBus)
    o.start(t); o.stop(t + 0.6)
    const o2 = ctx.createOscillator(); const g2 = ctx.createGain()
    o2.type = 'sine'
    o2.frequency.setValueAtTime(freq * 1.63, t)
    o2.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.08)
    g2.gain.setValueAtTime(0.35, t)
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    o2.connect(g2); g2.connect(battleBus)
    o2.start(t); o2.stop(t + 0.2)
    bachiSlap(t, 0.45, battleBus)
  }
  const noise = (t: number, dur: number, freq: number, vol: number, type: BiquadFilterType, dest: AudioNode = master) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf
    s.loop = dur > noiseBuf.duration
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    s.connect(f); f.connect(g); g.connect(dest)
    s.start(t); s.stop(t + dur + 0.02)
  }
  const tone = (t: number, freq: number, dur: number, vol: number, type: OscillatorType, cutoff: number, dest: AudioNode = shaper) => {
    const o = ctx.createOscillator(); const o2 = ctx.createOscillator(); const g = ctx.createGain()
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff
    o.type = type; o.frequency.value = freq
    o2.type = type; o2.frequency.value = freq * 1.006    // slight detune = thicker
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(f); o2.connect(f); f.connect(g); g.connect(dest)
    o.start(t); o.stop(t + dur + 0.02)
    o2.start(t); o2.stop(t + dur + 0.02)
  }

  const startTime = ctx.currentTime + 0.08
  let step = 0
  let battleStyleIdx = 0
  let battleStartStep = 0
  let mapTheme = initialTheme
  let mapStartStep = 0
  let bossSynth: ReturnType<typeof createBossSynth> | null = null
  let smokeSynth: ReturnType<typeof createPastSmokeSynth> | null = null
  let corruptionLevel = pastMusicCorruption
  let corruptionAudio: ReturnType<typeof createPastCorruptionAudio> | null = null
  let intensity: 'map' | 'battle' = 'map'
  // Voices are built only while they can be heard. On the map the battle, drum and chip buses fade to 0, so their
  // voices are built just until that fade has died away. The last few steps built without them keep the song
  // position they were built at, so a battle opening while they are in the look-ahead window still gets them.
  let battleTailUntil = 0
  type LateBattleStep = { i: number; style: number; start: number; map: number }
  const lateBattle: LateBattleStep[] = []
  // The scene fade's last target and end time (see fadeBgm); music faded out to 0 builds no voices at all.
  let musicTarget = 1
  let musicFadeEnd = 0
  const syncCorruption = () => {
    if (!corruptionAudio && mapTheme === 'past' && corruptionLevel > 0) {
      corruptionAudio = createPastCorruptionAudio(ctx, leadBus)
    }
    corruptionAudio?.setLevel(corruptionLevel)
    corruptionAudio?.setActive(mapTheme === 'past' && !(intensity === 'battle' && BATTLE_STYLES[battleStyleIdx % BATTLE_STYLES.length].replaceBase))
  }
  syncCorruption()
  // `late` adds just the battle-bus voices to a step built on the map without them, as they would have been built then.
  const schedule = (i: number, t: number, late?: LateBattleStep) => {
    const six = i % 4
    const beat = Math.floor(i / 4) % 4
    const st = BATTLE_STYLES[(late?.style ?? battleStyleIdx) % BATTLE_STYLES.length]
    if (!late && intensity === 'battle' && st.recording) return
    // Signature songs start on a shared beat, preserving the rhythm-game clock.
    const songStep = st.syncToMap ? i - (late?.map ?? mapStartStep) : st.restartOnEntry ? i - (late?.start ?? battleStartStep) : i
    const sec = st.sections[st.seq[Math.floor(Math.max(0, songStep) / 32) % st.seq.length]]
    const battleLayer = !!late || intensity === 'battle' || ctx.currentTime < battleTailUntil
    if (!battleLayer) {
      lateBattle.push({ i, style: battleStyleIdx, start: battleStartStep, map: mapStartStep })
      if (lateBattle.length > 4) lateBattle.shift()
    }
    const boss = battleLayer && sec.bossSynth ? (bossSynth ??= createBossSynth(ctx, battleBus, drumBus)) : null
    const noteStep = Math.max(0, songStep) % 32
    // base layer — drum + tick are the shared heartbeat; the map melody sits on
    // leadBus so replaceBase battle songs can duck it
    if (battleLayer) {
      if (sec.drums) {
        const hit = sec.drums[noteStep]
        if (songStep >= 0 && hit) {
          if (boss) boss.kick(t, hit === 2)
          else drum(t, hit === 2)
        }
      } else if (six === 0) drum(t, beat === 0)
    }
    if (!late) {
      if (six === 2) noise(t, 0.04, 7000, mapTheme === 'past' ? 0.055 : 0.12, 'highpass', musicBus)
      if (mapTheme === 'past') {
        const mapStep = i - mapStartStep
        if (mapStep >= 0) {
          const section = pastMapBgm.sections[pastMapBgm.seq[Math.floor(mapStep / 32) % pastMapBgm.seq.length]]
          const n = mapStep % 32
          corruptionAudio?.schedule(section, n, t, SIXTEENTH)
          const melody = section.lead?.[n]
          if (melody) tone(t, melody, SIXTEENTH * (section.leadDurations?.[n] ?? 2), 0.12, 'square', 1750, leadBus)
          const root = section.bass[n]
          if (root) tone(t, root, SIXTEENTH * section.bassDur, 0.1, 'triangle', 520, leadBus)
          const sparkle = section.arp?.[n]
          if (sparkle) tone(t, sparkle, SIXTEENTH * 2.4, 0.045, 'triangle', 2200, leadBus)
          const chord = section.pad?.[n]
          if (chord) {
            tone(t, chord, SIXTEENTH * 14, 0.025, 'sine', 650, leadBus)
            tone(t, chord * 1.4983, SIXTEENTH * 14, 0.018, 'sine', 650, leadBus)
          }
        }
      } else {
        const l = LEAD_PATTERN[i % LEAD_PATTERN.length]
        if (l) tone(t, l, SIXTEENTH * 1.4, 0.16, 'square', 2400, leadBus)
      }
    }
    if (songStep < 0 || !battleLayer) return
    if (sec.smokeTexture) (smokeSynth ??= createPastSmokeSynth(ctx, battleBus)).schedule(sec, noteStep, t, SIXTEENTH)
    // battle layer — current arrangement section (2-bar passes ordered by seq)
    // per-voice hybrid rendering: the rock rhythm section (bass/snare/hats) always
    // plays for continuity; `chip` swaps only the melody voices to the 8-bit chip
    const snareVelocity = sec.snare[songStep % sec.snare.length]
    if (snareVelocity) {
      if (boss) boss.snare(t, snareVelocity)
      else noise(t, 0.12, 1900, 0.5 * snareVelocity, 'bandpass', battleBus)
    }
    if (sec.crash && noteStep === 0) noise(t, 0.65, 5600, 0.16, 'highpass', battleBus)
    if (sec.hatDouble && (six === 1 || six === 3)) noise(t, 0.03, 8000, 0.08, 'highpass', battleBus)
    if (sec.chipNoise) { const k = sec.chipNoise[songStep % 16]; if (k) chipNoiseHit(t, k) }
    const b = sec.bass[noteStep]
    if (b) {
      if (boss) boss.bass(t, b, SIXTEENTH * sec.bassDur, sec.bassVol ?? .3)
      else tone(t, b, SIXTEENTH * sec.bassDur, sec.bassVol ?? 0.4, 'sawtooth', sec.bassCutoff, battleBus)
    }
    const power = sec.power?.[noteStep]
    if (power && boss) boss.power(t, power, SIXTEENTH * (sec.powerDur ?? 2.6), sec.powerVol ?? .16)
    const digital = sec.digital?.[noteStep]
    if (digital && boss) boss.digital(t, digital, SIXTEENTH * (sec.digitalDurations?.[noteStep] ?? 1.5), sec.digitalVol ?? .2, sec.digitalMode ?? 'talk')
    if (sec.riff) { const n = sec.riff[noteStep]; if (n) tone(t, n, SIXTEENTH * 2.0, sec.riffVol ?? 0.11, 'square', 2200, battleBus) }
    if (sec.lead) {
      const n = sec.lead[noteStep]
      if (n) {
        if (boss) boss.lead(t, n, SIXTEENTH * (sec.leadDurations?.[noteStep] ?? 1.5), sec.leadVol ?? .2)
        else if (sec.chip) chipTone(t, n, SIXTEENTH * 1.1, 0.13, pulse25)
        else tone(t, n, SIXTEENTH * (sec.leadDurations?.[noteStep] ?? 2.2), sec.leadVol ?? 0.15, 'square', 2600, battleBus)
      }
    }
    if (sec.arp) {
      const n = sec.arp[noteStep]
      if (n) {
        if (sec.chip) chipTone(t, n, SIXTEENTH * 0.95, 0.06, pulse125)
        else tone(t, n, SIXTEENTH * 0.9, sec.arpVol ?? 0.07, 'triangle', 3200, battleBus)
      }
    }
    if (sec.chipArp) { const n = sec.chipArp[noteStep]; if (n) chipTone(t, n, SIXTEENTH * 0.95, sec.chipArpVol ?? 0.07, pulse125) }
    if (sec.pad) {
      const n = sec.pad[noteStep]
      if (n) {
        tone(t, n, SIXTEENTH * 14, sec.padVol ?? 0.05, 'sawtooth', 300, battleBus)
        tone(t, n * 1.4983, SIXTEENTH * 14, (sec.padVol ?? 0.05) * 0.8, 'sawtooth', 300, battleBus)   // fifth
      }
    }
    if (sec.taiko) {
      const n = sec.taiko[noteStep]
      if (n) taikoMelody(t, n)
    }
  }
  // `step` is the look-ahead clock that songs align their entries to; `scheduled` is the first step not yet built.
  let scheduled = 0
  const iv = window.setInterval(() => {
    if (document.hidden || ctx.state !== 'running') return
    // Skip beats missed while background timers were throttled.
    const due = Math.ceil((ctx.currentTime - startTime) / SIXTEENTH)
    step = Math.max(step, due)
    // Muted or faded-out music builds no voices while its clock keeps advancing. Steps still ahead when it turns
    // audible again are built then; only notes begun during the silence lose their tails.
    const silent = mutedFlag || musicTarget === 0 && ctx.currentTime >= musicFadeEnd
    let next = silent ? step : Math.max(scheduled, due)
    while (startTime + next * SIXTEENTH < ctx.currentTime + 0.15) {
      if (!silent) schedule(next, startTime + next * SIXTEENTH)
      next++
    }
    step = Math.max(step, next)
    if (!silent) scheduled = next
  }, 25)

  let mutedFlag = false
  festivalAudio = {
    cinematicOutput: () => ({ context: ctx, output: master }),
    elapsed: () => ctx.currentTime - startTime,
    beat: () => recordedMusic.beat() ?? Math.max(0, ctx.currentTime - startTime) * BPM / 60,
    isMuted: () => mutedFlag,
    isPlaying: () => !mutedFlag && ctx.state === 'running',
    setMuted: m => {
      mutedFlag = m; master.gain.value = m ? 0 : 0.4
      if (!m) {
        void ctx.resume().catch(() => {})
        const st = BATTLE_STYLES[battleStyleIdx % BATTLE_STYLES.length]
        recordedMusic.setTrack(intensity === 'battle' ? st.recording : undefined, st.bpm)
      }
      notifyFestivalAudio()
    },
    fadeBgm: (volume, durationMs, delayMs = 0) => {
      const now = ctx.currentTime
      const gain = musicBus.gain
      const current = gain.value
      const start = now + Math.max(0, delayMs) / 1000
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(current, now)
      gain.setValueAtTime(current, start)
      musicTarget = Math.max(0, Math.min(1, volume)); musicFadeEnd = start + Math.max(0, durationMs) / 1000
      gain.linearRampToValueAtTime(musicTarget, musicFadeEnd)
    },
    setMapTheme: theme => {
      if (mapTheme === theme) return
      mapTheme = theme
      mapStartStep = Math.ceil(step / 4) * 4
      syncCorruption()
    },
    setPastCorruption: level => {
      corruptionLevel = level
      syncCorruption()
    },
    setIntensity: mode => {
      const now = ctx.currentTime
      const st = BATTLE_STYLES[battleStyleIdx % BATTLE_STYLES.length]
      const battle = mode === 'battle'
      // Leaving a battle keeps its voices until the bus fades below hearing (5 time constants, plus the longest tails).
      if (!battle && (intensity === 'battle' || now < battleTailUntil)) battleTailUntil = Math.max(battleTailUntil, now + 5 * (st.fadeSeconds ?? 0.25) + 1.6)
      intensity = mode
      // Entering one adds the battle voices to the steps already built inside the look-ahead window.
      if (battle) for (const late of lateBattle.splice(0)) if (startTime + late.i * SIXTEENTH >= now) schedule(late.i, startTime + late.i * SIXTEENTH, late)
      recordedMusic.setTrack(battle ? st.recording : undefined, st.bpm)
      battleBus.gain.setTargetAtTime(battle && !st.recording ? 1 : 0, now, st.fadeSeconds ?? 0.15)
      chipBus.gain.setTargetAtTime(battle && !st.recording ? 1 : 0, now, st.fadeSeconds ?? 0.15)
      leadBus.gain.setTargetAtTime(battle ? st.mapMelodyGain ?? (st.replaceBase ? 0.12 : 1) : 1, now, st.fadeSeconds ?? 0.25)
      drumBus.gain.setTargetAtTime(battle && !st.recording ? 1 : 0, now, st.fadeSeconds ?? 0.25)
      syncCorruption()
    },
    setBattleStyle: (idx, restart = true) => {
      if (!restart && battleStyleIdx === idx) return
      battleStyleIdx = idx
      battleStartStep = Math.ceil(step / 4) * 4
      const st = BATTLE_STYLES[idx % BATTLE_STYLES.length]
      recordedMusic.setTrack(intensity === 'battle' ? st.recording : undefined, st.bpm, restart)
      syncCorruption()
    },
    // Regular attack judgements are silent; the special-move drum phrase below is quantized.
    sfx: kind => {
      if (mutedFlag) return
      if (kind.startsWith('utsuro-') || kind.startsWith('ending-')) { playUtsuroFinaleSound(ctx, master, kind as UtsuroFinaleSound | EndingSound); return }
      if (kind.startsWith('dragon-')) { playDragonStorySound(ctx, master, kind as DragonStorySound); return }
      if (kind === 'oni-gavel' || kind === 'oni-paper' || kind === 'oni-pass' || kind === 'oni-reject') {
        const now = ctx.currentTime
        if (kind === 'oni-paper') {
          noise(now, .16, 2600, .045, 'bandpass', master)
        } else {
          // A dry wooden strike; the underlying battle clock and song keep running.
          tone(now, kind === 'oni-reject' ? 160 : 220, .14, .12, 'triangle', 1600, master)
          noise(now, .07, 950, .1, 'bandpass', master)
          if (kind === 'oni-gavel') tone(now + .13, 330, .09, .055, 'triangle', 1400, master)
          if (kind === 'oni-pass') [523.25, 783.99].forEach((hz, i) => tone(now + .09 + i * .12, hz, .48, .05, 'sine', 2400, master))
        }
        return
      }
      if (kind === 'recruit') {
        const now = ctx.currentTime
        ;[523.25, 659.25, 783.99, 1046.5].forEach((hz, index) => {
          tone(now + .12 + index * .14, hz, .45, .09, 'triangle', 2600, master)
        })
        ;[523.25, 659.25, 783.99, 1046.5].forEach(hz => tone(now + .78, hz, .8, .045, 'sine', 2800, master))
        return
      }
      if (kind === 'kpal-zazen' || kind === 'kpal-mendako' || kind === 'kpal-crane') {
        const now = ctx.currentTime
        if (kind === 'kpal-zazen') {
          tone(now, 293.66, 1.6, .12, 'sine', 2200, master)
          tone(now, 587.33, 1.2, .045, 'sine', 2600, master)
          tone(now + .08, 880, 1, .025, 'sine', 3200, master)
        } else if (kind === 'kpal-mendako') {
          ;[392, 329.63, 261.63, 196, 146.83].forEach((hz, i) => tone(now + i * .085, hz, .14, .075, 'triangle', 1600, master))
          noise(now + .2, .2, 520, .09, 'lowpass', master)
        } else {
          tone(now, 180, .7, .055, 'sawtooth', 650, master)
          tone(now + .9, 440, .12, .06, 'square', 1100, master)
          tone(now + 1.4, 240, .9, .045, 'sawtooth', 700, master)
        }
        return
      }
      if (kind === 'kpal-camera' || kind === 'kpal-impact' || kind === 'kpal-mochi' || kind === 'kpal-bus') {
        const now = ctx.currentTime
        if (kind === 'kpal-camera') {
          noise(now, .075, 4200, .16, 'highpass', master)
          noise(now + .12, .05, 1700, .1, 'bandpass', master)
        } else if (kind === 'kpal-bus') {
          tone(now, 196, .4, .12, 'sawtooth', 900, master)
          tone(now + .2, 246.94, .55, .09, 'sawtooth', 900, master)
          noise(now + .3, .5, 450, .09, 'lowpass', master)
        } else {
          tone(now, kind === 'kpal-mochi' ? 110 : 65, .35, .2, 'triangle', 1300, master)
          noise(now, .23, 750, .18, 'lowpass', master)
          if (kind === 'kpal-mochi') tone(now + .17, 180, .18, .12, 'sine', 800, master)
        }
        return
      }
      if (kind === 'american-swing' || kind === 'american-punch') {
        const now = ctx.currentTime
        if (kind === 'american-swing') {
          noise(now, .22, 1200, .11, 'bandpass', master)
          noise(now + .06, .16, 2300, .075, 'highpass', master)
        } else {
          tone(now, 62, .26, .23, 'triangle', 750, master)
          tone(now + .015, 105, .15, .1, 'sine', 1200, master)
          noise(now, .12, 850, .2, 'lowpass', master)
          noise(now, .045, 2600, .12, 'bandpass', master)
        }
        return
      }
      if (kind === 'star-throw' || kind === 'star-impact') {
        const now = ctx.currentTime
        if (kind === 'star-throw') {
          tone(now, 1174.66, .11, .045, 'sine', 3500, master)
          tone(now + .035, 783.99, .13, .035, 'sine', 2500, master)
        } else {
          noise(now, .095, 1900, .06, 'bandpass', master)
          tone(now, 196, .13, .065, 'triangle', 1400, master)
        }
        return
      }
      if (kind === 'spotlight-focus' || kind === 'spotlight-flash' || kind === 'spotlight-reveal') {
        const now = ctx.currentTime
        if (kind === 'spotlight-focus') {
          noise(now, .55, 1300, .065, 'bandpass', master)
          ;[196, 293.66, 440, 659.25].forEach((hz, i) => tone(now + i * .12, hz, .2, .045, 'sine', 2200, master))
        } else if (kind === 'spotlight-flash') {
          noise(now, .32, 3800, .10, 'highpass', master)
          tone(now, 1046.5, .42, .08, 'sine', 4200, master)
          tone(now, 130.81, .4, .09, 'triangle', 900, master)
        } else {
          ;[659.25, 783.99, 1046.5].forEach((hz, i) => tone(now + i * .09, hz, .45, .065, 'sine', 3000, master))
        }
        return
      }
      if (kind === 'gacha-turn' || kind === 'gacha-drop') {
        const now = ctx.currentTime
        const count = kind === 'gacha-turn' ? 7 : 2
        for (let i = 0; i < count; i++) {
          const at = now + i * (kind === 'gacha-turn' ? .12 : .1)
          noise(at, .045, kind === 'gacha-turn' ? 1400 + i * 90 : 650, .075, 'bandpass', master)
          tone(at, kind === 'gacha-turn' ? 180 + i * 16 : 420 - i * 130, .065, .06, 'triangle', 1800, master)
        }
        return
      }
      if (kind !== 'special') {
        const now = ctx.currentTime
        if (kind === 'season-pour' || kind === 'season-shake') {
          noise(now, kind === 'season-pour' ? .7 : .1, kind === 'season-pour' ? 4200 : 1800, .07, 'bandpass', master)
          if (kind === 'season-shake') noise(now + .065, .09, 2900, .04, 'highpass', master)
          return
        }
        if (kind === 'fry-drop' || kind === 'fry-tick') {
          noise(now, kind === 'fry-drop' ? .18 : .13, 2300 + Math.random() * 700, kind === 'fry-drop' ? .12 : .035, 'bandpass', master)
          return
        }
        const notes = kind === 'kpal-key' ? [392, 493.88, 587.33, 783.99, 987.77]
          : kind === 'gacha-jackpot' ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
          : kind === 'gacha-open' ? [659.25, 783.99, 1046.5]
          : kind === 'fry-perfect' ? [523.25, 659.25, 783.99, 1046.5]
          : kind === 'fry-serve' ? [392, 523.25, 659.25, 783.99, 1046.5]
          : kind === 'fry-good' ? [523.25, 659.25, 783.99] : [392, 523.25]
        notes.forEach((frequency, index) => {
          const at = now + index * .085
          const oscillator = ctx.createOscillator()
          const gain = ctx.createGain()
          oscillator.type = 'sine'
          oscillator.frequency.value = frequency
          gain.gain.setValueAtTime(0, at)
          gain.gain.linearRampToValueAtTime(.18, at + .008)
          gain.gain.exponentialRampToValueAtTime(.001, at + .38)
          oscillator.connect(gain); gain.connect(master)
          oscillator.start(at); oscillator.stop(at + .4)
          oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
        })
        return
      }
      const rel = Math.max(0, ctx.currentTime - startTime)
      const t = startTime + Math.ceil(rel / SIXTEENTH + 0.001) * SIXTEENTH
      const s = SIXTEENTH
      const zap = (at: number, f0: number, f1: number, vol: number) => {
        const o = ctx.createOscillator(); const g = ctx.createGain()
        o.type = 'square'
        o.frequency.setValueAtTime(f0, at)
        o.frequency.exponentialRampToValueAtTime(f1, at + 0.12)
        g.gain.setValueAtTime(vol, at)
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.16)
        o.connect(g); g.connect(master)
        o.start(at); o.stop(at + 0.18)
      }
      // ドン・タッ・ドーン↑↑ — three strokes across three 16ths + twin rising zaps
      if (donHardBuf) playSample(t, donHardBuf, 0.8, 1.0, master, 0.5)
      if (kaBuf) playSample(t + s, kaBuf, 1.5, 0.9, master, 0.12)
      if (donHardBuf) playSample(t + 2 * s, donHardBuf, 0.75, 0.95, master, 0.6)
      noise(t, 0.1, 3000, 0.5, 'bandpass', master)
      zap(t + s, 320, 960, 0.2)
      zap(t + 2 * s, 480, 1440, 0.2)
    },
    // Drops decoded recordings that are not selected; a later selection fetches and decodes again.
    releaseRecordings: () => recordedMusic.release(),
    dispose: () => {
      recordedMusic.stop()
      clearInterval(iv)
      ctx.removeEventListener('statechange', notifyFestivalAudio)
      ctx.close().catch(() => {})
      festivalAudio = null
      notifyFestivalAudio()
    },
  }
  ctx.addEventListener('statechange', notifyFestivalAudio)
  notifyFestivalAudio()
  return festivalAudio
}

function hashId(id: string) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h) }

// ── First-battle tutorial (会話パート) ──────────────────────────────────────
let tutorialSeen = false   // session-scoped: the tutorial plays once per visit
let specialTutorialSeen = false   // 実際に必殺技を放つまでは、逃走・再挑戦後も案内する

// 初戦(チュートリアル)のブース — ここを変えれば誘導・ロック・セリフが全て追随する
const TUTORIAL_BOOTH_ID = 'A6'
const TUTORIAL_BOOTH_NAME = ROOMS.find(r => r.id === TUTORIAL_BOOTH_ID)!.name


const WELCOME_LINES: DialogueLine[] = [
  { speaker: 'ryu', text: 'ようこそ、藤龍祭へ！' },
  { speaker: 'ryu', text: '僕はりゅうりゅうくんだよ！\n君に会えるのを楽しみにしてたんだ。' },
  { speaker: 'ryu', text: '今年もいろんなお店や企画があるんだって！\n僕と一緒に回ってみない？' },
  { speaker: 'ryu', text: 'おいしいものを食べたり、遊んだり、楽しみだね！\n一緒にたくさん思い出をつくろうね。' },
  { speaker: 'ryu', text: `あっ、カレーのいいにおいがする！\nまずは【${TUTORIAL_BOOTH_NAME}】に行ってみよう！` },
  { speaker: 'ryu', text: `マップにある「ここからスタート！」の目印を探してみてね。\n見つけたら、${TUTORIAL_BOOTH_ID}のブースをタップしてみよう！` },
]

// 初戦チュートリアル会話 — 出展紹介から友好的な勝負へつなぎ、直前に操作を説明
const TUTORIAL_LINES: DialogueLine[] = [
  { speaker: 'ryu', text: 'こんにちは！いいにおいにつられて来ちゃった。ここでは何が食べられるの？' },
  { speaker: 'enemy', text: `ほっほっほ……ようこそ、${TUTORIAL_BOOTH_NAME}へ。私は行列ドラゴンです。自慢のカレーと漬物をご用意しておりますよ。` },
  { speaker: 'ryu', text: 'カレーに漬物！どっちも美味しそうだね。なんだかお腹がすいてきちゃった！' },
  { speaker: 'enemy', text: 'おや、食べるだけでお帰りですか？私とのクイズバトルもございますよ。あなたの実力、少し拝見させていただきましょうか。' },
  { speaker: 'ryu', text: 'クイズバトル？面白そう！君も力を貸してね。一緒に挑戦してみよう！' },
  { speaker: 'ryu', text: 'まずはクイズの正しい答えを選ぼう。バーが中央の【JUST】に来た瞬間にタップすると、大ダメージ！' },
  { speaker: 'ryu', text: '正解すると必殺ゲージもたまるよ。満タンになったら、光った僕のカードをタップして必殺技！使えるようになったら声をかけるね。' },
  { speaker: 'ryu', text: '最初はあわてなくて大丈夫。リズムに乗って、いってみよう！' },
]

const VICTORY_LINES: DialogueLine[] = [
  { speaker: 'enemy', text: 'ぐぬぬ…参った…！ 倒された証に、このブースのスタンプを渡そう！' },
  { speaker: 'ryu', text: 'やったー！ スタンプ、いただきっ！' },
]

const VICTORY_LINES_DRAGON: DialogueLine[] = [
  { speaker: 'enemy', text: 'ほう……また私に勝つとは、やりますね。約束どおり、このブースのスタンプを差し上げましょう。' },
  { speaker: 'ryu', text: 'やったー！スタンプ、ありがとう！' },
]

// 初勝利でスタンプ帳を受け取り、表紙に描かれた藤と龍を物語の伏線にする
const VICTORY_LINES_TUTORIAL: DialogueLine[] = [
  { speaker: 'enemy', text: 'ほう……私に勝つとは、なかなかやりますね。ご褒美に、このスタンプ帳を差し上げましょう。最初のページには、私のブースのスタンプを押しておきますよ。' },
  { speaker: 'ryu', text: 'ありがとう！スタンプ帳だ！ほかの出展でもスタンプをもらえるの？', illustration: 'stamp-book' },
  { speaker: 'enemy', text: 'ええ、ほかの出展でも勝利すれば集められますよ。せいぜい素敵な思い出でいっぱいにしてください。ほっほっほ。', illustration: 'stamp-book' },
  { speaker: 'ryu', text: '……あれ？表紙の絵、藤の花が咲いた大きな木かな。幹が龍にも見えるね。', illustration: 'stamp-book' },
  { speaker: 'ryu', text: 'この木、なんだか親近感が湧くなあ。大切にしようっと！', illustration: 'stamp-book' },
  { speaker: 'ryu', text: 'せっかくだから、この帳面をスタンプでいっぱいにしたいな！君と一緒に集めていこう！', illustration: 'stamp-book' },
  { speaker: 'enemy', text: '私のカレーと漬物も、どうぞお忘れなく。次のお越しを楽しみにしております。' },
  { speaker: 'ryu', text: 'うん、また来るね！さあ、次はどこへ行こうか？' },
]

const DIALOGUE_ILLUSTRATIONS: Record<NonNullable<DialogueLine['illustration']>, { src: string; alt: string }> = {
  'stamp-book': {
    src: ryuryuStampBookImg,
    alt: 'りゅうりゅうくんの緑の両手だけが写り、藤の花と龍のような幹を持つ木が描かれたスタンプ帳の表紙全体を見つめる、絵本風の挿絵',
  },
  'suketto-stamping': {
    src: sukettoStampingImg,
    alt: 'りゅうりゅうくんの緑の両手が持つ、藤の花で縁取られたスタンプ帳に、すけっとの白い手が猫のスタンプを押す、手元のアップの挿絵',
  },
  'ellie-stamping': {
    src: ellieStampingImg,
    alt: 'りゅうりゅうくんが持つ藤の花で縁取られたスタンプ帳に、エリーちゃんが念力で浮かせたスタンプを押す挿絵',
  },
  'pink-ribbon': {
    src: ryuryuPinkRibbonImg,
    alt: '明るい廊下の床を背景に、赤い法被の袖から伸びるりゅうりゅうくんの緑の片手が、ひらひらと揺れる1本のピンクのリボンを持つ手元を、上から見下ろした挿絵',
  },
}

// 会話パート共通UI。ブースでは、会話に参加する仲間を左・相手を右に表示する。
export function DialogueOverlay({ lines, enemy, ryuOpponent = false, onDone }: { lines: DialogueLine[]; enemy?: EnemyAppearance; ryuOpponent?: boolean; onDone: () => void }) {
  const [step, setStep] = useState(0)
  const dialogueRef = useRef<HTMLDivElement>(null)
  useEffect(() => { dialogueRef.current?.focus({ preventScroll: true }) }, [])
  const line = lines[step]
  const committeeGuest = line.guestId ? PAST_COMMITTEE_CHARACTERS[line.guestId as PastStop['id']] : undefined
  const arrivingSpeaker: EnemyAppearance | undefined = line.guestId === 'PAST-DRAGON' ? { name: '大行列ドラゴン', img: gyoretsuDragonStandingImg, emoji: '🐉', tint: '#9b8870' } : committeeGuest ? { name: '紫祭実行委員', img: committeeGuest.image, emoji: '🏮', tint: '#bc9d72' } : line.guestId ? enemyKindFor(line.guestId) : undefined
  const storySpeakers = {
    suketto: { name: 'すけっと', img: sukettoImg, emoji: '🐱', tint: '#e8899a' },
    ellie: { name: 'エリーちゃん', img: ellieImg, emoji: '🦎', tint: '#d98fd0' },
    oni: { name: '学友会の鬼', img: oniImg, emoji: '👹', tint: '#dc2626' },
    narrator: { name: '出会いの記録', img: undefined, emoji: '📖', tint: '#a99ad9' },
    student: { name: GENERATED_ENEMIES.MAGIC.name, img: GENERATED_ENEMIES.MAGIC.img, emoji: '🎩', tint: '#a99ad9' },
  }
  const guest = line.speaker !== 'ryu' && line.speaker !== 'enemy' ? storySpeakers[line.speaker] : undefined
  const dialogueCompanions = (['suketto', 'ellie'] as const).filter(speaker =>
    enemy && enemy.img !== storySpeakers[speaker].img && lines.some(l => l.speaker === speaker))
  const companionSpeaking = dialogueCompanions.some(speaker => line.speaker === speaker)
  const portrait = arrivingSpeaker ?? (guest && !companionSpeaking ? { ...guest, portraitImg: undefined } : enemy)
  const guestSpeaking = line.speaker !== 'ryu' && !companionSpeaking
  const advance = () => {
    if (step < lines.length - 1) setStep(s => s + 1)
    else onDone()
  }
  return (
    <div ref={dialogueRef} className="absolute inset-0 z-50 flex flex-col justify-end cursor-pointer select-none outline-none" onClick={advance} role="button" tabIndex={0} aria-label="会話を次へ" onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!event.repeat) advance() } }}
      style={{ background: line.illustration ? 'rgba(10, 8, 20, 0.92)' : 'var(--dialogue-scene-backdrop, rgba(10, 8, 20, 0.55))' }}>
      {/* スタンプ帳やリボンについての会話では、専用の挿絵を大きく表示 */}
      {line.illustration ? (
        <div className="relative flex-1 min-h-0 mx-3 sm:mx-auto sm:w-full sm:max-w-3xl my-3 pointer-events-none">
          <img src={DIALOGUE_ILLUSTRATIONS[line.illustration].src}
            alt={DIALOGUE_ILLUSTRATIONS[line.illustration].alt}
            className="absolute inset-0 w-full h-full object-contain"
            style={{ filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.3))' }} />
        </div>
      ) : (
      <div className={`relative flex-1 min-h-0 flex items-end justify-between px-4 sm:px-12 pb-3 pointer-events-none ${dialogueCompanions.length ? 'dialogue-with-companion' : ''} ${dialogueCompanions.length === 2 ? 'dialogue-with-two-companions' : ''}`}>
        <div className="dialogue-party flex items-end justify-between">
        {!ryuOpponent && <DialoguePortrait src={shinryuIcon} name="りゅうりゅうくん" tint="#8fe3ae" speaking={line.speaker === 'ryu'} />}
        {dialogueCompanions.map(speaker => {
          const companion = storySpeakers[speaker]
          return <DialoguePortrait key={speaker} src={companion.img} name={speaker === 'ellie' ? 'エリーちゃん' : companion.name}
            tint={companion.tint} speaking={line.speaker === speaker} mirrored />
        })}
        </div>
        {portrait && <DialoguePortrait src={portrait.portraitImg ?? portrait.img} name={portrait.name}
          emoji={portrait.emoji} tint={portrait.tint} speaking={guestSpeaking} />}
      </div>
      )}
      {/* メッセージウィンドウ */}
      <DialogueWindow className="shrink-0 mx-3 sm:mx-auto sm:w-full sm:max-w-xl mb-4"
        speaker={line.speaker === 'ryu' ? 'りゅうりゅうくん' : arrivingSpeaker?.name ?? guest?.name ?? enemy?.name ?? '？？？'}
        speakerColor={line.speaker === 'ryu' ? '#8fe3ae' : '#f0a5a5'} text={line.text} emphasis={line.emphasis}
        footer={<span style={{ animation: 'blink-soft 1.4s ease-in-out infinite' }}>タップで次へ ▼（{step + 1}/{lines.length}）</span>} />
    </div>
  )
}

// ── Booth quiz: 団体ごとの問題は boothQuiz.ts。無いブースだけ地図データから汎用問題を作る ──
interface Quiz { text: string; choices: string[]; answer: string; note?: string; kind?: QuizKind }

function shuffleArr<T>(arr: T[]): T[] {
  const p = [...arr]
  for (let i = p.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  return p
}

// n unique wrong choices drawn from pool (answer excluded)
function pickOthers(pool: string[], answer: string, n: number): string[] {
  return shuffleArr([...new Set(pool)].filter(x => x !== answer)).slice(0, n)
}

const VENUE_FAKES = ['2号館アリーナ', '体育館', '中庭ステージ']

function makeQuestion(room: Room): Quiz {
  const stalls = ROOMS.filter(r => r.role === 'stage' && r.food)
  const foods = stalls.map(s => s.food!)
  const stallNames = stalls.map(s => s.name)

  const candidates: (() => Quiz)[] = []

  // Questions about the booth being challenged (weighted double)
  if (room.food) {
    const menuQ = () => ({
      text: `${room.name} のメニューはどれ？`,
      choices: [...pickOthers(foods, room.food!, 3), room.food!],
      answer: room.food!,
    })
    candidates.push(menuQ, menuQ)
    candidates.push(() => ({
      text: `「${room.food}」を売っているのは？`,
      choices: [...pickOthers(stallNames, room.name, 3), room.name],
      answer: room.name,
    }))
  }

  // General festival questions
  candidates.push(() => {
    const s = stalls[Math.floor(Math.random() * stalls.length)]
    return {
      text: `${s.name} のメニューはどれ？`,
      choices: [...pickOthers(foods, s.food!, 3), s.food!],
      answer: s.food!,
    }
  })
  candidates.push(() => {
    // exclude names that exist on more than one map (e.g. 事務局) — both venues would be correct
    const stages = ROOMS.filter(r => r.role === 'stage')
      .filter(r => !ROOMS.some(o => o !== r && o.role === 'stage' && o.name === r.name && o.map !== r.map))
    const s = stages[Math.floor(Math.random() * stages.length)]
    const correct = MAPS.find(m => m.id === s.map)!.title
    const otherReal = shuffleArr(MAPS.filter(m => m.id !== s.map).map(m => m.title)).slice(0, 3)
    return {
      text: `「${s.name}」があるのは？`,
      choices: [correct, ...otherReal, ...shuffleArr(VENUE_FAKES).slice(0, 3 - otherReal.length)],
      answer: correct,
    }
  })
  candidates.push(() => ({
    text: '藤龍祭のマスコットキャラクターは？',
    choices: ['りゅうりゅうくん', 'ふじまるくん', 'たかりゅうさん', 'けんぷくん'],
    answer: 'りゅうりゅうくん',
  }))

  // 魔法学園の専用戦はショーのため、料金は共通出展クイズで紹介する。
  const magicPrices = getBoothQuizzes('MAGIC')
  if (magicPrices.length) {
    candidates.push(() => magicPrices[Math.floor(Math.random() * magicPrices.length)])
  }

  const quiz = candidates[Math.floor(Math.random() * candidates.length)]()
  return { ...quiz, choices: shuffleArr(quiz.choices) }
}

type HitQuality = 'hit' | 'good' | 'perfect' | 'special'
const HIT_STYLES = {
  hit: { label: 'HIT!', color: '#22d3ee', accent: '#a5f3fc', caption: '正解！ ナイスアタック', scale: 1, sparks: 10 },
  good: { label: 'GOOD!', color: '#4ade80', accent: '#d9f99d', caption: '正解！ いいリズム！', scale: 1.12, sparks: 12 },
  perfect: { label: 'PERFECT!', color: '#fbbf24', accent: '#fff1a6', caption: '正解！ 会心の一撃！', scale: 1.3, sparks: 16 },
  special: { label: 'SPECIAL!', color: '#e879f9', accent: '#fde68a', caption: '必殺技 炸裂！', scale: 1.5, sparks: 18 },
} satisfies Record<HitQuality, { label: string; color: string; accent: string; caption: string; scale: number; sparks: number }>

type BattleDamage = { id: number; v: number } & (
  | { kind: 'enemy'; quality: HitQuality }
  | { kind: 'ally' }
  | { kind: 'party'; amounts: number[] }
  | { kind: 'heal'; restored?: number[] }
)

function PotatoPawEffect({ stage }: { stage: 'charge' | 'impact' }) {
  const count = stage === 'charge' ? 8 : 12
  return (
    <div className="special-potato-paws" data-stage={stage} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2
        return (
          <span key={i} style={{
            left: `${50 + Math.cos(angle) * 46}%`,
            top: `${50 + Math.sin(angle) * 46}%`,
            '--motif-tilt': `${i % 2 === 0 ? -18 : 18}deg`,
            animationDelay: `${(i % 4) * 60}ms`,
          } as CSSProperties}>{i % 2 === 0 ? '🍟' : '🐾'}</span>
        )
      })}
    </div>
  )
}

interface StoryBattleConfig {
  utsuroForm?: 1 | 2
  soundOn?: boolean
  previewDefeat?: boolean
  enemy: EnemyAppearance
  maxHp: number
  dialogue: { intro: DialogueLine[]; victory: DialogueLine[] }
  makeDeck: () => QuizDeck
}

const UTSURO_ROOM: Room = { id: UTSURO_BATTLE_ID, name: '終章 · 亜空間の決戦', map: 'outdoor', role: 'stage', x: 0, y: 0, w: 0, h: 0 }

// All entries (the real map, developer menu and review page) share this flow.
export function TimeHoleAdventure({ previewBattle = false, previewUtsuroDefeat = false, onEndingComplete, onEndingExit, ...props }: TimeHoleGameProps & { previewBattle?: boolean; previewUtsuroDefeat?: boolean; onEndingComplete?: () => void; onEndingExit?: () => void }) {
  const [stage, setStage] = useReloadState<'journey' | 'battle' | 'defeat-preview' | 'ending' | 'retry'>(`time-hole.stage.${previewBattle}.${previewUtsuroDefeat}.${!!props.previewBoss}.${!!props.previewSubspace}`,DEVELOPER_MENU_ENABLED && previewUtsuroDefeat ? 'defeat-preview' : previewBattle && DEVELOPER_MENU_ENABLED ? 'battle' : 'journey')
  const [soundOn, setSoundOn] = useState(() => readBgmPreference() ?? (!previewBattle && !previewUtsuroDefeat))
  const returned = useRef(false)
  useEffect(() => {
    if (stage !== 'journey') return
    // Only the flight uses its own music player. A restored final battle must
    // not inherit the map's flight fade after selecting its battle soundtrack.
    getFestivalAudio()?.fadeBgm(0, 300)
    return () => { getFestivalAudio()?.fadeBgm(1, 300) }
  }, [stage])
  useLayoutEffect(() => {
    if (stage !== 'defeat-preview' && stage !== 'ending' && stage !== 'retry') return
    // Also silence the map when entering the ending directly from its preview.
    const audio = getFestivalAudio() ?? (soundOn ? startFestivalAudio() : null)
    audio?.setMuted(!soundOn); audio?.fadeBgm(0, 300)
    // Later sound toggles and the return to the show own the music from here.
  }, [stage])
  useEffect(() => {
    // Only the real map's ending (the one entry with onEndingExit) frees the art; the developer screens and the review page keep their cache as before.
    // Nothing returns to the time hole after that ending. A passive effect runs after the battle's music cleanup deselects its recording.
    if (!onEndingExit || stage !== 'ending') return
    releaseTimeHoleArt(); getFestivalAudio()?.releaseRecordings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])
  const playEndingMusic = () => {
    returned.current = true
    const audio = getFestivalAudio()
    audio?.setPastCorruption(0); audio?.setMapTheme('present'); audio?.setBattleStyle(ROOM_BGM.MAGIC); audio?.setIntensity('battle'); audio?.fadeBgm(1, 1500)
  }
  const toggleEndingSound = () => {
    const enabled = !soundOn, audio = setFestivalAudioEnabled(enabled)
    setSoundOn(enabled)
    if (returned.current) playEndingMusic()
    else audio?.fadeBgm(0, 0)
  }
  const exitEnding = () => {
    const audio = getFestivalAudio(); audio?.setIntensity('map'); audio?.fadeBgm(1, 600)
    ;(onEndingExit ?? props.onExit)()
  }
  const battleConfig = useMemo<StoryBattleConfig>(() => ({
    soundOn, utsuroForm: 1,
    enemy: { name: 'ウツロ', emoji: '◇', tint: '#b594dc', img: utsuroStanding, fullBody: true },
    maxHp: UTSURO_MAX_HP,
    dialogue: { intro: UTSURO_OPENING_LINES, victory: [] }, makeDeck: createUtsuroQuizDeck,
  }), [soundOn])
  const enterBattle = useCallback((enabled: boolean) => { saveBgmPreference(enabled); setSoundOn(enabled); setStage('battle') }, [setStage])
  // Keep one modal surface open across the journey, battle and ending. Swapping
  // dialogs here briefly exposed (and restored focus to) the map underneath.
  return <UtsuroBattleDialog label={stage === 'journey' ? 'タイムホール' : '亜空間の決戦'}>{stage === 'journey'
    ? <TimeHoleGame {...props} embedded onBattleReady={enterBattle} />
    : stage === 'defeat-preview'
    ? <UtsuroFinaleCinematic mode="defeat" onDone={() => setStage('ending')} onSound={cue => getFestivalAudio()?.sfx(cue)} />
    : stage === 'battle'
    ? <Battle key={stage} room={UTSURO_ROOM} recruited={['A10', 'C4']} formation={['ryu', 'A10', 'C4']} hasStampBook canEscape
        storyBattle={battleConfig} onEscape={props.onExit} onFinish={won => { setSoundOn(!(getFestivalAudio()?.isMuted() ?? true)); setStage(utsuroResult(won)) }} />
    : <UtsuroFinale key={stage} won={stage === 'ending'} onRetry={() => setStage('battle')} onExit={stage === 'ending' ? exitEnding : props.onExit}
        exitLabel={stage === 'ending' && onEndingExit ? '現実の会場へ' : props.exitLabel ?? 'マップへ戻る'} onComplete={onEndingComplete}
        onReturn={playEndingMusic} soundOn={soundOn} onToggleSound={toggleEndingSound} onSound={cue => { if (soundOn) getFestivalAudio()?.sfx(cue) }}
        getAudio={() => getFestivalAudio()?.cinematicOutput() ?? null} />}
  </UtsuroBattleDialog>
}

function PastBattle({ stop, oniJoined, recruited, formation, oniRetry, onFinish, onEscape, previewTako, previewDragonDefeat }: PastBattleRequest & { previewTako?: TakoPreviewStart; previewDragonDefeat?: boolean }) {
  const content = PAST_BATTLES[stop.id]
  const committee = PAST_COMMITTEE_CHARACTERS[stop.id]
  const enemy: EnemyAppearance = { ...content.enemy,
    ...(committee ? { img: committee.image, fullBody: true } : content.enemy.portrait === 'oni' ? { img: oniImg } : content.enemy.portrait === 'dragon' ? { img: gyoretsuDragonStandingImg, fullBody: true } : {}) }
  return <Battle room={{ ...stop, role: 'stage' }} recruited={recruited ?? ['A10', 'C4', ...(oniJoined ? ['PAST-ONI'] : [])]} formation={formation} hasStampBook canEscape
    onFinish={onFinish} onEscape={onEscape} oniRetry={oniRetry} previewTako={previewTako} storyBattle={{ previewDefeat: previewDragonDefeat, enemy, maxHp: content.hp, dialogue: { intro: content.intro, victory: content.victory }, makeDeck: () => createPastQuizDeck(stop.id) }} />
}

// 実際の戦闘表示を、保存済みの進行を変更せず確認するための専用ページ。
export function AmericanBoyPreview() {
  return <BoothBattlePreview roomId="A8" />
}

export function BoothBattlePreview({ roomId }: { roomId: string }) {
  const [attempt, setAttempt] = useState(0)
  if (!import.meta.env.DEV) return null
  const room = ROOMS.find(candidate => candidate.id === roomId && candidate.role === 'stage')
  if (!room) return <p>この出展は見つかりません。</p>
  return <Battle key={roomId + attempt} room={room} recruited={['A10', 'C4']} hasStampBook canEscape
    onFinish={() => setAttempt(value => value + 1)} onEscape={() => setAttempt(value => value + 1)} />
}

// Beat counter of the rhythm bar. The bar's loop writes it every frame; a new beat re-renders
// only the beat-keyed pieces (OnBeat), not the whole battle.
function createBeatStore() {
  let beat = 0
  const listeners = new Set<() => void>()
  return {
    get: () => beat,
    set: (next: number) => { if (next === beat) return; beat = next; listeners.forEach(listener => listener()) },
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  }
}
type BeatStore = ReturnType<typeof createBeatStore>
// The beat is copied into state, so a new beat commits as a default-priority render after the frame
// that crossed it, exactly like the battle's former beat state (useSyncExternalStore would commit it a frame earlier).
function OnBeat({ beats, children }: { beats: BeatStore; children: (beat: number) => ReactNode }) {
  const [beat, setBeat] = useState(beats.get)
  useEffect(() => {
    const sync = () => setBeat(beats.get())
    const unsubscribe = beats.subscribe(sync)
    sync()
    return unsubscribe
  }, [beats])
  return children(beat)
}
// A beat-synced element that stays mounted and rewinds its CSS animation on every beat (at commit, when the old keyed
// remount used to start it), so a beat no longer creates and paints a fresh layer.
function BeatReplay({ beat, className, style, children }: { beat: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    // Seeking alone restarts a finished animation; play() would make it ignore animation-play-state from then on.
    ref.current?.getAnimations().forEach(animation => { animation.currentTime = 0 })
  }, [beat])
  return <span ref={ref} aria-hidden className={className} style={style}>{children}</span>
}
const BEAT_FLASH_STYLE: CSSProperties = { background: `radial-gradient(ellipse at 50% 36%, ${GOLD}30, transparent 60%)`, animation: 'beat-flash 0.45s ease-out both' }
const BEAT_RING_STYLE: CSSProperties = { border: `2px solid ${GOLD}99`, animation: 'ring-out 0.5s ease-out both' }
const BEAT_TAIKO_STYLE: CSSProperties = { animation: 'beat-thump 0.4s ease-out both' }

// The sunburst as a vector image with the old radial mask's fade baked into the rays' fill (gold, 8° of every 20° from
// 12 o'clock). The box is cut to the disc the mask left visible (62% of the farthest corner of the old square), so the
// spinning layer needs no mask pass and is a quarter smaller.
const SUNBURST_BACKGROUND = (() => {
  const point = (deg: number) => `${(1.5 * Math.sin(deg * Math.PI / 180)).toFixed(4)} ${(-1.5 * Math.cos(deg * Math.PI / 180)).toFixed(4)}`
  const rays = Array.from({ length: 18 }, (_, k) => `M0 0L${point(k * 20)}L${point(k * 20 + 8)}Z`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 2 2"><radialGradient id="f" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"><stop offset="0" stop-color="${GOLD}" stop-opacity="${(0x24 / 255).toFixed(4)}"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient><path fill="url(#f)" d="${rays}"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`
})()
const SUNBURST_SIZE = `calc(min(130vw, 900px) * ${(0.62 * Math.SQRT2).toFixed(4)})`

// Ordinary battles' stage dressing. It reads only module constants, so it renders once per battle.
const BattleStageBackdrop = memo(function BattleStageBackdrop() {
  return <>
    {/* rotating sunburst — brightness pulses on every beat (one layer: spin and pulse on the same element) */}
    <div className="absolute left-1/2 top-[36%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      style={{
        width: SUNBURST_SIZE, height: SUNBURST_SIZE,
        background: SUNBURST_BACKGROUND,
        animation: `spin-slow 30s linear infinite, sunburst-pulse ${BEAT_SEC}s ease-in-out infinite`,
      }} />
    {/* wisteria canopy swinging on the beat; the former group filter (brightness .92) and opacity (.6) sit on each raceme */}
    <div className="absolute top-0 left-0 w-full overflow-hidden pointer-events-none" style={{ ...WISTERIA_GRID, height: 'clamp(90px, 15vh, 170px)' }}>
      {[{ x: 90, len: 180 }, { x: 330, len: 230 }, { x: 570, len: 160 }, { x: 800, len: 220 }, { x: 1040, len: 170 }, { x: 1280, len: 230 }].map((c, i) => (
        <WisteriaCluster key={i} x={c.x} len={c.len} delay={i * BEAT_SEC} hue={(i % 2) as 0 | 1} swayDur={BEAT_SEC * 4} tone={BATTLE_WISTERIA_TONE} opacity={0.6} />
      ))}
    </div>

    {/* beat-twinkling light dust */}
    {Array.from({ length: perfCount(24) }).map((_, i) => (
      <span key={`dust-${i}`} className="absolute rounded-full pointer-events-none"
        style={{
          left: `${(i * 397 + 31) % 100}%`, top: `${(i * 211 + 13) % 88}%`,
          width: i % 5 === 0 ? 4 : 2.5, height: i % 5 === 0 ? 4 : 2.5,
          background: i % 3 === 0 ? GOLD : '#c3b2ea',
          animation: `sparkle ${BEAT_SEC * 2}s ${(i % 8) * (BEAT_SEC / 4)}s ease-in-out infinite`,
        }} />
    ))}

    {/* wisteria petals scattering on the beat — one release per beat, 8 beats to fall (lite keeps one per beat: 8) */}
    {Array.from({ length: perfCount(10, .8) }).map((_, i) => (
      <div key={`petal-${i}`} className="absolute pointer-events-none"
        style={{
          left: `${(i * 83 + 11) % 100}%`, top: 0,
          width: 9 + (i % 3) * 4, height: 14 + (i % 3) * 5,
          borderRadius: '60% 40% 55% 45% / 70% 60% 40% 30%',
          background: i % 2 ? 'linear-gradient(160deg, #d8ccf4, #9d88d0)' : 'linear-gradient(160deg, #c3b2ea, #8a6bbe)',
          opacity: 0,
          animation: `petal-fall ${BEAT_SEC * 8}s ${-(i * BEAT_SEC)}s linear infinite`,
        }} />
    ))}

    {/* bamboo silhouettes rocking on the beat (left/right alternate); the old brightness(.45) saturate(.7) filter is baked into the fills */}
    <div className="absolute left-0 bottom-0 h-full pointer-events-none" style={{ width: 'clamp(70px, 12vw, 150px)' }}>
      <div className="w-full h-full"
        style={{ transformOrigin: 'bottom left', animation: `bamboo-rock ${BEAT_SEC * 2}s ease-in-out infinite`, opacity: 0.5 }}>
        <svg className="w-full h-full" viewBox="0 0 160 900" preserveAspectRatio="xMinYMax slice"><BambooSide tone={BATTLE_BAMBOO_TONE} /></svg>
      </div>
    </div>
    <div className="absolute right-0 bottom-0 h-full pointer-events-none" style={{ width: 'clamp(70px, 12vw, 150px)', transform: 'scaleX(-1)' }}>
      <div className="w-full h-full"
        style={{ transformOrigin: 'bottom left', animation: `bamboo-rock ${BEAT_SEC * 2}s ${BEAT_SEC}s ease-in-out infinite`, opacity: 0.5 }}>
        <svg className="w-full h-full" viewBox="0 0 160 900" preserveAspectRatio="xMinYMax slice"><BambooSide tone={BATTLE_BAMBOO_TONE} /></svg>
      </div>
    </div>
  </>
})
const BattleStageForeground = memo(function BattleStageForeground() {
  return <>
    {/* red lanterns — swing locked to 4 beats; the red glow is a gradient drawn behind the emoji (.battle-lantern) */}
    {[8, 88].map((left, i) => (
      <span key={i} className="battle-lantern absolute top-[6%] text-2xl sm:text-3xl pointer-events-none"
        style={{ left: `${left}%`, transformOrigin: 'top center', animation: `sway ${BEAT_SEC * 4}s ${i * BEAT_SEC * 2}s ease-in-out infinite` }}>
        🏮
      </span>
    ))}
    {/* rising notes */}
    {['♪', '♫', '♪', '♬', '♪'].map((n, i) => (
      <span key={i} className="absolute bottom-[4%] font-black pointer-events-none"
        style={{ left: `${[10, 30, 50, 72, 88][i]}%`, color: `${GOLD}aa`, fontSize: 15 + (i % 3) * 5, animation: `note-rise ${BEAT_SEC * (10 + i * 2)}s ${i * BEAT_SEC * 2}s linear infinite`, opacity: 0 }}>
        {n}
      </span>
    ))}

    {/* equalizer glow along the stage floor */}
    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-end gap-1 sm:gap-1.5 pointer-events-none" style={{ width: 'min(86%, 560px)', opacity: 0.35 }}>
      {Array.from({ length: 16 }).map((_, i) => (
        <span key={i} className="flex-1 rounded-t"
          style={{
            height: 12 + ((i * 7 + 3) % 4) * 8,
            background: `linear-gradient(180deg, ${GOLD}cc, ${GOLD}22)`,
            transformOrigin: 'bottom',
            animation: `eq-bounce ${i % 3 === 0 ? BEAT_SEC : BEAT_SEC / 2}s ${(i % 4) * (BEAT_SEC / 8)}s ease-in-out infinite`,
          }} />
      ))}
    </div>
  </>
})

function Battle({ room, recruited, formation, encountered = [], hasStampBook, canEscape, onFinish: finishBattle, onEscape, onGachaReady, oniRetry, previewReward, previewAssembly, previewTako, previewPotato, developerMagicFinale, storyBattle }: { room: Room; recruited: string[]; formation?: PartyId[]; encountered?: string[]; hasStampBook: boolean; canEscape: boolean; onFinish: (won: boolean, hpRatio: number, oniRetry?: PastTakoEncounter) => void; oniRetry?: PastTakoEncounter; onEscape: () => void; onGachaReady?: () => void; previewReward?: GachaReward; previewAssembly?: 1 | 2; previewTako?: TakoPreviewStart; previewPotato?: 1 | 2; developerMagicFinale?: boolean; storyBattle?: StoryBattleConfig }) {
  const h = hashId(room.id)
  const isUtsuro = room.id === UTSURO_BATTLE_ID
  const isUtsuroSecond = isUtsuro && storyBattle?.utsuroForm === 2
  const [utsuroMemoryGame, setUtsuroMemoryGame] = useState<{ id: number; kind: MemoryGame; target: number } | null>(null)
  const activeMemoryGame = useRef<number | null>(null)
  const secondAnswerDamage = useRef(0)
  const UtsuroAvatar = isUtsuroSecond ? UtsuroSecondForm : UtsuroBattleAvatar
  const [utsuroAttackDeck] = useState(createUtsuroAttackDeck)
  const [utsuroAttack, setUtsuroAttack] = useState<UtsuroAttackEvent | null>(null)
  const utsuroTurnCount = useRef(0)
  const [utsuroStory, setUtsuroStory] = useState<UtsuroStoryScene | null>(null)
  const utsuroStorySeen = useRef(new Set<UtsuroStoryId>())
  const [utsuroSupport, setUtsuroSupport] = useState<UtsuroSupportEvent | null>(null)
  const [utsuroSupportDamage, setUtsuroSupportDamage] = useState<number | null>(null)
  const activeUtsuroSupport = useRef<UtsuroSupportEvent | null>(null)
  const utsuroSupportImpact = useRef<number | null>(null)
  const utsuroImpactId = useRef<number | null>(null)
  const afterUtsuroAttack = useRef<(() => void) | null>(null)
  const [memoryDeck] = useState(createCommitteeMemoryDeck)
  const [memoryEvent, setMemoryEvent] = useState<CommitteeMemoryEvent | null>(null)
  const [memoryResult, setMemoryResult] = useState<CommitteeMemoryResult | null>(null)
  const [memoryUnlocked, setMemoryUnlocked] = useState(isUtsuroSecond)
  const memoryAwakened = useRef(isUtsuroSecond)
  const memoryImpactId = useRef<number | null>(null)
  const memoryCrisisId = useRef<number | null>(null)
  const memoryTargets = useRef<number[]>([])
  const afterMemory = useRef<(() => void) | null>(null)
  const isPastBattle = room.id.startsWith('PAST-')
  const department = departmentFor(room.id)
  const spotlightUsed = useRef(false)
  const pendingSpotlight = useRef(false)
  const spotlightResolved = useRef(false)
  const [externalTimingEdges, setExternalTimingEdges] = useState(false)
  const [departmentState, setDepartmentState] = useState(INITIAL_DEPARTMENT_STATE)
  const departmentRef = useRef(departmentState)
  const [departmentAttack, setDepartmentAttack] = useState<DepartmentAttack | null>(null)
  const [paintImpact, setPaintImpact] = useState<{ id: number; target: number; position: number } | null>(null)
  const isSuketto = room.id === 'A10'
  const isAmericanBoy = room.id === 'A8'
  const [americanCounter, setAmericanCounter] = useState<AmericanBoyCounter | null>(null)
  const americanCounterTurn = useRef(0)
  const americanCounterImpact = useRef<number | null>(null)
  const afterAmericanCounter = useRef<(() => void) | null>(null)
  const isKpal = room.id === 'C4'
  const isIndoorGacha = room.id === 'KPAL-INDOOR' && !!onGachaReady
  const isOni = room.id === 'B2' || room.id === 'PAST-ONI'
  const isPastOni = room.id === 'PAST-ONI'
  const isGreatDragon = room.id === 'PAST-DRAGON'
  const dragonNearDefeat = import.meta.env.DEV && isGreatDragon && !!storyBattle?.previewDefeat
  const dragonBattle = useRef(createDragonBattle())
  const [dragonStory, setDragonStory] = useState(() => dragonNearDefeat ? { completed: 4, wallCracks: 2, finalReady: true } : createDragonStory())
  const dragonStoryRef = useRef(dragonStory)
  const isInternal = room.id === 'PAST-INTERNAL'
  const [internalAttack, setInternalAttack] = useState<{ order: number; target: number; questions: Quiz[] } | null>(null)
  const internalOrderCount = useRef(0)
  const internalAnswerCount = useRef(0)
  const afterInternalAttack = useRef<(() => void) | null>(null)
  const hasAssembly = room.id === 'B2'
  const previewStart = isPastOni && (import.meta.env.DEV || DEVELOPER_MENU_ENABLED && (previewTako === 'before-tako' || previewTako === 'oni-defeat')) ? previewTako : undefined
  const [pastTako, setPastTako] = useState(() => (isPastOni ? oniRetry : undefined) ?? createPastTakoEncounter(previewStart === true ? TAKO_SUMMON_HP + 1 : storyBattle?.maxHp ?? 300, typeof previewStart === 'string' ? previewStart : undefined))
  const pastTakoRef = useRef(pastTako)
  const onFinish = (won: boolean, hpRatio: number) => finishBattle(won, hpRatio,
    isPastOni && !won ? retryPastTakoEncounter(pastTakoRef.current) : undefined)
  const summonKind = pastTako.round > 0 ? SUMMON_ORDER[pastTako.round - 1] : null
  const summonOnStage = isPastOni && ['dog', 'bird', 'tako', 'bind', 'recall', 'defeat'].includes(pastTako.phase)
  const takoOnStage = summonOnStage && summonKind === 'tako'
  const warmupOnStage = summonOnStage && summonKind !== 'tako'
  const isMagic = room.id === 'MAGIC'
  const startAtMagicFinale = DEVELOPER_MENU_ENABLED && isMagic && developerMagicFinale === true
  const magicAssistants = useMemo(() => ['ryu' as const, ...magicAssistantIds(recruited)].map(id => PARTY_MEMBERS[id]), [recruited])
  const magicGuestIds = useMemo(() => {
    const otherGuests = encountered.filter(id => id !== 'MAGIC' && id !== 'A6' && id !== 'B2' && !!BOOTH_CHARACTERS[id]).slice(0, 3)
    return ['A6', 'B2', ...otherGuests].filter(id => encountered.includes(id))
  }, [encountered])
  const magicAudience = useMemo(() => {
    const names = new Set<string>()
    return audienceIds([...magicGuestIds, ...encountered], recruited).filter(id => ALL_ROOMS.some(r => r.id === id && r.role === 'stage')).map(id => ({ ...enemyKindFor(id), id })).filter(person => {
      if (names.has(person.name)) return false
      names.add(person.name)
      return true
    })
  }, [encountered, recruited, magicGuestIds])
  const sukettoJoined = recruited.includes('A10')
  const ellieJoined = recruited.includes('C4')
  const battleDialogue = useMemo(() => {
    if (storyBattle) return storyBattle.dialogue
    const otherMagicGuestIds = magicGuestIds.filter(id => id !== 'A6' && id !== 'B2')
    if (isMagic) return { intro: [
      { speaker: 'enemy' as const, text: '地球版 魔法学園へようこそ。今日は、あなたたちを助手に迎えてマジックショーを開きます。' },
      { speaker: 'enemy' as const, text: 'フィナーレには、とっておきの魔法をご用意しています。\n忘れていたお祭りの思い出が、ふと目を覚ます……そんなひとときになるかもしれません。' },
      { speaker: 'ryu' as const, text: '思い出が、目を覚ます？\nどんな魔法なんだろう……最後まで楽しみだね！' },
      { speaker: 'enemy' as const, text: 'ふふ、何が現れるかは、その時のお楽しみ。\nおや、廊下から足音が……。' },
      ...magicGuestIds.map(id => ({ speaker: 'enemy' as const, guestId: id, text: id === 'A6'
        ? 'ほっほっほ。楽しそうな気配に誘われて来ました。今日は行列を作らず、客席から見守りましょう。'
        : id === 'B2' ? '私も拝見しに参りました。ほかのブースの皆さまも、こちらへ向かっております。どうぞ奥のお席からお掛けください。'
        : id === otherMagicGuestIds[0] ? '待って、こっちも見る！ さっき一緒に遊んだみんなにも声をかけてきたよ。どんな魔法が始まるのかな？'
        : id === otherMagicGuestIds[1] ? '舞台に立つって聞いて、応援に来たよ！ さっきの勝負で見せたひらめき、ここでも見せてね！'
        : 'もう席を取ってくれたの？ ありがとう！ みんなと並んでショーを見るのも、楽しみだね！' })),
      { speaker: 'ryu' as const, text: '今まで戦ったみんなが、次々に集まってきた！ 客席から応援してくれるんだね。なんだか緊張してきちゃった！' },
      { speaker: 'suketto' as const, text: '大丈夫、僕も一緒だよ！ みんな、もうすぐ始まるから席に着いてね。僕たちは助手の準備！' },
      { speaker: 'enemy' as const, text: 'では、ひと振りの魔法を。教室よ、今宵だけの劇場に――！' },
    ], victory: [] }
    if (isIndoorGacha) return { intro: INDOOR_GACHA_INTRO_LINES, victory: [] }
    const boothDialogue = boothDialogueFor(room.id, sukettoJoined)
    return withEllieDialogue(room.id, {
      intro: isSuketto ? SUKETTO_BATTLE_LINES : boothDialogue?.intro,
      victory: room.id === TUTORIAL_BOOTH_ID
        ? hasStampBook ? VICTORY_LINES_DRAGON : VICTORY_LINES_TUTORIAL
        : isSuketto ? SUKETTO_VICTORY_LINES : boothDialogue?.victory ?? (isKpal ? [
          { speaker: 'ellie', text: '（おめでとう。スタンプを押すから、帳面を開いて見せてね。）' },
          { speaker: 'ryu', text: 'ありがとう！はい、このページにお願い。' },
          { speaker: 'ellie', text: '（ここだね。……はい、押せたよ。）', illustration: 'ellie-stamping' },
        ] : VICTORY_LINES),
    }, ellieJoined)
  }, [room.id, sukettoJoined, ellieJoined, isSuketto, isKpal, isIndoorGacha, isMagic, magicGuestIds, hasStampBook, storyBattle])
  const [enemy, setEnemy] = useState<Enemy>(() => {
    if (isPastOni && summonKind && pastTako.phase !== 'oni') return { ...SUMMON_APPEARANCES[summonKind], hp: summonKind === 'tako' ? pastTako.takoHp : SUMMON_MAX_HP }
    const maxHp = storyBattle?.maxHp ?? (isSuketto ? MORI_MAX_HP : isKpal ? 250 : isOni ? 300 : 80 + (h % 4) * 20)
    const kind = storyBattle?.enemy ?? enemyKindFor(room.id)
    return { ...kind, fullBody: room.id === TUTORIAL_BOOTH_ID || isKpal || isIndoorGacha || kind.fullBody, hp: dragonNearDefeat ? 1 : isPastOni && (oniRetry || previewStart) ? pastTako.oniHp : import.meta.env.DEV && isSuketto && previewPotato ? Math.round(maxHp * POTATO_CHECKPOINTS[previewPotato - 1]) + 1 : import.meta.env.DEV && hasAssembly && previewAssembly ? previewAssembly === 1 ? 201 : 101 : maxHp, maxHp }
  })
  const enemyRef = useRef(enemy)
  enemyRef.current = enemy
  const [oniSchedule] = useState(() => hasAssembly ? createOniAssemblySchedule() : [])
  const oniMeetingsHeld = useRef(import.meta.env.DEV && isOni && previewAssembly === 2 ? 1 : 0)
  const oniAssemblyClosed = useRef(false)
  const [oniAssembly, setOniAssembly] = useState<OniAssemblySession | null>(null)
  const [oniResolution, setOniResolution] = useState<{ title: string; detail: string } | null>(null)
  const battleQuestionRef = useRef<HTMLDivElement | null>(null)
  const wasInAssembly = useRef(false)
  const [oniEffects, setOniEffects] = useState(EMPTY_ONI_EFFECTS)
  const [committeeHit, setCommitteeHit] = useState(0)
  const [allies, setAllies] = useState<Ally[]>(() => {
    const roster = ['ryu' as const, ...recruited.filter((id): id is PartyId => Object.prototype.hasOwnProperty.call(PARTY_MEMBERS, id))]
    return battleFormation(roster, formation, room.id).map(id => ({ ...PARTY_MEMBERS[id], hp: PARTY_MEMBERS[id].maxHp }))
  })
  const [specialFx, setSpecialFx] = useState<{ ally: Ally; stage: 'charge' | 'impact'; result?: string; outcome?: EllieSpecialEffect; restored?: number[] } | null>(null)
  const specialTurnPending = useRef(false)
  const [gauge, setGauge] = useState(0)             // 必殺ゲージ 0..100
  const [gachaPhase, setGachaPhase] = useState<GachaPhase>('idle')
  const [gachaReward, setGachaReward] = useState<GachaReward | null>(null)
  const [gachaCount, setGachaCount] = useState(0)
  const [gachaMessage, setGachaMessage] = useState('1問答えるごとに、KPALの体験が飛び出す！')
  const [kpalMode, setKpalMode] = useState<KpalMode>('quiz')
  const [ellieStunned, setEllieStunned] = useState(false)
  const [gachaEvent, setGachaEvent] = useState<{ reward: GachaReward; target: number; riddle: KpalRiddle | null; busMode?: BusTrip['mode'] } | null>(null)
  const [gachaEventResult, setGachaEventResult] = useState<KpalEventResult | null>(null)
  const gachaResolved = useRef(false)
  const gachaCompleting = useRef(false)
  const lastRiddle = useRef<string | undefined>(undefined)
  const partyRef = useRef(allies)
  partyRef.current = allies
  const [confirmEscape, setConfirmEscape] = useState(false)
  // ポテトチャレンジはHP75%で揚げる、40%で味付けする。
  const [debuffed, setDebuffed] = useState(dragonNearDefeat)
  const [dragonFx, setDragonFx] = useState(false)
  const [dragonFire, setDragonFire] = useState(false)
  const [dragonScorched, setDragonScorched] = useState(dragonNearDefeat)
  const [dragonRubble, setDragonRubble] = useState(false)
  const [dragonRubbleSettled, setDragonRubbleSettled] = useState(dragonNearDefeat)
  const [dragonBuildingsBroken, setDragonBuildingsBroken] = useState(dragonNearDefeat)
  const [dragonDefeatExiting, setDragonDefeatExiting] = useState(false)
  const [dragonLight, setDragonLight] = useState(false)
  const [dragonWind, setDragonWind] = useState(false)
  const [dragonTail, setDragonTail] = useState(false)
  const [dragonBarGone, setDragonBarGone] = useState(dragonNearDefeat)
  const potatoChallengesStarted = useRef(import.meta.env.DEV && isSuketto && previewPotato === 2 ? 1 : 0)
  const potatoChallengeResolved = useRef(false)
  const pendingIntermission = useRef<PotatoChallenge | 'dragon' | 'dragon-fire' | 'dragon-tail' | 'dragon-wind' | 'dragon-rubble' | 'dragon-light' | null>(null)
  const actionLocked = useRef(false)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const later = (callback: () => void, delay: number) => {
    const timer = setTimeout(() => { timers.current.delete(timer); callback() }, delay)
    timers.current.add(timer)
    return timer
  }
  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear() }, [])
  const [turn, setTurn] = useState(0)               // which ally acts
  // 団体ごとの問題を山札にして、一巡したら並べ直して出す。
  // 1問目は初期化時に1回だけ引く（StrictMode で初期化関数が2回呼ばれても札を捨てないように）
  // KPAL（C4）の通常クイズもここから出す：「そうじゃない」問題を含む。answer() の setQ(nextQuiz()) と解説表示は残すこと
  const quizDeck = useRef<{ deck: QuizDeck | null; first: Quiz } | null>(null)
  if (!quizDeck.current) {
    const deck = storyBattle?.makeDeck() ?? createQuizDeck(room.id)
    quizDeck.current = { deck, first: deck?.next() ?? makeQuestion(room) }
  }
  const nextQuiz = (): Quiz => isGreatDragon && dragonStoryRef.current.finalReady
    ? { ...DRAGON_FINAL_QUESTION, choices: shuffleArr(DRAGON_FINAL_QUESTION.choices) }
    : quizDeck.current?.deck?.next() ?? makeQuestion(room)
  const [q, setQ] = useState<Quiz>(() => dragonNearDefeat ? nextQuiz() : quizDeck.current!.first)
  // 回答後の解説表示中に「次へ」をタップしたら、待たずに次の問題へ進める
  const pendingAdvance = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void } | null>(null)
  const skipReveal = () => {
    const pending = pendingAdvance.current
    if (!pending) return
    clearTimeout(pending.timer)
    timers.current.delete(pending.timer)
    pending.run()
  }
  const markerRef = useRef<HTMLDivElement | null>(null)
  const battleScreenRef = useRef<HTMLDivElement | null>(null)
  const enemyAnchorRef = useRef<HTMLDivElement | null>(null)
  const rhythmBarRef = useRef<HTMLDivElement | null>(null)
  const internalCommandRef = useRef<HTMLDivElement | null>(null)
  const internalTimingRef = useRef<HTMLDivElement | null>(null)
  const allyCardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [beatStore] = useState(createBeatStore)     // beat counter — re-renders only the OnBeat pieces once per beat
  const { playing: audioPlaying, toggle: toggleMute, pressProps: audioPressProps } = useFestivalAudioToggle(enabled => {
    const audio = setFestivalAudioEnabled(enabled, isPastBattle ? 'past' : 'present')
    if (audio && enabled) {
      audio.setBattleStyle(styleIdx, false)
      audio.setIntensity('battle')
    }
  })
  const muted = !audioPlaying
  const [feedback, setFeedback] = useState<{ id: number; text: string; color: string; caption?: string } | null>(null)
  const [dmg, setDmg] = useState<BattleDamage | null>(null)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [combo, setCombo] = useState(0)
  // 登場演出 → 出展ごとの会話 → バトル → 勝利会話 → スタンプ獲得
  const [phase, setPhase] = useState<'utsuroTalk' | 'utsuroSupport' | 'spotlight' | 'tutorial' | 'intro' | 'boothTalk' | 'magicShow' | 'gachaTransition' | 'sukettoTalk' | 'frying' | 'seasoning' | 'assembly' | 'takoSummon' | 'takoReturn' | 'takoBind' | 'takoRecall' | 'takoDefeat' | 'internalOrder' | 'fight' | 'victory' | 'mapReturn' | 'victoryTalk' | 'stamp'>(dragonNearDefeat ? 'fight' : isMagic ? startAtMagicFinale ? 'magicShow' : 'boothTalk' : isPastOni && oniRetry || previewStart || import.meta.env.DEV && (previewReward || hasAssembly && previewAssembly || isSuketto && previewPotato) ? 'fight' : 'intro')
  const showingMagic = isMagic && (phase === 'magicShow' || phase === 'stamp')
  const utsuroOpening = isUtsuro && (phase === 'boothTalk' || phase === 'utsuroTalk')
  // These portraits only appear later in the battle. Keep their downloads out
  // of the cinematic handoff and the opening character's first paint.
  const preloadMemories = isUtsuro && phase !== 'intro'
  useEffect(() => { if (preloadMemories) preloadCommitteeMemories() }, [preloadMemories])
  const magicConversation = isMagic && !showingMagic
  const hpRatioRef = useRef(1)                      // 勝利時のパーティ残りHP割合
  const intro = phase !== 'fight'                   // input lock while curtain/dialogue is up
  const [busy, setBusy] = useState(false)           // lock during resolution
  const fallbackT0 = useRef(performance.now())      // rhythm clock when BGM is off
  const getRhythmBeat = useCallback(() => {
    const audio = getFestivalAudio()
    return audio ? audio.beat() : (performance.now() - fallbackT0.current) / 1000 * (isUtsuroSecond ? 180 : BPM) / 60
  }, [])
  const dmgId = useRef(0)
  const finished = useRef(false)
  const specialCardRef = useRef<HTMLButtonElement | null>(null)
  const needsSpecialTutorial = room.id === TUTORIAL_BOOTH_ID && !hasStampBook && !specialTutorialSeen
  const firstSpecialReady = needsSpecialTutorial && phase === 'fight' && gauge >= 100 && !finished.current
  const specialTutorialOpen = firstSpecialReady && !busy && !confirmEscape

  useEffect(() => {
    if (wasInAssembly.current && phase === 'fight') battleQuestionRef.current?.focus({ preventScroll: true })
    wasInAssembly.current = utsuroOpening || phase === 'utsuroSupport' || phase === 'spotlight' || phase === 'assembly' || phase === 'takoSummon' || phase === 'takoReturn' || phase === 'takoBind' || phase === 'takoRecall' || phase === 'takoDefeat' || phase === 'internalOrder'
  }, [phase])

  useEffect(() => {
    if (!oniResolution) return
    const timer = setTimeout(() => setOniResolution(null), 2600)
    return () => clearTimeout(timer)
  }, [oniResolution])

  useEffect(() => {
    if (specialTutorialOpen) specialCardRef.current?.focus({ preventScroll: true })
  }, [specialTutorialOpen])

  // Intro curtain — timeline rides the beat grid: slash on beat 1, text lands on
  // beats 2-3, holds ~3 beats bobbing to the music, fades on beat 6.5 (~3.1s total)
  // Depend on the destination, not the dialogue object: beat updates may recreate
  // that object (e.g. indoor KPAL omits encountered), repeatedly resetting the timer.
  const hasIntroDialogue = !!battleDialogue.intro?.length
  useEffect(() => {
    if (phase !== 'intro') return
    const t = setTimeout(() => {
      const toTutorial = !hasStampBook && !tutorialSeen && room.id === TUTORIAL_BOOTH_ID
      setPhase(toTutorial ? 'tutorial' : isSuketto ? 'sukettoTalk' : hasIntroDialogue ? 'boothTalk' : 'fight')
    }, isUtsuroSecond ? UTSURO_SECOND_INTRO_MS : isUtsuro ? UTSURO_INTRO_MS : 3200)
    return () => clearTimeout(t)
  }, [phase, hasStampBook, room.id, isSuketto, hasIntroDialogue, isUtsuro, isUtsuroSecond])

  // 勝利演出 (敵消滅 + 勝利!) → 勝利会話へ — 開きっぱなしの逃走確認も閉じる
  useEffect(() => {
    if (phase !== 'victory') return
    setConfirmEscape(false)
    setGachaEvent(null)
    setKpalMode('quiz')
    if (isUtsuro) { getFestivalAudio()?.fadeBgm(0, 800); return } // The defeat cinematic owns completion.
    if (isGreatDragon) return // The story scene owns its completion, including skip.
    const t = setTimeout(() => setPhase(isPastOni ? 'stamp' : 'victoryTalk'), isPastOni ? 900 : 1500)
    return () => clearTimeout(t)
  }, [phase])

  // The map stays mounted underneath: fade the finished battle away, then start
  // its map conversation in the same update that records the clear.
  useEffect(() => {
    if (phase !== 'mapReturn') return
    const timer = setTimeout(() => onFinish(true, hpRatioRef.current), 500)
    return () => clearTimeout(timer)
  }, [phase])

  // スタンプ獲得演出 (判子ドン + SE) → リザルトへ
  useEffect(() => {
    if (phase !== 'stamp') return
    const se = setTimeout(() => getFestivalAudio()?.sfx('special'), 650)
    const t = setTimeout(() => (isGreatDragon || isPastOni) ? setPhase('mapReturn') : onFinish(true, hpRatioRef.current), 2600)
    return () => { clearTimeout(se); clearTimeout(t) }
  }, [phase])

  // Battle arrangement — each booth gets its own battle style layered onto the
  // persistent BGM while this screen is mounted; the map arrangement returns after
  const styleIdx = isUtsuroSecond ? BATTLE_STYLES.findIndex(style => style.recording === utsuroSecondMusicUrl) : battleStyleFor(room)
  const styleName = BATTLE_STYLES[styleIdx].name
  useEffect(() => {
    const theme = isPastBattle ? 'past' : 'present'
    const enabled = isUtsuro ? (storyBattle?.soundOn ?? readBgmPreference() === true) : readBgmPreference() === true
    const a = getFestivalAudio() ?? (enabled ? startFestivalAudio(theme) : null)
    if (isUtsuro) {
      a?.setMuted(!enabled)
      a?.fadeBgm(1, 900)
    }
    a?.setMapTheme(isPastBattle ? 'past' : 'present')
    a?.setBattleStyle(styleIdx)
    a?.setIntensity('battle')
    return () => {
      if (isUtsuro) getFestivalAudio()?.fadeBgm(0, 300)
      // A completed magic show hands its music to the past-chapter transition.
      if (!(isMagic && finished.current)) getFestivalAudio()?.setIntensity('map')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Marker + pulses track the audio clock: the marker crosses the centre exactly on each beat.
  // The marker is driven imperatively via ref — per-frame setState would re-render the whole
  // battle tree at display refresh rate, which stutters on low-end phones.
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const beats = getRhythmBeat()
      const pos = battleRhythmPosition(beats)
      const m = markerRef.current
      if (m) m.style.transform = `translateX(${pos - 50}%)`
      beatStore.set(Math.floor(beats))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The visual windows and hit judgement share the same values.
  const { perfect: pWin, good: gWin } = dragonTimingWindows(debuffed)
  const edgeTiming = department === 'external' && externalTimingEdges
  const timingQuality = (pos: number) => battleTimingQuality(pos, { perfect: pWin, good: gWin }, edgeTiming)
  const paintMode = department === 'publicity' && phase === 'fight' ? departmentPaintMode(departmentState) : 'none'

  // Preload the attack before the second answer, while the introduction plays.
  useEffect(() => {
    if (!isGreatDragon) return
    const image = new Image()
    image.src = gyoretsuDragonFlightImg
    image.decode().catch(() => {})
  }, [isGreatDragon])

  const dragonAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setDragonFx(true)
    setFeedback(null)
    getFestivalAudio()?.sfx('dragon-roar')
    later(() => getFestivalAudio()?.sfx('dragon-wall'), DRAGON_BREATH_MS.windup)
    later(() => {
      if (finished.current) return
      setDebuffed(true)
      getFestivalAudio()?.sfx('special')
    }, DRAGON_BREATH_MS.impact)
    later(() => {
      setDragonFx(false)
      setFeedback(null)
      // Return directly to the question; scenic milestones never queue cutscenes.
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_BREATH_MS.finish)
  }

  const dragonFireAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setFeedback(null); setDmg(null)
    setDragonFire(true)
    getFestivalAudio()?.sfx('dragon-roar')
    later(() => getFestivalAudio()?.sfx('dragon-fire'), DRAGON_FIRE_MS.charge)
    later(() => {
      if (finished.current) return
      setDragonScorched(true)
      const hit = applyDragonFire(partyRef.current)
      partyRef.current = hit.allies
      setAllies(hit.allies)
      setDmg({ id: ++dmgId.current, kind: 'party', v: 10, amounts: hit.damage })
      setTurn(current => nextKpalAlly(hit.allies, current % hit.allies.length, true))
      getFestivalAudio()?.sfx('dragon-step')
      if (hit.defeated) finished.current = true
    }, DRAGON_FIRE_MS.impact)
    later(() => {
      setDragonFire(false)
      setDmg(null)
      if (finished.current) { onFinish(false, 0); return }
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_FIRE_MS.finish)
  }

  const dragonWindAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setFeedback(null); setDmg(null)
    setDragonWind(true)
    getFestivalAudio()?.sfx('dragon-wall')
    later(() => {
      if (finished.current) return
      const hit = applyDragonWind(partyRef.current)
      partyRef.current = hit.allies
      setAllies(hit.allies)
      setDmg({ id: ++dmgId.current, kind: 'party', v: DRAGON_WIND_DAMAGE, amounts: hit.damage })
      setTurn(current => nextKpalAlly(hit.allies, current % hit.allies.length, true))
      getFestivalAudio()?.sfx('dragon-step')
      if (hit.defeated) finished.current = true
    }, DRAGON_WIND_MS.impact)
    later(() => {
      setDragonWind(false)
      setDmg(null)
      if (finished.current) { onFinish(false, 0); return }
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_WIND_MS.finish)
  }

  const dragonLightAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setFeedback(null); setDmg(null)
    setDragonLight(true)
    getFestivalAudio()?.sfx('special')
    later(() => {
      if (finished.current) return
      const hit = applyDragonLight(partyRef.current)
      partyRef.current = hit.allies
      setAllies(hit.allies)
      setDmg({ id: ++dmgId.current, kind: 'party', v: DRAGON_LIGHT_DAMAGE, amounts: hit.damage })
      setTurn(current => nextKpalAlly(hit.allies, current % hit.allies.length, true))
      getFestivalAudio()?.sfx('dragon-step')
      if (hit.defeated) finished.current = true
    }, DRAGON_LIGHT_MS.impact)
    later(() => {
      setDragonLight(false)
      setDmg(null)
      if (finished.current) { onFinish(false, 0); return }
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_LIGHT_MS.finish)
  }

  const dragonRubbleAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setFeedback(null); setDmg(null)
    setDragonRubble(true)
    setDragonBuildingsBroken(true)
    getFestivalAudio()?.sfx('dragon-wall')
    later(() => {
      if (finished.current) return
      setDragonRubbleSettled(true)
      const hit = applyDragonRubble(partyRef.current)
      partyRef.current = hit.allies
      setAllies(hit.allies)
      setDmg({ id: ++dmgId.current, kind: 'party', v: DRAGON_RUBBLE_DAMAGE, amounts: hit.damage })
      setTurn(current => nextKpalAlly(hit.allies, current % hit.allies.length, true))
      getFestivalAudio()?.sfx('dragon-step')
      if (hit.defeated) finished.current = true
    }, DRAGON_RUBBLE_MS.impact)
    later(() => {
      setDragonRubble(false)
      setDmg(null)
      if (finished.current) { onFinish(false, 0); return }
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_RUBBLE_MS.finish)
  }

  const dragonTailAttack = () => {
    if (finished.current || !isGreatDragon) return
    actionLocked.current = true
    setBusy(true)
    setConfirmEscape(false)
    setFeedback(null); setDmg(null)
    setDragonTail(true)
    getFestivalAudio()?.sfx('dragon-wall')
    later(() => {
      if (finished.current) return
      setDragonBarGone(true)
      getFestivalAudio()?.sfx('dragon-step')
    }, DRAGON_TAIL_MS.impact)
    later(() => {
      setDragonTail(false)
      if (finished.current) return
      finishAction()
      battleQuestionRef.current?.focus({ preventScroll: true })
    }, DRAGON_TAIL_MS.finish)
  }

  const completeDragonScene = (scene: DragonScene) => {
    if (scene === 'arrival') { setPhase('boothTalk'); return }
    if (scene === 'resolve') {
      setDragonDefeatExiting(true)
      setPhase('victoryTalk')
      later(() => {
        setDragonDefeatExiting(false)
        battleScreenRef.current?.querySelector<HTMLButtonElement>('.dragon-victory-dialogue button')?.focus({ preventScroll: true })
      }, 1000)
      return
    }
    if (scene === 'letter') { onFinish(true, hpRatioRef.current); return }
  }

  const damageEnemy = (damage: number, victoryDelay = 600, party = partyRef.current, source: 'answer' | 'special' = 'special') => {
    // Even a finishing answer must play its memory challenge before victory.
    if (isUtsuroSecond && source === 'answer') { secondAnswerDamage.current = damage; return 0 }
    // A committee tick can follow an ordinary hit in the same answer. Always
    // resolve against the latest HP, including before React commits a render.
    const currentEnemy = enemyRef.current
    const result = isGreatDragon ? (() => {
      const hit = hitDragonStory(dragonStoryRef.current, currentEnemy.hp, currentEnemy.maxHp, damage, source)
      dragonStoryRef.current = hit.state
      setDragonStory(hit.state)
      return { hp: hit.hp, intermission: null }
    })() : department === 'external' ? (() => {
      const hit = spotlightBattleHit(currentEnemy.hp, currentEnemy.maxHp, damage, spotlightUsed.current)
      if (hit.trigger) {
        spotlightUsed.current = true
        pendingSpotlight.current = true
      }
      return { hp: hit.hp, intermission: null }
    })() : isPastOni ? (() => {
      const hit = hitPastTakoEncounter(pastTakoRef.current, damage)
      pastTakoRef.current = hit.state
      setPastTako(hit.state)
      return { hp: hit.hp, intermission: null }
    })() : resolveBattleHit(room.id, currentEnemy.hp, currentEnemy.maxHp, damage, potatoChallengesStarted.current)
    if (result.intermission) {
      potatoChallengesStarted.current += 1
      pendingIntermission.current = result.intermission
    }
    enemyRef.current = { ...currentEnemy, hp: result.hp }
    setEnemy(enemyRef.current)
    if (result.hp <= 0 && !isPastOni && !finished.current) {
      finished.current = true
      hpRatioRef.current = party.reduce((sum, ally) => sum + ally.hp, 0) / party.reduce((sum, ally) => sum + ally.maxHp, 0)
      later(() => { if (!isGreatDragon) getFestivalAudio()?.sfx('special'); setPhase('victory') }, victoryDelay)
    }
    return currentEnemy.hp - result.hp
  }

  const beginCommitteeMemory = (resume: () => void) => {
    if (finished.current || !(isUtsuroSecond ? enemyRef.current.hp > 0 : committeeMemoryAvailable(enemyRef.current.hp, enemyRef.current.maxHp))) { resume(); return }
    const rescue = !memoryAwakened.current
    const member = rescue ? FIRST_MEMORY_RESCUER : memoryDeck.next()
    const preview = resolveCommitteeMemory(partyRef.current, enemyRef.current.hp, gauge, member)
    memoryTargets.current = rescue ? partyRef.current.map((_, index) => index) : preview.restored.flatMap((amount, index) => amount > 0 ? [index] : [])
    afterMemory.current = resume
    memoryAwakened.current = true
    setBusy(true); actionLocked.current = true
    setDmg(null); setFeedback(null); setMemoryResult(null)
    setMemoryEvent({ id: ++dmgId.current, member, rescue })
  }

  const finishSpecialEffectTurn = () => {
    if (!specialTurnPending.current) return
    specialTurnPending.current = false
    partyRef.current = completeEllieEffectTurn(partyRef.current)
    setAllies(partyRef.current)
  }

  const finishAction = () => {
    if (finished.current) return
    // Open the next scheduled scene only after a full answer/counter has settled.
    const story = isUtsuro && !isUtsuroSecond ? utsuroStoryAtTurn(utsuroTurnCount.current + 1, utsuroStorySeen.current) : null
    if (story) {
      utsuroStorySeen.current.add(story.id)
      setUtsuroStory(story)
      setFeedback(null); setDmg(null); setConfirmEscape(false)
      setBusy(true); actionLocked.current = true
      setPhase('utsuroTalk')
      return
    }
    // A free special can cross the threshold without consuming a quiz turn.
    // It can start the one-time crisis, without consuming another ordinary turn.
    if (isUtsuro && !memoryAwakened.current && committeeMemoryAvailable(enemyRef.current.hp, enemyRef.current.maxHp)) {
      beginCommitteeMemory(finishAction)
      return
    }
    setFeedback(null); setDmg(null)
    if (department === 'external' && pendingSpotlight.current) {
      pendingSpotlight.current = false
      spotlightResolved.current = false
      setConfirmEscape(false)
      setBusy(false)
      actionLocked.current = true
      setPhase('spotlight')
      return
    }
    if (isPastOni && pastTakoRef.current.phase === 'victory') {
      finished.current = true
      hpRatioRef.current = partyRef.current.reduce((sum, ally) => sum + ally.hp, 0) / partyRef.current.reduce((sum, ally) => sum + ally.maxHp, 0)
      setBusy(false)
      setPhase('victory')
      getFestivalAudio()?.sfx('special')
      return
    }
    if (isPastOni && ['summon', 'bind', 'recall', 'defeat', 'return'].includes(pastTakoRef.current.phase)) {
      setConfirmEscape(false)
      setBusy(false)
      actionLocked.current = true
      setPhase(pastTakoRef.current.phase === 'summon' ? 'takoSummon' : pastTakoRef.current.phase === 'bind' ? 'takoBind' : pastTakoRef.current.phase === 'recall' ? 'takoRecall' : pastTakoRef.current.phase === 'defeat' ? 'takoDefeat' : 'takoReturn')
      return
    }
    if (hasAssembly) {
      const round = nextOniAssembly(enemyRef.current.hp, oniMeetingsHeld.current)
      if (round !== null) {
        oniMeetingsHeld.current = round
        oniAssemblyClosed.current = false
        setOniAssembly(oniSchedule[round - 1])
        setCommitteeHit(0)
        setConfirmEscape(false)
        setBusy(false)
        actionLocked.current = true
        setPhase('assembly')
        return
      }
    }
    const event = pendingIntermission.current
    pendingIntermission.current = null
    if (event === 'frying' || event === 'seasoning') {
      potatoChallengeResolved.current = false
      setConfirmEscape(false)
      setPhase(event)
    } else if (event === 'dragon') dragonAttack()
    else if (event === 'dragon-fire') dragonFireAttack()
    else if (event === 'dragon-tail') dragonTailAttack()
    else if (event === 'dragon-wind') dragonWindAttack()
    else if (event === 'dragon-rubble') dragonRubbleAttack()
    else if (event === 'dragon-light') dragonLightAttack()
    else {
      // Specials can also reach the final milestone, without advancing a quiz turn.
      if (isGreatDragon && dragonStoryRef.current.finalReady) {
        setQ(current => current.text === DRAGON_FINAL_QUESTION.text ? current : nextQuiz())
      }
      if (!isKpal) finishSpecialEffectTurn()
      setBusy(false); actionLocked.current = false
    }
  }

  const completeSpotlight = () => {
    if (phase !== 'spotlight' || spotlightResolved.current || finished.current) return
    spotlightResolved.current = true
    finishSpecialEffectTurn()
    setPhase('fight')
    setBusy(false)
    actionLocked.current = false
  }

  const hitByThrownStar = (target: number) => {
    if (finished.current || enemyRef.current.hp <= 0 || confirmEscape || specialFx || (phase !== 'fight' && phase !== 'spotlight')) return { damage: 0, defeated: finished.current }
    const hit = applyThrownStar(partyRef.current, target)
    partyRef.current = hit.party
    setAllies(hit.party)
    if (hit.defeated) {
      finished.current = true
      actionLocked.current = true
      setBusy(true)
      const pending = pendingAdvance.current
      if (pending) { clearTimeout(pending.timer); timers.current.delete(pending.timer); pendingAdvance.current = null }
      later(() => onFinish(false, 0), 1000)
    } else {
      // A star may knock out the current ally between answers. Hand control to a living ally.
      setTurn(current => hit.party[current % hit.party.length].hp > 0 ? current : nextStarTarget(hit.party, current + 1))
    }
    return { damage: hit.damage, defeated: hit.defeated }
  }

  const closeOniAssembly = (motion: OniMotionId | null) => {
    if (phase !== 'assembly' || !oniAssembly || oniAssemblyClosed.current || finished.current) return
    oniAssemblyClosed.current = true
    if (motion) {
      const result = passOniMotion(oniEffects, partyRef.current, motion)
      setOniEffects(result.effects)
      partyRef.current = result.allies
      setAllies(result.allies)
    }
    const anotherMeeting = nextOniAssembly(enemyRef.current.hp, oniMeetingsHeld.current) !== null
    if (!anotherMeeting) setOniResolution({
      title: motion ? `${ONI_MOTIONS[motion].label}の議案が可決` : '閉会 · 勝負再開',
      detail: motion ? oniMotionEffect(motion, oniEffects) : '今回の議案は見送り。仲間とともに、次の一手へ。',
    })
    setOniAssembly(null)
    setPhase('fight')
    // Also handles an unusually strong hit that crossed both thresholds.
    finishAction()
  }

  const continueTakoBattle = () => {
    if (!['takoSummon', 'takoBind', 'takoRecall', 'takoDefeat', 'takoReturn'].includes(phase) || !isPastOni || finished.current) return
    const current = pastTakoRef.current
    if (!['summon', 'bind', 'recall', 'defeat', 'return'].includes(current.phase)) return
    const next = continuePastTakoEncounter(current)
    pastTakoRef.current = next
    setPastTako(next)
    if (next.phase === 'return') { setPhase('takoReturn'); return }
    const kind = SUMMON_ORDER[next.round - 1]
    const nextEnemy: Enemy = next.phase === 'oni'
      ? { ...storyBattle!.enemy, hp: next.oniHp, maxHp: storyBattle!.maxHp }
      : { ...SUMMON_APPEARANCES[kind], hp: kind === 'tako' ? next.takoHp : SUMMON_MAX_HP - (kind === 'dog' ? next.dogHits : next.birdHits) * SUMMON_HIT_DAMAGE }
    enemyRef.current = nextEnemy
    setEnemy(nextEnemy)
    setDmg(null); setFeedback(null)
    finishSpecialEffectTurn()
    setPhase('fight')
    setBusy(false)
    actionLocked.current = false
    getFestivalAudio()?.sfx('gacha-open')
  }

  const finishPotatoChallenge = (damage: number) => {
    if ((phase !== 'frying' && phase !== 'seasoning') || potatoChallengeResolved.current || finished.current) return
    potatoChallengeResolved.current = true
    setPhase('fight')
    dmgId.current++
    const applied = damageEnemy(damage)
    setFeedback({ id: dmgId.current, text: phase === 'seasoning' ? 'シャカシャカ！おいしさ満点！' : 'やさしさのポテトパワー！', color: '#fcd17b', caption: `${applied}パワーを届けた！ ${phase === 'frying' ? 'クイズのあとに、好きな味に仕上げよう！' : '勝負はラストスパート！'}` })
    setDmg({ id: dmgId.current, v: applied, kind: 'enemy', quality: 'special' })
    getFestivalAudio()?.sfx('fry-serve')
    later(finishAction, 1100)
  }

  const spinGacha = () => {
    if (!isKpal || kpalMode !== 'ready' || actionLocked.current || busy || intro || finished.current || confirmEscape) return
    actionLocked.current = true
    gachaResolved.current = false
    gachaCompleting.current = false
    setBusy(true)
    const reward = import.meta.env.DEV && previewReward ? previewReward : drawGacha()
    const trip = reward.id === 'bus' ? planBusTrip(allies) : null
    const target = trip ? trip.target : reward.id === 'crane' ? craneTarget(allies) : nextKpalAlly(allies, turn % allies.length, true)
    const riddle = reward.id === 'riddle' ? drawRiddle(lastRiddle.current) : null
    if (riddle) lastRiddle.current = riddle.id
    setKpalMode('spinning')
    setGachaCount(count => count + 1)
    setGachaReward(null)
    setGachaEventResult(null)
    setGachaPhase('spinning')
    setGachaMessage('ガラガラ… 次に飛び出すのは、どんな体験？')
    setFeedback(null); setDmg(null)
    getFestivalAudio()?.sfx('gacha-turn')
    later(() => {
      setGachaReward(reward)
      setGachaPhase('dropping')
      setGachaMessage('コロン！ カプセルが出てきた！')
      getFestivalAudio()?.sfx('gacha-drop')
    }, 950)
    later(() => {
      setGachaPhase('reveal')
      setGachaMessage(reward.description)
      getFestivalAudio()?.sfx('gacha-open')
    }, 1550)
    later(() => {
      setKpalMode('event')
      setGachaEvent({ reward, target, riddle, busMode: trip?.mode })
    }, 2150)
  }

  const resolveGachaEvent = (riddleCorrect?: boolean) => {
    if (!gachaEvent || gachaResolved.current || finished.current) return
    gachaResolved.current = true
    const { reward, target } = gachaEvent
    const resolved = applyGachaReward(reward, { allies, enemy: enemyRef.current, active: turn % allies.length, gauge, stunned: ellieStunned }, { target, riddleCorrect })
    setAllies(resolved.allies)
    partyRef.current = resolved.allies
    setGauge(resolved.gauge)
    setEllieStunned(resolved.stunned)
    dmgId.current++
    let damage = 0
    const healed = resolved.restored.reduce((sum, amount) => sum + amount, 0)
    let text: string = reward.description
    if (resolved.damage) {
      damage = damageEnemy(resolved.damage, 2900, resolved.allies)
      setDmg({ id: dmgId.current, v: damage, kind: 'enemy', quality: 'special' })
      text = `${reward.id === 'riddle' ? '謎解き成功！ ' : ''}エリーちゃんに${damage}ダメージ！`
    } else if (reward.id === 'zazen') {
      if (resolved.enemyRestored) {
        enemyRef.current = { ...enemyRef.current, hp: resolved.enemyHp }
        setEnemy(enemyRef.current)
      }
      const enemyText = resolved.enemyRestored ? `エリーちゃんのHPが${resolved.enemyRestored}回復！` : 'エリーちゃんのHPは満タン！'
      text = `鐘の音に心をしずめて、${enemyText}`
    } else if (reward.id === 'orange') {
      setDmg({ id: dmgId.current, v: healed, kind: 'heal', restored: resolved.restored })
      text = healed ? `ビタミン補給！ ${allies[resolved.target].name}のHPが${healed}回復！` : 'HPは満タン！ ビタミンも元気もチャージ！'
    } else if (reward.id === 'grape') {
      text = resolved.gauge > gauge ? `ぶどうのエール！ 必殺ゲージが${resolved.gauge - gauge}%アップ！` : '必殺ゲージは満タン！ 次のターンで必殺技を使おう！'
    } else if (reward.id === 'key') {
      setDmg({ id: dmgId.current, v: healed, kind: 'heal', restored: resolved.restored })
      text = healed ? `ひと休みで、味方のHPが合計${healed}回復！` : '味方のHPは満タン！ ひと休みして元気いっぱい。'
    } else if (reward.id === 'bus') {
      text = resolved.returned.length ? `${resolved.returned.map(index => allies[index].name).join('と')}が伊香保から帰ってきた！ 離脱前のHPで戦線復帰！`
        : resolved.busMode === 'depart' ? `${allies[target].name}は伊香保満喫中・・ しばらく戦闘から離脱！`
        : '最後の1人はお留守番。バスは通り過ぎた！'

    } else if (resolved.taken.some(value => value > 0)) {
      text = `${reward.id === 'riddle' ? '謎解き失敗… ' : ''}${resolved.taken.flatMap((value, index) => value > 0 ? [`${allies[index].name}に${value}ダメージ`] : []).join('、')}！`
    }
    setGachaEventResult({ text, damage, taken: resolved.taken, restored: resolved.restored, enemyRestored: resolved.enemyRestored, returned: resolved.returned, defeated: resolved.defeated })
    if (resolved.defeated) {
      finished.current = true
      later(() => onFinish(false, 0), 2900)
    }
  }

  const finishGachaEvent = () => {
    if (!gachaEventResult || gachaCompleting.current) return
    gachaCompleting.current = true
    setGachaEvent(null)
    setKpalMode('leaving')
    setFeedback(null); setDmg(null)
    later(() => {
      if (finished.current) return
      finishSpecialEffectTurn()
      setTurn(nextKpalAlly(partyRef.current, turn % allies.length))
      setQ(nextQuiz())
      setGachaPhase('idle')
      setKpalMode('quiz')
      finishAction()
    }, 650)
  }

  const answer = (choice: string) => {
    if (actionLocked.current || busy || intro || finished.current || firstSpecialReady || confirmEscape || isKpal && kpalMode !== 'quiz') return
    // Concurrent projectiles may have updated HP since this answer button rendered.
    const answerParty = department === 'external' ? partyRef.current : allies
    const acting = department === 'external' ? nextStarTarget(answerParty, turn) : turn % answerParty.length
    if (acting < 0) return
    actionLocked.current = true
    setOniResolution(null)
    setBusy(true)
    setSelectedAnswer(choice)
    const correct = choice === q.answer
    const internalCounterDue = isInternal && ++internalAnswerCount.current % 3 === 0
    // 描画が遅れたフレームでも、タップ時点の音楽時計から公平に判定する。
    const position = battleRhythmPosition(getRhythmBeat())
    const timing = timingQuality(position)
    const paintResult = department === 'publicity' ? resolveDepartmentAnswer(departmentRef.current, correct, timing.quality) : null
    const ally = answerParty[acting]
    let nextParty = answerParty
    const oniAnswer = hasAssembly ? resolveOniAnswer(oniEffects, correct) : null
    if (oniAnswer) setOniEffects(oniAnswer.effects)
    const counter = kpalQuizCounter(correct, isKpal && ellieStunned, 8 + (h % 5))
    if (isKpal) setEllieStunned(counter.stunned)

    if (paintResult?.reflected) {
      // The first coat reverses GOOD hits, even when the quiz is correct.
      // Apply this once now; no enemy damage, charge, or later counter is added.
      const taken = battleDamageTaken(ally, paintResult.reflectedDamage)
      const id = ++dmgId.current
      setCombo(0)
      setFeedback(null)
      setPaintImpact({ id, target: acting, position })
      later(() => setPaintImpact(current => current?.id === id ? null : current), 950)
      setDmg({ id, v: taken, kind: 'ally' })
      nextParty = allies.map((a, i) => i === acting ? { ...a, hp: a.hp - taken } : a)
      setAllies(nextParty)
      getFestivalAudio()?.sfx('fry-soft')
      if (nextParty.every(a => a.hp <= 0)) {
        finished.current = true
        later(() => onFinish(false, 0), 1100)
      }
    } else if (correct) {
      const newCombo = combo + 1
      const damage = Math.round(battleAttackPower(ally) * timing.mult * (1 + newCombo * 0.08) * (oniAnswer?.multiplier ?? 1))
      const charge = needsSpecialTutorial ? 50 : timing.mult >= 2 ? 30 : timing.mult > 1 ? 20 : 15
      setGauge(g => Math.min(100, g + charge))
      setCombo(newCombo)
      dmgId.current++
      const hitStyle = HIT_STYLES[timing.quality]
      setFeedback({ id: dmgId.current, text: hitStyle.label, color: hitStyle.color, caption: hitStyle.caption })
      const applied = damageEnemy(damage, 600, nextParty, 'answer')
      setDmg(applied > 0 ? { id: dmgId.current, v: applied, kind: 'enemy', quality: timing.quality } : null)
    } else {
      setGauge(g => Math.min(100, g + 10))
      setCombo(0)
      dmgId.current++
      if (isUtsuro) {
        // Utsuro acts once after every answer. Never add the generic wrong-answer
        // counter on top of that turn's cinematic damage.
        setFeedback({ id: dmgId.current, text: '忘却の気配が迫る…', color: '#d8b4ee', caption: '正解を確認して、ウツロの攻撃に備えよう。' })
        setDmg(null)
      } else if (isAmericanBoy) {
        setFeedback({ id: dmgId.current, text: '不正解… パンチに備えよう！', color: '#f9cf88', caption: '正解を確認したら、アメリカンボーイの反撃！' })
        setDmg(null)
      } else if (takoOnStage) {
        // ゲソ攻撃は解説の後に一度だけ解決する。通常の誤答反撃を重ねない。
        setFeedback({ id: dmgId.current, text: '不正解… ゲソ攻撃に注意！', color: '#f7b4a2', caption: '正解を確認して、次の一手へ！' })
        setDmg(null)
      } else if (isInternal) {
        // Only every third ordinary answer leads into the circular counterattack.
        setFeedback({ id: dmgId.current, text: internalCounterDue ? 'タイミングバーが変わる…！' : '不正解…', color: '#f3cd85', caption: internalCounterDue ? '次は輪が重なる瞬間に、正しい答えを選ぼう！' : '正解を確認して、次の問題へ！' })
        setDmg(null)
      } else if (department === 'publicity') {
        // Department counters resolve after the explanation, exactly once.
        setFeedback(null)
        setDmg(null)
      } else if (counter.blocked) {
        setFeedback({ id: dmgId.current, text: 'フラッシュで反撃できない！', color: '#a5f3fc', caption: 'まちがえてもダメージなし！' })
        setDmg(null)
      } else {
        setFeedback({ id: dmgId.current, text: takoOnStage ? 'タコの八本足アタック！' : warmupOnStage ? summonKind === 'dog' ? 'わんっと、飛びかかる！' : 'ぱたぱた、羽ばたきアタック！' : isUtsuro ? '忘却の波が押し寄せる！' : isSuketto ? 'おしい！ いっしょに覚えよう！' : isOni ? 'では、失礼いたします。' : 'まちがい！ 敵の反撃！', color: summonOnStage ? '#e1c4b8' : isSuketto ? '#f3c78c' : isOni ? '#eeeeee' : '#f87171', caption: takoOnStage ? 'ぐっとためて、ぽん！ タコが反撃した！' : warmupOnStage ? `${enemy.name}の反撃！ 次は落ち着いて答えよう。` : isSuketto ? 'すけっとが、そっと正解を教えてくれた。' : isOni ? '不正解 ― 学友会の鬼の反撃！' : undefined })
        const taken = battleDamageTaken(ally, counter.damage)
        setDmg({ id: dmgId.current, v: taken, kind: 'ally' })
        nextParty = answerParty.map((a, i) => i === acting ? { ...a, hp: a.hp - taken } : a)
        setAllies(nextParty)
        if (nextParty.every(a => a.hp <= 0) && !finished.current) { finished.current = true; later(() => onFinish(false, 0), 700) }
      }
    }

    if (oniAnswer && oniAnswer.committeeDamage > 0 && !finished.current) {
      const applied = damageEnemy(oniAnswer.committeeDamage, 900, nextParty)
      setCommitteeHit(applied)
    }

    // Keep the normal booth question and its explanation. A capsule follows each
    // completed answer while the battle is still running; it never replaces the quiz.
    const revealMs = q.note ? Math.min(4000, 1400 + q.note.length * 55) : 900
    const completeAnswer = () => {
      if (finished.current) return
      specialTurnPending.current = true
      setFeedback(null); setDmg(null)
      setSelectedAnswer(null)
      setCommitteeHit(0)
      if (isKpal) {
        setTurn(nextKpalAlly(nextParty, acting, true))
        setGachaReward(null)
        setGachaPhase('idle')
        setGachaMessage('回答おつかれさま！ ハンドルをタップして、今回のカプセルを開こう。')
        setKpalMode('entering')
        later(() => { if (!finished.current) { setKpalMode('ready'); finishAction() } }, 750)
      } else {
        setQ(nextQuiz())
        setTurn(nextKpalAlly(partyRef.current, acting))
        finishAction()
      }
    }
    partyRef.current = nextParty
    const advance = () => {
      // 解説スキップの連打や自動進行でも、同じ攻撃を二重に予約しない。
      if (!pendingAdvance.current) return
      pendingAdvance.current = null
      if (finished.current) return
      if (isAmericanBoy && enemyRef.current.hp > 0) {
        // One counter per completed quiz turn, whether the answer was right or
        // wrong. A finishing blow has already set finished, so it cannot retaliate.
        setSelectedAnswer(null)
        setFeedback(null); setDmg(null)
        const target = nextKpalAlly(partyRef.current, acting, true)
        afterAmericanCounter.current = completeAnswer
        setAmericanCounter({ id: ++dmgId.current, target,
          side: americanCounterTurn.current++ % 2 === 0 ? 'left' : 'right',
          damage: battleDamageTaken(partyRef.current[target], 8 + (h % 5)) })
        return
      }
      if (isUtsuro && enemyRef.current.hp > 0) {
        setSelectedAnswer(null)
        setFeedback(null); setDmg(null)
        const target = nextKpalAlly(partyRef.current, acting, true)
        afterUtsuroAttack.current = completeAnswer
        if (isUtsuroSecond) {
          const id = ++dmgId.current
          activeMemoryGame.current = id
          ++utsuroTurnCount.current
          setUtsuroMemoryGame({ id, kind: chooseMemoryGame(), target })
          return
        }
        setUtsuroAttack({ id: ++dmgId.current, move: utsuroAttackDeck.next(), target, guarded: correct, turn: ++utsuroTurnCount.current })
        return
      }
      if (isGreatDragon) {
        const dragonTurn = completeDragonTurn(dragonBattle.current, enemyRef.current.hp, partyRef.current.some(ally => ally.hp > 0))
        dragonBattle.current = dragonTurn.state
        if (dragonTurn.breathe) pendingIntermission.current = 'dragon'
        else if (dragonTurn.burn) pendingIntermission.current = 'dragon-fire'
        else if (dragonTurn.smash) pendingIntermission.current = 'dragon-tail'
        else if (dragonTurn.gust) pendingIntermission.current = 'dragon-wind'
        else if (dragonTurn.rubble) pendingIntermission.current = 'dragon-rubble'
        else if (dragonTurn.volley) pendingIntermission.current = 'dragon-light'
      }
      if (isInternal) {
        if (!internalCounterDue) { completeAnswer(); return }
        setSelectedAnswer(null)
        setFeedback(null); setDmg(null)
        afterInternalAttack.current = completeAnswer
        setInternalAttack({ order: internalOrderCount.current++, target: acting, questions: [nextQuiz(), nextQuiz(), nextQuiz()] })
        setPhase('internalOrder')
        return
      }
      if (department === 'publicity') {
        const result = paintResult!
        departmentRef.current = result.state
        if (!result.attack) {
          setDepartmentState(result.state)
          completeAnswer()
          return
        }
        const id = ++dmgId.current
        const party = partyRef.current
        const taken = battleDamageTaken(party[acting], result.damage)
        setSelectedAnswer(null)
        setFeedback(null)
        setDmg(null)
        setDepartmentAttack({ id, damage: taken, guarded: result.guarded })
        // Let the brush / papers / sound wave travel before the hit lands.
        later(() => {
          if (finished.current) return
          const hitParty = party.map((a, i) => i === acting ? { ...a, hp: a.hp - taken } : a)
          partyRef.current = hitParty
          setAllies(hitParty)
          setDepartmentState(result.state)
          if (taken > 0) setDmg({ id, v: taken, kind: 'ally' })
          getFestivalAudio()?.sfx(taken > 0 ? 'fry-soft' : 'fry-good')
          if (hitParty.every(a => a.hp <= 0)) {
            finished.current = true
            later(() => onFinish(false, 0), 900)
          }
        }, 550)
        later(() => {
          setDepartmentAttack(null)
          completeAnswer()
        }, 1550)
        return
      }
      const attack = isPastOni ? pastTakoAttack(pastTakoRef.current, correct, timing.quality) : null
      if (!attack) { completeAnswer(); return }
      const id = ++dmgId.current
      setSelectedAnswer(null)
      const party = partyRef.current
      const target = nextKpalAlly(party, acting, true)
      const taken = battleDamageTaken(party[target], attack.damage)
      const hitParty = party.map((a, i) => i === target ? { ...a, hp: a.hp - taken } : a)
      partyRef.current = hitParty
      setAllies(hitParty)
      setFeedback({ id, text: 'ゲソ攻撃！', color: '#f87171', caption: attack.guarded ? '拍に合わせた構えで、ダメージ軽減！' : `${party[target].name}に${taken}ダメージ！` })
      // 通常の被弾表示と、タコ本体の攻撃モーションを使う。
      setDmg({ id, v: taken, kind: 'ally' })
      if (hitParty.every(a => a.hp <= 0)) {
        finished.current = true
        later(() => onFinish(false, 0), 750)
      }
      later(completeAnswer, 900)
    }
    pendingAdvance.current = { timer: later(advance, revealMs), run: advance }
  }

  const landAmericanCounter = (attack: AmericanBoyCounter) => {
    if (finished.current || americanCounter?.id !== attack.id || americanCounterImpact.current === attack.id) return
    americanCounterImpact.current = attack.id
    const hit = applyAmericanBoyPunch(partyRef.current, attack.target, attack.damage)
    partyRef.current = hit.party
    setAllies(hit.party)
    setDmg({ id: attack.id, v: hit.taken, kind: 'ally' })
    getFestivalAudio()?.sfx('american-punch')
    if (hit.defeated) finished.current = true
  }

  const completeAmericanCounter = () => {
    const resume = afterAmericanCounter.current
    if (!resume) return
    afterAmericanCounter.current = null
    setAmericanCounter(null)
    if (finished.current) { onFinish(false, 0); return }
    resume()
    battleQuestionRef.current?.focus({ preventScroll: true })
  }

  const completeUtsuroStory = () => {
    if (!utsuroStory || finished.current) return
    setUtsuroStory(null)
    if (utsuroStory.support) {
      const event = { id: ++dmgId.current, kind: utsuroStory.support }
      activeUtsuroSupport.current = event
      setUtsuroSupportDamage(null); setUtsuroSupport(event)
      setPhase('utsuroSupport')
    } else {
      setPhase('fight')
      finishAction()
    }
  }

  const landUtsuroSupport = (event: UtsuroSupportEvent) => {
    if (finished.current || activeUtsuroSupport.current?.id !== event.id || utsuroSupportImpact.current === event.id) return
    utsuroSupportImpact.current = event.id
    const result = resolveUtsuroSupport(enemyRef.current.hp, event.kind)
    enemyRef.current = { ...enemyRef.current, hp: result.hp }
    setEnemy(enemyRef.current); setUtsuroSupportDamage(result.damage)
    setDmg({ id: event.id, v: result.damage, kind: 'enemy', quality: 'special' })
    if (result.hp <= 0) {
      finished.current = true
      hpRatioRef.current = partyRef.current.reduce((sum, ally) => sum + ally.hp, 0) / partyRef.current.reduce((sum, ally) => sum + ally.maxHp, 0)
    }
  }

  const completeUtsuroSupport = () => {
    if (!activeUtsuroSupport.current) return
    activeUtsuroSupport.current = null
    setUtsuroSupport(null); setUtsuroSupportDamage(null); setDmg(null)
    // A lethal assist finishes its visible-time animation before victory begins.
    if (enemyRef.current.hp <= 0) { setPhase('victory'); return }
    setPhase('fight')
    finishAction()
  }

  const landUtsuroAttack = (attack: UtsuroAttackEvent) => {
    if (finished.current || enemyRef.current.hp <= 0 || utsuroImpactId.current === attack.id) return
    utsuroImpactId.current = attack.id
    const result = resolveUtsuroAttack(partyRef.current, attack)
    partyRef.current = result.party
    setAllies(result.party)
    setDmg({ id: attack.id, kind: 'party', v: result.amounts.reduce((sum, damage) => sum + damage, 0), amounts: result.amounts })
    if (result.defeated) finished.current = true
  }

  const completeUtsuroAttack = () => {
    const advance = afterUtsuroAttack.current
    if (!advance) return
    afterUtsuroAttack.current = null
    setUtsuroAttack(null)
    if (partyRef.current.every(ally => ally.hp <= 0)) { onFinish(false, 0); return }
    if (isUtsuroSecond ? enemyRef.current.hp > 0 : committeeMemoryAvailable(enemyRef.current.hp, enemyRef.current.maxHp)) {
      beginCommitteeMemory(advance)
      return
    }
    advance()
  }

  const completeMemoryGame = (success: boolean) => {
    const event = utsuroMemoryGame
    if (!event || activeMemoryGame.current !== event.id || finished.current) return
    activeMemoryGame.current = null
    setUtsuroMemoryGame(null)
    const penalty = battleDamageTaken(partyRef.current[event.target], MEMORY_PENALTY)
    const hitParty = partyRef.current.map((ally, index) => !success && index === event.target ? { ...ally, hp: ally.hp - penalty } : ally)
    partyRef.current = hitParty; setAllies(hitParty)
    const damage = secondAnswerDamage.current + (success ? MEMORY_DAMAGE : 0)
    secondAnswerDamage.current = 0
    if (hitParty.every(ally => ally.hp <= 0)) {
      finished.current = true
      later(() => onFinish(false, 0), 800)
      return
    }
    const applied = damageEnemy(damage, 900, hitParty)
    setDmg(success ? { id: event.id, v: applied, kind: 'enemy', quality: 'special' } : { id: event.id, v: penalty, kind: 'ally' })
    if (!finished.current) later(completeUtsuroAttack, 900)
  }

  const landMemoryCrisis = (event: CommitteeMemoryEvent) => {
    if (!event.rescue || finished.current || memoryCrisisId.current === event.id || enemyRef.current.hp <= 0) return
    memoryCrisisId.current = event.id
    const result = resolveMemoryCrisis(partyRef.current, enemyRef.current.hp)
    partyRef.current = result.party
    setAllies(result.party)
    setDmg({ id: event.id, kind: 'party', v: result.amounts.reduce((sum, amount) => sum + amount, 0), amounts: result.amounts })
  }

  const landCommitteeMemory = (event: CommitteeMemoryEvent) => {
    if (finished.current || memoryImpactId.current === event.id || enemyRef.current.hp <= 0) return
    memoryImpactId.current = event.id
    const result = event.rescue ? resolveMemoryRescue(partyRef.current, enemyRef.current.hp, gauge)
      : resolveCommitteeMemory(partyRef.current, enemyRef.current.hp, gauge, event.member)
    partyRef.current = result.party
    setAllies(result.party)
    setGauge(result.gauge)
    enemyRef.current = { ...enemyRef.current, hp: result.enemyHp }
    setEnemy(enemyRef.current)
    setMemoryResult(result)
    setMemoryUnlocked(true)
    setDmg(null)
    if (result.enemyDamage) setDmg({ id: event.id, v: result.enemyDamage, kind: 'enemy', quality: 'special' })
    if (result.enemyHp <= 0) {
      finished.current = true
      hpRatioRef.current = result.party.reduce((sum, ally) => sum + ally.hp, 0) / result.party.reduce((sum, ally) => sum + ally.maxHp, 0)
    }
  }

  const completeCommitteeMemory = () => {
    const resume = afterMemory.current
    if (!resume) return
    afterMemory.current = null
    setMemoryEvent(null); setMemoryResult(null); setDmg(null)
    // Let the visible-time cinematic finish before starting the victory scene.
    if (enemyRef.current.hp <= 0) { setPhase('victory'); return }
    resume()
  }

  // 必殺技 — ゲージ満タン時にカードをタップで発動 (ターンは消費しない)
  const useSpecial = (idx: number) => {
    if (actionLocked.current || busy || intro || finished.current || gauge < 100 || confirmEscape || isKpal && kpalMode !== 'quiz') return
    const ally = allies[idx]
    if (ally.hp <= 0 || ally.abducted) return
    if (isGreatDragon && dragonStoryRef.current.finalReady && ally.special.kind === 'attack') return
    actionLocked.current = true
    if (needsSpecialTutorial) specialTutorialSeen = true
    setBusy(true)
    setGauge(0)
    const sp = ally.special
    const outcome = sp.kind === 'random' ? drawEllieSpecial() : undefined
    setFeedback(null)
    setDmg(null)
    setSpecialFx({ ally, stage: 'charge' })
    later(() => {
      getFestivalAudio()?.sfx('special')
      dmgId.current++
      let result: string
      let specialRestored: number[] | undefined
      if (sp.kind === 'random') {
        const resolved = resolveEllieSpecial(partyRef.current, outcome)
        partyRef.current = resolved.allies
        setAllies(resolved.allies)
        result = resolved.message
        if (resolved.damage > 0) {
          const applied = damageEnemy(resolved.damage, 1500)
          result = `${enemy.name}に ${applied} ダメージ！`
          setDmg({ id: dmgId.current, v: applied, kind: 'enemy', quality: 'special' })
        } else if (resolved.restored.some(amount => amount > 0)) {
          setDmg({ id: dmgId.current, v: 50, kind: 'heal', restored: resolved.restored })
        }
      } else {
        const resolved = resolveCompanionSpecial(partyRef.current, idx, sp)
        partyRef.current = resolved.party
        setAllies(resolved.party)
        const messages: string[] = []
        if (sp.kind === 'attack') {
          const applied = damageEnemy(resolved.damage, 1500, resolved.party)
          messages.push(`${enemy.name}に ${applied} ダメージ！`)
          setDmg({ id: dmgId.current, v: applied, kind: 'enemy', quality: 'special' })
        }
        const healed = resolved.restored.reduce((sum, amount) => sum + amount, 0)
        if (healed > 0) {
          const targets = resolved.restored.flatMap((amount, index) => amount > 0 ? [resolved.party[index].name] : [])
          messages.push(targets.length === 1 ? `${targets[0]}のHPが ${healed} 回復！` : `味方のHPが合計 ${healed} 回復！`)
          specialRestored = resolved.restored
        } else if (sp.kind === 'heal' || sp.healing) {
          messages.push('回復対象のHPは満タン！')
        }
        if (resolved.gaugeGain > 0) {
          setGauge(value => Math.min(100, value + resolved.gaugeGain))
          messages.push(`必殺ゲージ＋${resolved.gaugeGain}%！`)
        }
        result = messages.join('\n')
      }
      setSpecialFx({ ally, stage: 'impact', result, outcome, restored: specialRestored })
    }, 1200)
    later(() => {
      setSpecialFx(null)
      finishAction()
    }, 2600)
  }

  const activeAlly = turn % allies.length
  const activeDragonScene: DragonScene | null = !isGreatDragon ? null

    : phase === 'victory' || dragonDefeatExiting ? 'resolve' : null
  const impact = dmg?.kind === 'enemy' && !utsuroSupport ? HIT_STYLES[dmg.quality] : null
  const impactStyle = impact ? {
    '--impact-color': isGreatDragon ? '#e6d397' : impact.color,
    '--impact-accent': isGreatDragon ? '#fff4cb' : impact.accent,
    '--impact-scale': impact.scale,
  } as CSSProperties : undefined

  // Past-chapter feedback sits over the whole screen so short stages cannot clip it.
  const judgement = (
    <div className="battle-judgement-slot relative z-20 h-14 sm:h-16 w-full max-w-md shrink-0 pointer-events-none" role="status" aria-live="polite" aria-atomic="true">
      {feedback && (
        <div key={feedback.id} className={`battle-judgement ${feedback.caption ? '' : 'battle-judgement--message'}`}
          data-quality={dmg?.kind === 'enemy' ? dmg.quality : undefined}
          style={{ '--judgement-color': feedback.color } as CSSProperties}>
          <div className="battle-judgement-trails" aria-hidden="true" />
          <div className="battle-judgement-band" aria-hidden="true">
            <span className="battle-judgement-glint" />
          </div>
          <div className="battle-judgement-copy">
            <span className="battle-judgement-title">{feedback.text}</span>
            {feedback.caption && <span className="battle-judgement-caption">{feedback.caption}</span>}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className={`absolute inset-0 z-40 overflow-hidden ${isOni ? 'oni-battle-frame' : ''}`}>
    <div ref={battleScreenRef} className={`battle-screen absolute inset-0 z-40 flex flex-col select-none bg-[radial-gradient(ellipse_at_50%_28%,#37325f,#100e1c_78%)] ${isUtsuro ? 'battle-screen--utsuro' : ''} ${department ? 'battle-screen--department' : ''} ${isGreatDragon ? 'battle-screen--dragon' : ''} ${isSuketto ? 'battle-screen--suketto' : ''} ${isKpal ? 'battle-screen--kpal' : ''} ${isOni ? 'battle-screen--oni' : ''} ${phase === 'frying' ? 'battle-screen--frying' : phase === 'seasoning' ? 'battle-screen--seasoning' : ''}`} style={impactStyle} data-american-counter={!!americanCounter} data-utsuro-form={isUtsuro ? isUtsuroSecond ? 2 : 1 : undefined} data-utsuro-defeat={isUtsuro && phase === 'victory'} data-utsuro-opening={utsuroOpening} data-utsuro-story={utsuroStory?.id} data-utsuro-support={utsuroSupport?.kind} data-utsuro-memory={!!memoryEvent} data-utsuro-attacking={!!utsuroAttack} data-utsuro-pressure={isUtsuro ? utsuroPressure(enemy.hp, enemy.maxHp) : undefined} data-returning-to-map={phase === 'mapReturn'} data-internal-order={phase === 'internalOrder'} data-spotlight={phase === 'spotlight'} data-dragon-story={isGreatDragon ? dragonStory.completed >= 3 ? 'trusted' : 'guarded' : undefined} data-dragon-rubble={dragonRubble} data-dragon-buildings-broken={dragonBuildingsBroken} data-dragon-wind={dragonWind} data-dragon-tail={dragonTail} data-dragon-bar-gone={dragonBarGone} data-dragon-fire={dragonFire} data-dragon-scorched={dragonScorched} data-dragon-casting={isGreatDragon && dragonFx} data-dragon-bound={isGreatDragon && debuffed} data-department={department ?? undefined} data-kpal-mode={isKpal ? kpalMode : undefined} data-oni-phase={isOni ? phase : undefined} data-oni-paused={isOni ? phase !== 'fight' || confirmEscape || oniEffects.ventilation > 0 : undefined} data-oni-ventilated={isOni ? oniEffects.ventilation > 0 : undefined} data-past-tako={isPastOni} data-past-summoned={isPastOni && pastTako.round > 0} data-oni-summon={isPastOni && (summonOnStage || phase === 'takoSummon') ? summonKind ?? undefined : undefined} data-tako-enlarged={takoOnStage && pastTako.bindUsed} data-tako-obscured={isPastOni && pastTako.bindUsed && pastTako.phase === 'tako' && enemy.hp > 0} data-oni-tako={isPastOni && (takoOnStage || phase === 'takoSummon' && summonKind === 'tako')}>
      {isUtsuroSecond && <UtsuroCorruptedBackground paused={confirmEscape || !!utsuroMemoryGame || phase === 'victory'} hpRatio={enemy.hp / enemy.maxHp} />}
      {isOni && <OniBattleAtmosphere layer="smoke" />}
      <div className="contents" inert={!!utsuroMemoryGame || activeDragonScene !== null || phase === 'assembly' || phase === 'utsuroSupport' || isUtsuro && phase === 'victory'}>
      {/* Top bar: current booth + mute + escape */}
      {!magicConversation && <div className="battle-toolbar relative z-10 flex items-center justify-between gap-2 px-3 pt-3 sm:px-5" inert={utsuroOpening}>
        <span className="text-xs sm:text-sm font-bold px-3 py-1.5 rounded-full border truncate"
          style={{ color: '#e9d5ff', borderColor: FUJI + '88', background: FUJI + '2e' }}>
          {room.code ? `${room.code} ` : ''}{room.name}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button data-fry-secondary disabled={specialTutorialOpen} {...audioPressProps} onClick={toggleMute}
            aria-label={muted ? 'BGMをオンにする' : 'BGMをオフにする'}
            className="text-xs sm:text-sm font-bold px-3 py-1.5 rounded-full border transition-all hover:bg-white/10 active:scale-95"
            style={{ borderColor: '#4a4560', color: '#b9b3cc', background: 'rgba(20,18,36,0.7)' }}>
            {muted ? '🔇' : '🔊'}
          </button>
          {/* 初戦のチュートリアル中と、勝負がついた後は逃走不可 */}
          {canEscape && enemy.hp > 0 && phase !== 'victory' && phase !== 'victoryTalk' && phase !== 'stamp' && (
            <button disabled={specialTutorialOpen || phase !== 'internalOrder' && phase !== 'spotlight' && (busy || intro && phase !== 'magicShow')} onClick={() => setConfirmEscape(true)}
              className="text-xs sm:text-sm font-bold px-3 py-1.5 rounded-full border transition-all hover:bg-white/10 active:scale-95"
              style={{ borderColor: '#4a4560', color: '#b9b3cc', background: 'rgba(20,18,36,0.7)' }}>
              🏃 にげる
            </button>
          )}
        </div>
      </div>

      }
      {hasAssembly && (oniEffects.ventilation > 0 || oniEffects.cheer > 0 || oniEffects.committees > 0 || committeeHit > 0) && <div className="oni-battle-status">
        {oniEffects.ventilation > 0 && <strong>換気中 · あと{oniEffects.ventilation}問</strong>}
        {oniEffects.cheer > 0 && <strong>応援 ×1.5 · あと{oniEffects.cheer}問</strong>}
        {oniEffects.committees > 0 && <strong>委員会{oniEffects.committees}つ · 毎回答 −{oniEffects.committees * COMMITTEE_DAMAGE}</strong>}
        {committeeHit > 0 && <span className="oni-committee-report" role="status">委員会の活動！ 鬼に{committeeHit}ダメージ</span>}
      </div>}
      {isPastOni && pastTako.round > 0 && (summonKind !== 'tako' || pastTako.phase === 'oni') && <div className="tako-battle-status">
        <span>{pastTako.phase === 'oni' ? '学友会の鬼 · ふたたび勝負' : SUMMON_APPEARANCES[summonKind!].name}</span>
      </div>}

      {showingMagic && <MagicShow startAtFinale={startAtMagicFinale} renderDialogue={(lines, onDone) => <DialogueOverlay lines={lines} enemy={enemy} onDone={onDone} />} host={enemy} audience={magicAudience} allies={magicAssistants} paused={confirmEscape || phase === 'stamp'}
        onSound={sound => getFestivalAudio()?.sfx(sound === 'hit' ? 'fry-good' : sound === 'wrong' ? 'fry-soft' : 'special')} onComplete={score => {
          if (finished.current) return
          finished.current = true
          hpRatioRef.current = score / 100
          setConfirmEscape(false)
          onFinish(true, score / 100)
        }} />}

      {/* Battle stage — live-concert lighting that pumps with the beat */}
      {!isMagic && <>
      <div className="battle-stage flex-1 min-h-0 relative isolate overflow-hidden flex flex-col items-center justify-center gap-2 sm:gap-3 px-4">
        {isUtsuro && <UtsuroBattlePresentation secondForm={isUtsuroSecond} hp={enemy.hp} maxHp={enemy.maxHp} paused={confirmEscape || !!utsuroMemoryGame || phase !== 'fight'} action={utsuroAttack ? { id: utsuroAttack.id, kind: 'attack' } : undefined} hit={!utsuroSupport && (dmg?.kind === 'enemy' || dmg?.kind === 'ally') ? { id: dmg.id, kind: dmg.kind } : undefined} />}
        {isOni && <OniBattleAtmosphere layer="scenery" />}
        {isGreatDragon && <DragonBattleEffects layer="scenery" active={dragonFx} />}
        {isGreatDragon && <OnBeat beats={beatStore}>{beat => <DragonStoryStage beat={beat} beatSeconds={BEAT_SEC} state={dragonStory} paused={confirmEscape || phase !== 'fight'} />}</OnBeat>}
        {isGreatDragon && phase === 'fight' && dmg?.kind === 'enemy' && <DragonAnswerTrail key={dmg.id} />}
        {department && <DepartmentBattleEffects department={department} layer="scenery" state={departmentState} paused={confirmEscape || phase !== 'fight'} />}
        {impact && dmg?.kind === 'enemy' && !isGreatDragon && (
          <div key={`surge-${dmg.id}`} className="battle-surge" data-quality={dmg.quality} aria-hidden="true">
            {/* Canvas textures: as CSS layers these two alone needed ~50MB of tiles on a phone (BattleFxCanvas.tsx). */}
            <FxCanvas art="surge-glow" className="battle-surge-glow" />
            <FxCanvas art="speed-burst" className="battle-speed-burst" />
          </div>
        )}
        {!isUtsuro && !isOni && !department && !isGreatDragon && <>
        <BattleStageBackdrop />
        {/* beat flash */}
        <OnBeat beats={beatStore}>{beat => <BeatReplay beat={beat} className="absolute inset-0 pointer-events-none" style={BEAT_FLASH_STYLE} />}</OnBeat>
        <BattleStageForeground />

        </>}

        {!isIndoorGacha && <>
        {isKpal && kpalMode !== 'quiz' && <div className="kpal-machine-slot"><KpalGacha phase={gachaPhase} reward={gachaReward} drawNumber={gachaCount} disabled={kpalMode !== 'ready' || busy || intro || finished.current || confirmEscape} onSpin={spinGacha} /></div>}
        <div className={isKpal ? 'kpal-opponent' : 'contents'}>
        {/* Boss plate */}
        <div className="battle-boss-plate relative z-10 shrink-0 w-72 max-w-[85%]">
          <div className="flex items-center justify-between mb-1 text-xs font-bold text-amber-100/90">
            <span className="flex items-center gap-1.5">
              <span>{enemy.emoji}</span>
              {enemy.name}
            </span>
            {!department && <span>{isGreatDragon ? 'HP ' : ''}{enemy.hp} / {enemy.maxHp}</span>}
          </div>
          <div className="relative h-3 rounded-full bg-black/40 overflow-hidden border border-white/20">
            {dmg?.kind === 'enemy' && (
              <div key={`hp-${dmg.id}`} className="battle-hp-chip absolute inset-y-0"
                style={{ left: `${enemy.hp / enemy.maxHp * 100}%`, width: `${Math.min(dmg.v, enemy.maxHp - enemy.hp) / enemy.maxHp * 100}%` }} />
            )}
            <div className="relative h-full rounded-full transition-all duration-300"
              style={{ width: `${(enemy.hp / enemy.maxHp) * 100}%`, background: `linear-gradient(90deg,#ef4444,${GOLD})` }} />
          </div>
        </div>

        {/* Enemy avatar */}
        <div ref={enemyAnchorRef} className="battle-target relative z-10 shrink-0" style={{ animation: summonOnStage || isGreatDragon ? 'none' : (phase === 'victory' || phase === 'mapReturn' || phase === 'victoryTalk' || phase === 'stamp') && !isSuketto ? department ? 'department-recover 1.1s ease-out both' : 'enemy-defeat 1.1s ease-in both' : 'float 3s ease-in-out infinite' }}>
          {!isGreatDragon && !isUtsuro && (phase === 'victory' || phase === 'mapReturn' || phase === 'victoryTalk' || phase === 'stamp') && (
            <div className="absolute inset-0 pointer-events-none z-10">
              <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.95), transparent 62%)', animation: 'impact-flash 0.5s ease-out both' }} />
              {Array.from({ length: 10 }).map((_, k) => (
                <span key={k} className="absolute left-1/2 top-1/2" style={{ transform: `rotate(${k * 36}deg)` }}>
                  <span className="block w-2.5 h-2.5 rounded-full" style={{ background: k % 2 ? GOLD : '#ffffff', animation: `spark-fly 0.7s ${0.03 * k}s ease-out both` }} />
                </span>
              ))}
            </div>
          )}
          {!isUtsuro && !isOni && !isGreatDragon && <div className="battle-enemy-glow" style={{ '--glow-rgb': [1, 3, 5].map(i => parseInt(enemy.tint.slice(i, i + 2), 16)).join(' ') } as CSSProperties} />}
          {!isUtsuro && !isKpal && !isOni && !isGreatDragon && phase !== 'spotlight' && <OnBeat beats={beatStore}>{beat => <BeatReplay beat={beat} className="absolute inset-0 rounded-full pointer-events-none" style={BEAT_RING_STYLE} />}</OnBeat>}
          {/* Keep the oni image mounted through hits and dialogue; the hit class replays the recoil. */}
          <div key={summonOnStage ? summonKind : isOni ? 'oni' : isGreatDragon ? 'great-dragon' : isUtsuro ? 'utsuro' : `enemy-${dmg?.kind === 'enemy' ? dmg.id : 'idle'}`} className={`battle-enemy relative w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-full border-2 flex items-center justify-center overflow-hidden ${enemy.fullBody ? 'battle-enemy--illustrated' : ''} ${impact && !summonOnStage ? 'battle-enemy--hit' : ''}`}
            style={{
              borderColor: enemy.fullBody ? 'transparent' : enemy.tint,
              background: enemy.fullBody ? 'transparent' : `radial-gradient(circle at 35% 30%, ${enemy.tint}55, #16132a 75%)`,
              boxShadow: enemy.fullBody ? 'none' : `0 0 44px ${enemy.tint}88, inset 0 0 30px rgba(0,0,0,0.5)`,
            }}>
            {isUtsuro ? <UtsuroAvatar hpRatio={enemy.hp / enemy.maxHp} paused={confirmEscape || !!utsuroMemoryGame || phase !== 'fight'} action={utsuroAttack ? { id: utsuroAttack.id, kind: 'attack' } : dmg?.kind === 'enemy' ? { id: dmg.id, kind: 'hurt' } : dmg?.kind === 'ally' ? { id: dmg.id, kind: 'attack' } : undefined} /> : summonOnStage && summonKind ? <SummonSprite kind={summonKind} getBeat={getRhythmBeat} paused={confirmEscape || (phase !== 'fight' && phase !== 'takoBind')}
              action={dmg?.kind === 'enemy' ? { kind: 'hurt', id: dmg.id } : dmg?.kind === 'ally' ? { kind: 'attack', id: dmg.id } : undefined} /> : enemy.img
              ? <img src={enemy.img} alt={enemy.name} className={`absolute inset-0 w-full h-full ${enemy.fullBody ? 'object-contain p-1' : 'object-cover'}`}
                  style={enemy.fullBody ? undefined : { objectPosition: 'center top', transform: 'scale(1.28)', transformOrigin: '50% 18%' }} />
              : <span className="text-7xl sm:text-8xl md:text-9xl" style={{ filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.6))' }}>{enemy.emoji}</span>}
          </div>
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-28 sm:w-36 h-4 rounded-[50%] bg-black/50 blur-[3px]" />
          {/* A keyed impact replays on every hit without an animation-reset timer. */}
          {impact && dmg?.kind === 'enemy' && !isGreatDragon && (
            <div key={`fx-${dmg.id}`} className="battle-impact absolute inset-0 pointer-events-none" data-quality={dmg.quality} aria-hidden="true">
              <FxCanvas art="impact-core" className="battle-impact-core" />
              {/* Drawn for their largest scale (1.6 × --impact-scale), which the shockwave keyframes reach. */}
              <FxCanvas art="shockwave" className="battle-shockwave" scale={impact.scale} />
              {(dmg.quality === 'perfect' || dmg.quality === 'special') && <FxCanvas art="shockwave-echo" className="battle-shockwave battle-shockwave--echo" scale={impact.scale} />}
              {[-28, 38, ...(dmg.quality === 'special' ? [-76] : [])].map((angle, i) => (
                <span key={angle} className="battle-slash-axis" style={{ transform: `rotate(${angle}deg)` }}>
                  <span className="battle-slash" style={{ animationDelay: `${i * 55}ms` }} />
                </span>
              ))}
              {Array.from({ length: impact.sparks }, (_, k) => (
                <span key={k} className="battle-spark-axis" style={{ transform: `rotate(${k * 360 / impact.sparks + 12}deg)` }}>
                  <span className="battle-spark" style={{
                    '--spark-distance': `${(72 + k % 3 * 23) * impact.scale}px`,
                    background: k % 2 ? impact.color : impact.accent,
                    animationDelay: `${k % 3 * 24}ms`,
                  } as CSSProperties} />
                </span>
              ))}
            </div>
          )}
          {impact && dmg?.kind === 'enemy' && (
            <div key={`damage-${dmg.id}`} className="battle-damage pointer-events-none" data-quality={dmg.quality}>
              <span className="battle-damage-label">{dmg.quality === 'perfect' ? '会心！' : dmg.quality === 'special' ? '必殺！' : 'ダメージ'}</span>
              <span className="battle-damage-value">{dmg.v}<span className="battle-damage-unit">!</span></span>
            </div>
          )}
          {combo > 1 && phase !== 'spotlight' && (
            <div key={`combo-${combo}`} className="battle-combo pointer-events-none">
              <span className="battle-combo-count">{combo}</span>
              <span>COMBO<span className="block text-[9px] tracking-normal">連続正解！</span></span>
            </div>
          )}
        </div>

        {!isPastOni && judgement}
        {isKpal && <div className="kpal-opponent-caption" data-stunned={ellieStunned}>{ellieStunned ? <><span>📷 フラッシュで行動不能</span><b>次の通常クイズは反撃なし！</b><i aria-hidden="true">✦ ✧ ✦</i></> : kpalMode === 'quiz' ? <><span>KPAL クイズ × アクティビティ</span><b>1問答えるとガチャが登場！</b></> : <><span>エリーちゃんは見守っている</span><b>何が出るかな？</b></>}</div>}
        </div>
        </>}
        {(phase === 'takoSummon' || phase === 'takoRecall' || phase === 'takoReturn') && summonKind && <TakoEncounter key={`${phase}-${pastTako.round}`} kind={summonKind} round={pastTako.round} returning={phase === 'takoReturn' || phase === 'takoRecall'} getBeat={getRhythmBeat} onDone={continueTakoBattle} onSound={() => getFestivalAudio()?.sfx('gacha-open')} />}
        {phase === 'takoDefeat' && <TakoDefeat sourceRef={enemyAnchorRef} onDone={continueTakoBattle} onSound={() => getFestivalAudio()?.sfx('special')} />}
      </div>

      </>}
      {/* Question + rhythm, or KPAL's capsule commands */}
      {!isIndoorGacha && !isMagic && <div className="battle-commands px-3 sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]" inert={phase === 'frying' || kpalMode === 'event'}>
        {utsuroOpening && <UtsuroOpeningDialogue key={utsuroStory?.id ?? 'opening'} screenRef={battleScreenRef}
          lines={utsuroStory?.lines} title={utsuroStory?.title} endLabel={utsuroStory ? utsuroStory.support ? '援護攻撃' : '戦闘再開' : '戦闘開始'}
          onDone={utsuroStory ? completeUtsuroStory : () => setPhase('fight')} />}
        {isKpal && kpalMode !== 'quiz' ? <div className="kpal-intermission-status" role="status" aria-live="polite" aria-atomic="true">
          <span>{allies[activeAlly].name}のターン · ガチャ {gachaCount}回</span>
          <p>{gachaMessage}</p>
        </div> : <>
        {department && department !== 'external' && (phase === 'fight' || phase === 'internalOrder') && <DepartmentBattleEffects department={department} layer="status" state={departmentState} />}
        <div className="battle-question-panel mx-auto max-w-xl rounded-2xl border p-3 sm:p-4"
          style={{ visibility: room.id === 'PAST-GATE' && phase === 'boothTalk' ? 'hidden' : undefined, background: 'rgba(16,14,30,0.92)', borderColor: GOLD + '55', isolation: 'isolate', boxShadow: `0 10px 30px rgba(0,0,0,0.5), 0 0 24px ${FUJI}33` }}>
          <div className="battle-question-heading text-center mb-2">
            {isUtsuro && memoryUnlocked && <div className="committee-memory-status">◆ 時を越えた実行委員会が援護中</div>}
            {isGreatDragon && dragonStory.finalReady && <div className="ds-final-question">最後の問い</div>}
            <span className="text-[11px] font-bold tracking-widest uppercase inline-flex items-center gap-1.5" style={{ color: '#c9b8f0' }}>
              {allies[activeAlly].img
                ? <img src={thumbnailFor(allies[activeAlly].img)} alt="" className="w-5 h-5 rounded-full object-cover border bg-white" style={{ borderColor: '#c9b8f0' }} />
                : <span>{allies[activeAlly].emoji}</span>}
              {allies[activeAlly].name}のターン
            </span>
            <div ref={battleQuestionRef} tabIndex={-1} className={`battle-question-text relative outline-none text-white font-black leading-snug mt-1 px-1 ${q.text.length > 32 ? 'text-base sm:text-xl' : 'text-lg sm:text-2xl'}`} style={{ fontFamily: 'Lora, serif' }}>{phase === 'internalOrder' ? null : q.text}{isGreatDragon && dragonRubbleSettled && <DragonRubblePile />}</div>
          </div>

          {/* Beat bar — the marker crosses the centre exactly on the drum beat */}
          <div className="battle-beat-area relative mt-2">
          {/* 回答後の解説 — ビートバーの上に重ねて表示。タップで次の問題へ */}
          {!paintImpact && selectedAnswer !== null && q.note ? (
            <button type="button" onClick={skipReveal} aria-label={`解説：${q.note}　タップで${isKpal ? 'ガチャへ' : isUtsuro ? 'ウツロの攻撃へ' : isAmericanBoy ? 'アメリカンボーイの反撃へ' : '次の問題へ'}`}
              className="battle-answer-note absolute inset-x-0 -inset-y-1 z-20 flex items-center gap-2 rounded-xl border px-3 text-left"
              style={{ background: 'rgba(12,10,26,0.97)', borderColor: GOLD + '77' }}>
              <span className="shrink-0 text-base leading-none" aria-hidden="true">💡</span>
              <span className="min-w-0 flex-1 text-[12px] sm:text-sm font-bold leading-snug text-white">
                {q.note}<span className="ml-1 font-black" style={{ color: GOLD }} aria-hidden="true">▶</span>
              </span>
            </button>
          ) : null}
          {department !== 'publicity' && <div className="battle-beat-hint text-center text-[10px] font-bold text-slate-400">
            <OnBeat beats={beatStore}>{beat => <BeatReplay beat={beat} className="inline-block mr-1" style={BEAT_TAIKO_STYLE}>🥁</BeatReplay>}</OnBeat>
            {edgeTiming ? <><span style={{ color: GOLD }}>← 両端でPERFECT →</span> 金色の帯で回答するとダメージUP！</> : <>ビートに合わせて<span style={{ color: GOLD }}>中央で回答</span>するとダメージUP！</>}
          </div>}
          <div ref={internalTimingRef} className="battle-timing-slot relative mt-1 mb-3">
          <div ref={rhythmBarRef} data-perfect-layout={edgeTiming ? 'edges' : 'center'} className="battle-beat-track relative h-9 sm:h-10 rounded-full overflow-hidden border"
            data-paint-mode={paintMode}
            data-paint-reflected={!!paintImpact}
            role={department === 'publicity' ? 'img' : undefined}
            aria-label={department === 'publicity' ? paintMode === 'reflect' ? 'タイミングバー。中央の金色はPERFECT。その両側のGOOD帯はペンキで反転しています。' : paintMode === 'obscure' ? 'タイミングバーの一部がペンキで隠れています。' : 'タイミングバー。中央の金色の帯はPERFECT。' : undefined}
            style={{ background: '#0c0a18', borderColor: '#3f3963' }}>
            <OnBeat beats={beatStore}>{beat => <BattleTimingZones perfect={pWin} good={gWin} edges={edgeTiming} beat={beat} />}</OnBeat>
            <div ref={markerRef} data-rhythm-marker className="absolute inset-0 pointer-events-none" style={{ willChange: 'transform' }}>
              <div className="absolute top-1/2 -translate-y-1/2 w-2.5 h-7 sm:h-8 rounded-full"
                style={{ left: 'calc(50% - 5px)', background: '#4ade80', boxShadow: '0 0 14px #4ade80, 0 0 4px #ffffffcc' }} />
            </div>
            {department === 'publicity' && phase === 'fight' && <DepartmentBattleEffects department={department} layer="bar" state={departmentState} paused={confirmEscape} />}
          </div>
          {isGreatDragon && <DragonBattleEffects layer="bar" active={dragonFx} bound={debuffed} />}
          </div>
          </div>

          {/* Answer choices (timing is captured on click) */}
          <div className="battle-answer-slot relative">
          <div className="battle-answer-choices grid grid-cols-2 gap-2" style={{ display: phase === 'internalOrder' ? 'none' : undefined }} aria-hidden={phase === 'internalOrder'}>
            {q.choices.map(c => {
              const chosen = selectedAnswer === c
              const correctChoice = selectedAnswer !== null && c === q.answer
              return (
                <button key={c} disabled={busy || intro || firstSpecialReady} onClick={() => answer(c)}
                  className={BATTLE_ANSWER_CLASS}
                  data-result={correctChoice ? 'correct' : chosen ? 'wrong' : undefined}
                  style={battleAnswerStyle(selectedAnswer !== null, chosen, correctChoice)}>
                  {isPastOni ? <span className="oni-answer-mark" aria-hidden="true">{correctChoice ? '✓' : chosen ? '×' : ''}</span> : correctChoice ? '✓ ' : chosen ? '× ' : ''}{c}
                </button>
              )
            })}
          </div>
          <div ref={internalCommandRef} className="order-command-slot" hidden={phase !== 'internalOrder'} />
          </div>
        </div>

        </>}

        {/* 必殺ゲージ */}
        <div className={`battle-special-gauge mx-auto max-w-xl mt-2 flex items-center gap-2 ${specialTutorialOpen ? 'relative z-50' : ''}`}>
          <span className="text-[10px] font-black tracking-widest shrink-0" style={{ color: gauge >= 100 ? GOLD : '#8b84ab' }}>必殺</span>
          <div className="flex-1 h-2.5 rounded-full overflow-hidden border" style={{ background: '#0c0a18', borderColor: '#3f3963' }}>
            <div className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${gauge}%`,
                background: gauge >= 100 ? `linear-gradient(90deg, ${GOLD}, #fde68a)` : 'linear-gradient(90deg, #7c5cd6, #a78bfa)',
                boxShadow: gauge >= 100 ? `0 0 10px ${GOLD}` : 'none',
              }} />
          </div>
          <span className="text-[10px] font-bold shrink-0" style={{ color: gauge >= 100 ? GOLD : '#8b84ab' }}>
            {gauge >= 100 ? 'カードをタップで発動！' : `${gauge}%`}
          </span>
        </div>

        {/* Ally status */}
        <div className={`battle-allies relative mx-auto max-w-xl mt-2 sm:mt-3 grid gap-2 ${allies.length > 3 ? 'grid-cols-4' : allies.length > 2 ? 'grid-cols-3' : allies.length === 2 ? 'grid-cols-2' : 'grid-cols-1'} ${specialTutorialOpen ? 'z-50' : ''}`}
          role={specialTutorialOpen ? 'dialog' : undefined}
          aria-modal={specialTutorialOpen ? true : undefined}
          aria-labelledby={specialTutorialOpen ? 'special-tutorial-title' : undefined}
          aria-describedby={specialTutorialOpen ? 'special-tutorial-description' : undefined}
          onKeyDown={event => {
            if (specialTutorialOpen && event.key === 'Tab') {
              event.preventDefault()
              specialCardRef.current?.focus()
            }
          }}>
          {specialTutorialOpen && (
            <div className="absolute bottom-full inset-x-0 mb-7 rounded-2xl border-2 p-4 text-white"
              style={{ background: '#201a36', borderColor: GOLD, boxShadow: '0 8px 30px #0008' }}>
              <div className="text-xs font-black mb-1" style={{ color: '#8fe3ae' }}>りゅうりゅうくん</div>
              <div id="special-tutorial-title" className="font-black text-base" style={{ color: '#fde68a' }}>必殺技が使えるようになったよ！</div>
              <p id="special-tutorial-description" className="text-sm leading-relaxed mt-1">
                ゲージが満タンだ！下の光っている僕のカードをタップして、<strong>「龍神の咆哮」</strong>を放とう！
              </p>
              <div className="text-center text-lg mt-1" style={{ color: GOLD }} aria-hidden="true">▼</div>
            </div>
          )}
          {allies.map((a, i) => {
            const down = a.hp <= 0
            const active = i === activeAlly && !busy
            const ready = gauge >= 100 && !down && !busy && !intro && (!isKpal || kpalMode === 'quiz') && !(isGreatDragon && dragonStory.finalReady && a.special.kind === 'attack')
            return (
              <button key={a.name} ref={element => { allyCardRefs.current[i] = element; if (i === 0) specialCardRef.current = element }}
                data-paint-hit={paintImpact?.target === i}
                data-american-hit={americanCounter?.target === i && dmg?.id === americanCounter.id}
                type="button" disabled={!ready} onClick={() => useSpecial(i)}
                aria-label={a.abducted ? `${a.name} 伊香保満喫中・・ 戦闘不能` : ready ? `${a.name}の必殺技「${a.special.name}」を放つ` : `${a.name} HP ${a.hp}/${a.maxHp} 必殺ゲージ ${gauge}%`}
                title={`${a.special.name}：${specialSummary(a.special)}`}
                aria-description={specialSummary(a.special)}
                className={`w-full text-left rounded-xl border p-2 flex flex-wrap items-center justify-center gap-1 sm:gap-2 relative focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-200 ${ready ? 'battle-special-glow' : ''}`}
                style={{
                  background: down ? 'rgba(24,22,40,0.6)' : 'rgba(28,25,48,0.85)',
                  borderColor: ready ? GOLD : active ? GOLD : '#3f3963',
                  boxShadow: active && !ready ? `0 0 14px ${GOLD}66` : 'none',
                  opacity: down && !a.abducted ? 0.55 : 1,
                  cursor: ready ? 'pointer' : 'default',
                }}>
                {a.img ? (
                  <span className="relative shrink-0">
                  <img src={thumbnailFor(a.img)} alt={a.name}
                    className="w-9 h-9 rounded-full object-cover border-2 shrink-0 bg-white"
                    style={{ borderColor: active ? GOLD : '#6b639a', filter: down ? 'grayscale(1)' : 'none' }} />
                  {a.abducted && <span className="kpal-away-cross" aria-hidden="true">×</span>}
                  </span>
                ) : (
                  <span className="text-2xl" style={{ filter: down ? 'grayscale(1)' : 'none' }}>{down ? '💫' : a.emoji}</span>
                )}
                <div className="flex-1 basis-full sm:basis-0 min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold text-white text-center sm:text-left">{a.name}</div>
                  <div className="h-2 rounded-full bg-black/40 overflow-hidden mt-1">
                    <div className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${(a.hp / a.maxHp) * 100}%`, background: a.hp / a.maxHp > 0.3 ? 'linear-gradient(90deg,#22c55e,#86efac)' : '#ef4444' }} />
                  </div>
                  <div className={`mt-0.5 ${a.abducted ? 'text-[10px] text-amber-200 font-bold' : 'text-[9px] text-slate-400'}`}>{a.abducted ? '伊香保満喫中・・' : `HP ${a.hp}/${a.maxHp}`}</div>
                  {((a.attackMultiplier ?? 1) > 1 || (a.shieldTurns ?? 0) > 0) && <div className="battle-ally-effects text-[9px] font-bold text-cyan-200">{[a.attackMultiplier === 1.5 ? '攻撃×1.5' : '', (a.shieldTurns ?? 0) > 0 ? `無敵 あと${a.shieldTurns}ターン` : ''].filter(Boolean).join(' ／ ')}</div>}
                </div>
                {ready && <span className="battle-special-ready shrink-0 text-xs font-black px-2" data-kind={a.special.kind} style={{ color: '#fde68a' }}>{a.special.name}<br />タップで放つ！</span>}
                {dmg && dmg.kind === 'ally' && dmg.v > 0 && i === activeAlly && (
                  <span key={dmg.id} className="absolute -top-3 right-2 font-black text-red-400 text-sm" style={{ animation: 'slide-up 0.7s ease-out both', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>-{dmg.v}</span>
                )}
                {dmg?.kind === 'party' && dmg.amounts[i] > 0 && <span key={dmg.id} className={isUtsuro ? 'utsuro-party-damage' : 'dragon-party-damage'}>−{dmg.amounts[i]}</span>}
                {memoryResult && memoryResult.restored[i] > 0 && <span key={`memory-${memoryEvent?.id}`} className="committee-memory-heal">＋{memoryResult.restored[i]}</span>}
                {specialFx?.stage === 'impact' && (specialFx.restored?.[i] ?? 0) > 0 && <span className="committee-memory-heal">＋{specialFx.restored![i]}</span>}
                {dmg && dmg.kind === 'heal' && !down && (dmg.restored?.[i] ?? dmg.v) > 0 && (
                  <span key={`h-${dmg.id}`} className="absolute -top-3 right-2 font-black text-emerald-400 text-sm" style={{ animation: 'slide-up 0.7s ease-out both', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>+{dmg.restored?.[i] ?? dmg.v}</span>
                )}
                {active && <span className="absolute -top-2 -left-1 text-xs" style={{ color: GOLD }}>▶</span>}
              </button>
            )
          })}
        </div>
      </div>}

      {isPastOni && judgement}
      </div>
      {utsuroSupport && <UtsuroSupportCinematic key={utsuroSupport.id} event={utsuroSupport} damage={utsuroSupportDamage}
        enemyRef={enemyAnchorRef} onImpact={landUtsuroSupport} onDone={completeUtsuroSupport}
        onSound={stage => getFestivalAudio()?.sfx(stage === 'impact' ? 'dragon-step' : utsuroSupport.kind === 'dragon' ? stage === 'charge' ? 'dragon-roar' : 'dragon-fire' : stage === 'charge' ? 'dragon-wall' : 'special')} />}
      {utsuroMemoryGame && <UtsuroMemoryPortal key={utsuroMemoryGame.id} onSound={cue => getFestivalAudio()?.sfx(cue)}><UtsuroMemoryGame kind={utsuroMemoryGame.kind} onDone={completeMemoryGame} onSound={cue => getFestivalAudio()?.sfx(cue)} /></UtsuroMemoryPortal>}
      {utsuroAttack && <UtsuroAttackCinematic key={utsuroAttack.id} attack={utsuroAttack}
        sourceRef={enemyAnchorRef} targetRefs={allyCardRefs}
        targets={allies.flatMap((ally, index) => ally.hp > 0 && (utsuroAttack.move.all || index === utsuroAttack.target) ? [index] : [])}
        targetLabel={utsuroAttack.move.all ? '仲間全員' : allies[utsuroAttack.target].name}
        paused={confirmEscape || phase !== 'fight'} onImpact={landUtsuroAttack} onDone={completeUtsuroAttack} />}
      {americanCounter && <AmericanBoyCounterAttack key={americanCounter.id} attack={americanCounter}
        targetLabel={allies[americanCounter.target].name} sourceRef={enemyAnchorRef} targetRefs={allyCardRefs}
        onLaunch={() => getFestivalAudio()?.sfx('american-swing')} onImpact={landAmericanCounter} onDone={completeAmericanCounter} />}
      {memoryEvent && <CommitteeMemoryCinematic key={memoryEvent.id} event={memoryEvent} result={memoryResult}
        enemyRef={enemyAnchorRef} partyRefs={allyCardRefs} targets={memoryTargets.current}
        paused={confirmEscape || phase !== 'fight'} onCrisis={landMemoryCrisis} onImpact={landCommitteeMemory} onDone={completeCommitteeMemory} />}

      {/* It re-measures its launch point on every render, so it keeps the per-beat render it always had. */}
      {department === 'external' && <OnBeat beats={beatStore}>{() => <StarProjectileAttack
        active={!finished.current && enemy.hp > 0 && (phase === 'fight' || phase === 'spotlight')}
        paused={confirmEscape || !!specialFx} screenRef={battleScreenRef} enemyRef={enemyAnchorRef} partyCards={allyCardRefs}
        getTarget={preferred => nextStarTarget(partyRef.current, preferred)} onHit={hitByThrownStar}
        onSound={sound => getFestivalAudio()?.sfx(sound)} />}</OnBeat>}

      {phase === 'spotlight' && department === 'external' && <SpotlightReversal screenRef={battleScreenRef} barRef={rhythmBarRef}
        paused={confirmEscape} perfectWindow={pWin}
        onInvert={() => { if (!finished.current) setExternalTimingEdges(true) }} onComplete={completeSpotlight}
        onSound={sound => getFestivalAudio()?.sfx(sound)} />}

      {isPastOni && pastTako.bindUsed && (phase === 'takoBind' || phase === 'takoDefeat' || phase === 'fight' && ['tako', 'defeat'].includes(pastTako.phase)) && <TakoBarOcclusion rootRef={battleScreenRef} barRef={rhythmBarRef} paused={confirmEscape} withdrawing={enemy.hp <= 0} onReady={continueTakoBattle} onSound={() => getFestivalAudio()?.sfx('special')} />}
      {phase === 'assembly' && oniAssembly && <OniAssembly key={oniAssembly.round} session={oniAssembly} effects={oniEffects} onClose={closeOniAssembly} onSound={sound => getFestivalAudio()?.sfx(sound)} />}
      {phase === 'internalOrder' && internalAttack && <InternalOrderAttack key={internalAttack.order} questions={internalAttack.questions}
        target={allies[nextKpalAlly(allies, internalAttack.target, true)]} targetIndex={nextKpalAlly(allies, internalAttack.target, true)}
        timingRef={internalTimingRef} barRef={rhythmBarRef} enemyRef={enemyAnchorRef} partyCards={allyCardRefs} commandRef={internalCommandRef}
        questionRef={battleQuestionRef} getBeat={getRhythmBeat} paused={confirmEscape}
        onStrike={result => {
          if (finished.current) return false
          if (result.charge) setGauge(value => Math.min(100, value + result.charge))
          const party = partyRef.current
          const targetIndex = nextKpalAlly(party, internalAttack.target, true)
          const nextParty = party.map((ally, i) => i === targetIndex ? { ...ally, hp: ally.hp - battleDamageTaken(ally, result.damage) } : ally)
          partyRef.current = nextParty
          setAllies(nextParty)
          if (nextParty.every(ally => ally.hp <= 0)) {
            finished.current = true
            afterInternalAttack.current = null
            later(() => onFinish(false, 0), 1000)
            return false
          }
          return true
        }}
        onComplete={() => {
          const advance = afterInternalAttack.current
          if (!advance || finished.current) return
          afterInternalAttack.current = null
          setInternalAttack(null)
          setPhase('fight')
          advance()
        }}
        onSound={sound => getFestivalAudio()?.sfx(sound === 'ring' ? 'gacha-open' : sound === 'dodge' ? 'fry-good' : 'fry-soft')} />}
      {phase === 'fight' && oniResolution && <div className="oni-resolution" role="status"><strong>{oniResolution.title}</strong><p>{oniResolution.detail}</p></div>}

      {gachaEvent && <KpalEvent key={gachaCount} reward={gachaEvent.reward} allies={allies} enemy={enemy} target={gachaEvent.target} busMode={gachaEvent.busMode} riddle={gachaEvent.riddle} result={gachaEventResult} onResolve={resolveGachaEvent} onDone={finishGachaEvent} onSound={sound => getFestivalAudio()?.sfx(sound)} />}

      {department && phase === 'fight' && departmentAttack && <DepartmentBattleEffects department={department} layer="attack" state={departmentState} attack={departmentAttack} paused={confirmEscape} />}
      {paintImpact && phase === 'fight' && <PaintReflectionEffect key={paintImpact.id} position={paintImpact.position} target={paintImpact.target} screenRef={battleScreenRef} barRef={rhythmBarRef} partyCards={allyCardRefs} paused={confirmEscape} />}

      {specialFx && (
        <div className="special-cinematic" data-kind={specialFx.outcome ?? specialFx.ally.special.kind} data-effect={specialFx.ally.special.effect} data-stage={specialFx.stage}>
          <div className="special-cinematic-shade" aria-hidden="true" />
          {/* Canvas textures (BattleFxCanvas.tsx): the CSS rays and release rings needed ~140MB of tiles at once on a phone. */}
          <FxCanvas art="special-rays" className="special-cinematic-rays" tone={specialFx.outcome ?? specialFx.ally.special.kind} />
          {specialFx.stage === 'charge' ? (
            <div className="special-cutin">
              <div className="special-portrait" aria-hidden="true">
                <div className="special-seal" />
                {specialFx.ally.img ? <img src={specialFx.ally.img} alt="" /> : <span>{specialFx.ally.emoji}</span>}
                {specialFx.ally.special.effect === 'potato-paw' && <PotatoPawEffect stage="charge" />}
              </div>
              <div className="special-copy" role="status">
                <span className="special-eyebrow">{specialFx.ally.special.kind === 'heal' ? '回復必殺技 発動' : '必殺技 発動'}</span>
                <span className="special-caster">{specialFx.ally.name}</span>
                <strong className="special-title">{specialFx.ally.special.name}</strong>
                <span className="special-description">{specialFx.ally.special.description}</span>
                {specialFx.ally.special.kind !== 'random' && <span className="special-description special-mechanics">{specialSummary(specialFx.ally.special)}</span>}
              </div>
            </div>
          ) : (
            <>
              {specialFx.ally.special.effect === 'potato-paw'
                ? <PotatoPawEffect stage="impact" />
                : <div className="special-release" aria-hidden="true"><FxCanvas art="release-ring" className="special-release-ring" /><FxCanvas art="release-ring-color" className="special-release-ring" /><FxCanvas art="release-ring-thin" className="special-release-ring" /></div>}
              <div className="special-result" role="status">
                <span className="special-eyebrow">{specialFx.outcome === 'revive' ? '復活！' : specialFx.outcome === 'boost' ? '攻撃力アップ！' : specialFx.outcome === 'shield' ? 'ダメージ無効！' : specialFx.outcome === 'heal' || specialFx.ally.special.kind === 'heal' ? '回復！' : '必殺技 炸裂！'}</span>
                <strong>{specialFx.ally.special.name}</strong>
                <span className="special-result-value">{specialFx.result}</span>
              </div>
            </>
          )}
        </div>
      )}

      {specialTutorialOpen && <div className="absolute inset-0 z-[45] bg-black/75" aria-hidden="true" />}

      {phase === 'frying' && <PotatoFryGame onComplete={finishPotatoChallenge} onSound={sound => getFestivalAudio()?.sfx(sound)} />}
      {phase === 'seasoning' && <PotatoSeasoningGame onComplete={finishPotatoChallenge} onSound={sound => getFestivalAudio()?.sfx(sound)} />}

      {/* にげる確認 */}
      {canEscape && confirmEscape && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/70 px-6"
          onClick={() => setConfirmEscape(false)}>
          <div className="battle-escape-card w-full max-w-sm rounded-2xl border p-5 text-center" onClick={e => e.stopPropagation()}
            style={{ background: 'rgba(16, 14, 30, 0.96)', borderColor: '#4a4560', boxShadow: '0 12px 40px rgba(0,0,0,0.6)' }}>
            <div className="text-3xl mb-2">🏃</div>
            <div className="text-white font-black text-lg mb-1">本当ににげる？</div>
            <div className="text-slate-400 text-xs mb-4">このブースのスタンプは手に入りません</div>
            <div className="flex gap-2">
              <button onClick={() => setConfirmEscape(false)}
                className="flex-[2] py-3 rounded-xl font-black text-sm transition-all hover:scale-105 active:scale-95"
                style={{ background: `linear-gradient(135deg, ${GOLD}, #fde68a)`, color: '#1c1917' }}>
                ⚔ たたかう
              </button>
              <button onClick={() => { if (canEscape && enemy.hp > 0) onEscape(); else setConfirmEscape(false) }}
                className="flex-1 py-3 rounded-xl border font-bold text-sm transition-all hover:bg-white/10"
                style={{ borderColor: '#4a4560', color: '#b9b3cc' }}>
                にげる
              </button>
            </div>
          </div>
        </div>
      )}

      {isGreatDragon && <DragonBattleEffects layer="screen" active={dragonFx} />}
      {dragonLight && <DragonLightVolley />}
      {dragonWind && <DragonWindAttack />}
      {dragonRubble && <DragonRubbleAttack screenRef={battleScreenRef} questionRef={battleQuestionRef} />}
      {dragonTail && <DragonTailSlam screenRef={battleScreenRef} enemyRef={enemyAnchorRef} barRef={rhythmBarRef} />}
      {dragonFire && <DragonFireBreath screenRef={battleScreenRef} enemyRef={enemyAnchorRef} barRef={rhythmBarRef} />}
      {activeDragonScene && <DragonStoryScene key={activeDragonScene} scene={activeDragonScene} exiting={dragonDefeatExiting}
        onDone={() => completeDragonScene(activeDragonScene)} onSound={sound => getFestivalAudio()?.sfx(sound)}
        onMusic={(volume, duration) => getFestivalAudio()?.fadeBgm(volume, duration)} muted={muted} onToggleMute={toggleMute} />}

      {/* First-battle tutorial: 会話パート */}
      {phase === 'tutorial' && (
        <DialogueOverlay lines={TUTORIAL_LINES} enemy={enemy} onDone={() => { tutorialSeen = true; setPhase('fight') }} />
      )}

      {!isUtsuro && (phase === 'sukettoTalk' || phase === 'boothTalk') && battleDialogue.intro && <DialogueOverlay lines={battleDialogue.intro} ryuOpponent={room.id === 'RYU-STORE'} enemy={enemy} onDone={() => {
        if (isIndoorGacha) { setPhase('gachaTransition'); onGachaReady?.() }
        else setPhase(isMagic ? 'magicShow' : 'fight')
      }} />}

      {/* Victory: 勝利!バナー */}
      {phase === 'victory' && isUtsuroSecond && <UtsuroSecondDefeat enemyRef={enemyAnchorRef} onDone={() => onFinish(true, hpRatioRef.current)} />}
      {phase === 'victory' && isUtsuro && !isUtsuroSecond && <UtsuroFinaleCinematic mode="defeat" enemyRef={enemyAnchorRef}
        onSound={cue => getFestivalAudio()?.sfx(cue)} onDone={() => onFinish(true, hpRatioRef.current)} />}
      {(phase === 'victory' || phase === 'mapReturn') && !isGreatDragon && !isUtsuro && (
        <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className={`font-black ${department || isUtsuro ? 'text-3xl sm:text-5xl' : 'text-5xl sm:text-6xl'} tracking-widest`}
            style={{
              fontFamily: 'Lora, serif',
              backgroundImage: `linear-gradient(135deg, ${GOLD}, #fde68a)`,
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              filter: `drop-shadow(0 0 30px ${GOLD}aa)`,
              animation: 'slam-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
            }}>
            {isUtsuro ? '忘却を、打ち砕いた。' : department ? '想いが届いた！' : '勝利！'}
          </div>
        </div>
      )}

      {/* Victory: 初勝利で帳面を受け取り、再戦では行列ドラゴン専用の会話へ */}
      {phase === 'victoryTalk' && (
        <div className={isGreatDragon ? 'dragon-victory-dialogue' : 'contents'} inert={isGreatDragon && dragonDefeatExiting}>
        <DialogueOverlay lines={battleDialogue.victory} ryuOpponent={room.id === 'RYU-STORE'}
          enemy={enemy} onDone={() => {
            setPhase('stamp')
          }} />
        </div>
      )}

      {/* スタンプ獲得演出: スタンプ帳の台紙に龍の判子がドンと押される */}
      {phase === 'stamp' && (
        <div className="battle-stamp-overlay absolute inset-0 z-50 flex items-center justify-center px-6" style={{ background: isKpal ? 'rgba(10,8,20,0.92)' : 'rgba(10,8,20,0.74)' }}>
          {isKpal && <img src={ellieStampingImg} alt="エリーちゃんが念力でスタンプを押した帳面" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />}
          <div className="relative w-full max-w-xs rounded-2xl border px-6 py-7 flex flex-col items-center"
            style={{
              background: '#faf9f4', borderColor: FUJI + '66', boxShadow: '0 18px 60px rgba(0,0,0,0.5)',
              // The shake moves `translate`: two transform animations on one element ran both on the main thread.
              animation: 'slide-up 0.35s ease-out both, stamp-card-shake 0.3s 0.72s',
            }}>
            <div className="text-[11px] font-bold tracking-[0.25em]" style={{ color: BAMBOO_DEEP }}>藤龍祭 スタンプ帳</div>
            <div className="mt-1 mb-5 text-sm font-black text-slate-800 max-w-full truncate">{room.name}</div>
            {/* 台紙の枠 (点線) */}
            <div className="relative w-36 h-36 rounded-full border-2 border-dashed flex items-center justify-center"
              style={{ borderColor: '#d5d0c2', background: '#fffdf6' }}>
              {/* 判子がドン — 絵柄は倒した敵キャラ */}
              <div className="battle-stamp-art-frame absolute inset-1.5 rounded-full" style={{ overflow: department ? 'hidden' : undefined }}>
              <div className="battle-stamp-imprint absolute inset-0 rounded-full border-4 flex items-center justify-center overflow-hidden"
                style={{
                  borderColor: FUJI, background: '#efe9fa',
                  animation: `${department ? 'department-stamp-imprint' : 'stamp-slam'} 0.5s 0.45s cubic-bezier(0.22, 1, 0.36, 1) both`,
                }}>
                <EnemyStampIcon roomId={room.id} emojiClass="text-6xl" appearance={storyBattle?.enemy} />
              </div>
              </div>
              {/* 押した瞬間の墨リング + 火花 — 判子の接地 (~0.72s) に同期 */}
              <span className="absolute -inset-1 rounded-full pointer-events-none"
                style={{ border: `3px solid ${FUJI}`, animation: 'stamp-ring 0.55s 0.72s ease-out both' }} />
              {Array.from({ length: 8 }).map((_, k) => (
                <span key={k} className="absolute left-1/2 top-1/2 pointer-events-none" style={{ transform: `rotate(${k * 45}deg)` }}>
                  <span className="block w-2 h-2 rounded-full"
                    style={{ background: k % 2 ? GOLD : FUJI, animation: `stamp-spark 0.6s ${0.72 + 0.02 * k}s ease-out both` }} />
                </span>
              ))}
            </div>
            <div className="mt-5 font-black text-2xl tracking-wider"
              style={{ color: FUJI_DEEP, animation: 'stamp-pop 0.45s 1.15s cubic-bezier(0.34, 1.56, 0.64, 1) both' }}>
              スタンプ ゲット！
            </div>
          </div>
        </div>
      )}

      {/* Battle intro — the bright map light is slashed away into the dark stage */}
      {phase === 'intro' && isUtsuro && (isUtsuroSecond ? <UtsuroSecondIntro /> : <UtsuroBattleIntro />)}
      {phase === 'intro' && !isUtsuro && (
        <div data-ruined={isGreatDragon} className="battle-intro absolute inset-0 z-50 overflow-hidden pointer-events-none" style={{ animation: `intro-fade-out 0.35s ${BEAT_SEC * 6.5}s ease-in both` }}>
          {/* bright base carried over from the map */}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 0%, #f2f8f3 0%, #d8ebde 70%)' }} />
          {/* dark slashes sweep across with a gold leading edge (on beat 1). Each panel (gradient, and the gold box-shadow of the
              first) is a canvas inside the moving box: as painted boxes the pair took about 70MB of tiles on a phone. */}
          <div className="absolute inset-[-20%]"
            style={{ transform: 'translateX(-130%) skewX(-14deg)', animation: `slash-in 0.5s ${BEAT_SEC}s cubic-bezier(0.7, 0, 0.2, 1) forwards` }}>
            <FxCanvas art="intro-slash" className="battle-intro-slash" />
          </div>
          <div className="absolute inset-[-20%]"
            style={{ opacity: 0.95, transform: 'translateX(130%) skewX(-14deg)', animation: `slash-in 0.5s ${BEAT_SEC * 1.25}s cubic-bezier(0.7, 0, 0.2, 1) forwards` }}>
            <FxCanvas art="intro-slash-dark" className="battle-intro-slash battle-intro-slash--dark" />
          </div>
          {isGreatDragon && <div className="dragon-intro-ruins" aria-hidden="true"><OnBeat beats={beatStore}>{beat => <DragonRuins beat={beat} beatSeconds={BEAT_SEC}/>}</OnBeat><FxCanvas art="ash-curtain" className="dragon-intro-ash-curtain"/></div>}
          {isGreatDragon && <div className="battle-intro-flourish" aria-hidden="true" style={{ '--intro-impact': `${BEAT_SEC * 2}s` } as CSSProperties}>
            <div className="battle-intro-halo" />
            <div className="battle-intro-ring" /><div className="battle-intro-ring battle-intro-ring--outer" />
            <div className="battle-intro-crosslight" />
            <div className="battle-intro-frame" />
            {Array.from({ length: 18 }, (_, i) => <i key={i} className="battle-intro-spark" style={{
              '--spark-angle': `${i * 137.5}deg`, '--spark-distance': `${125 + i % 5 * 48}px`,
              '--spark-delay': `${BEAT_SEC * 2 + i % 4 * .06}s`,
            } as CSSProperties} />)}
          </div>}
          {/* content slams in on beats 2-3, then holds ~3 beats bobbing to the music */}
          <div className="battle-intro-content absolute inset-0 flex flex-col items-center justify-center gap-2">
            {/* The hover moves `translate` and the bob below `scale`: a second transform animation on the same box kept both on the main thread. */}
            {!isIndoorGacha && <div style={{ animation: `slam-in 0.45s 0.15s cubic-bezier(0.34, 1.56, 0.64, 1) both, intro-float ${BEAT_SEC * 2}s ${BEAT_SEC * 2}s ease-in-out infinite` }}>
              {enemy.img
                ? <img src={enemy.img} alt={enemy.name} className="h-[min(30dvh,220px)] w-52 object-contain" />
                : <span className="text-6xl sm:text-7xl" style={{ filter: `drop-shadow(0 0 24px ${enemy.tint})` }}>{enemy.emoji}</span>}
            </div>}
            <div className="font-black text-3xl sm:text-4xl tracking-wide"
              style={{
                fontFamily: 'Lora, serif',
                backgroundImage: `linear-gradient(135deg, ${GOLD}, #fde68a)`,
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                filter: `drop-shadow(0 0 24px ${GOLD}66)`,
                animation: `slam-in 0.35s ${BEAT_SEC * 2}s cubic-bezier(0.34, 1.56, 0.64, 1) both, intro-beat-bob ${BEAT_SEC}s ${BEAT_SEC * 2 + 0.35}s ease-in-out infinite`,
              }}>
              {isIndoorGacha ? 'GACHA CHALLENGE!' : isPastOni ? 'いざ、真剣勝負' : isOni ? 'いざ、お手合わせ' : isKpal ? 'GACHA BATTLE!' : 'BATTLE START!'}
            </div>
            <div className="text-violet-100 text-base sm:text-lg font-bold"
              style={{ animation: `slam-in 0.35s ${BEAT_SEC * 2.5}s cubic-bezier(0.34, 1.56, 0.64, 1) both`, textShadow: '0 2px 8px #000' }}>
              {isIndoorGacha ? 'カプセルの冒険がはじまる' : isOni ? '学友会の鬼、静かに一礼。' : isKpal ? 'まわして勝負！ エリーちゃんのガチャバトル' : isSuketto ? 'すけっとと、やさしい腕だめし！' : `${enemy.name} があらわれた！`}
            </div>
            <div className="text-xs font-bold" style={{ color: GOLD, animation: `slide-up 0.4s ${BEAT_SEC * 3}s ease-out both` }}>{isIndoorGacha ? 'エリーちゃんと、カプセルの冒険へ！' : isOni ? '煙と揺らぎの中、心を澄ませて。' : isKpal ? 'クイズに答えるたび、ガチャからKPALの体験が飛び出す！' : isMagic ? '今夜の戦闘画面は、マジックショーの舞台！' : `♪ ${styleName}ビートに合わせて回答！`}</div>
          </div>
        </div>
      )}
    </div>
    </div>
  )
}
