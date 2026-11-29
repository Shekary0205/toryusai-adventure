export type UtsuroBattleLine = { speaker: 'ryu' | 'suketto' | 'ellie' | 'oni' | 'dragon'; text: string }
export type UtsuroSupportKind = 'oni' | 'dragon'
export type UtsuroStoryId = 'struggle' | 'oni-arrival' | 'dragon-arrival'
export interface UtsuroStoryScene {
  id: UtsuroStoryId
  turn: number
  title: string
  lines: readonly UtsuroBattleLine[]
  support?: UtsuroSupportKind
}

export const UTSURO_STORY_SCENES: readonly UtsuroStoryScene[] = [
  { id: 'struggle', turn: 3, title: '3ターン目 · 押し寄せる影', lines: [
    { speaker: 'ryu', text: 'くっ……押し返しても、また影が！\nこれじゃ、近づくだけでも精いっぱいだ……！' },
    { speaker: 'suketto', text: '息をつく暇もないよ……。\nでも、ここでみんなの思い出を渡せない！' },
    { speaker: 'ellie', text: '（忘却の力が、途切れない……。\n離れないでね。互いの声を、つなごう。）' },
    { speaker: 'ryu', text: 'うん……まだ、終わらせない！\n一問ずつ、みんなの記憶を取り戻すんだ！' },
  ] },
  { id: 'oni-arrival', turn: 4, title: '4ターン目 · 墨煙の援軍', support: 'oni', lines: [
    { speaker: 'oni', text: 'お待たせしました。学友会の鬼、参上です。\n皆さんだけに、背負わせはしません。' },
    { speaker: 'ryu', text: '学友会の鬼さん！ 来てくれたんだ！\nあの影を突破する力を、貸して！' },
    { speaker: 'oni', text: 'もちろんです。祭りを守るのが私の役目。\n皆さんの一撃に、追撃を重ねましょう。' },
    { speaker: 'oni', text: '積み重ねた想いは、消させません。\n墨煙よ、ウツロを打ち払え！' },
  ] },
  { id: 'dragon-arrival', turn: 6, title: '6ターン目 · 龍の援軍', support: 'dragon', lines: [
    { speaker: 'dragon', text: 'ほっほっほ……よく持ちこたえましたね。\n今度は、私が道を切り開きましょう！' },
    { speaker: 'suketto', text: '大行列ドラゴンさん！\nこの炎の気配……なんて頼もしいんだ！' },
    { speaker: 'dragon', text: '皆さんとつないだ祭りの灯です。\n忘却の影などに、消させはしません！' },
    { speaker: 'ryu', text: 'ありがとう！ みんな、力を合わせよう！\nドラゴンさん、その炎で道を開いて！' },
    { speaker: 'dragon', text: '承知しました。さあ、ご覧あれ！\n未来を照らす、龍炎のいぶき！' },
  ] },
]

// A turn is one quiz answer plus Utsuro's response. Free specials and support
// attacks never move this schedule forward or repeat an already-seen scene.
export function utsuroStoryAtTurn(turn: number, seen: ReadonlySet<UtsuroStoryId>) {
  return UTSURO_STORY_SCENES.find(scene => scene.turn === turn && !seen.has(scene.id)) ?? null
}

export const UTSURO_SUPPORT = {
  oni: { name: '墨煙・守り手の追撃', damage: 48, impactMs: 1700, durationMs: 3500 },
  dragon: { name: '龍炎・未来を照らすいぶき', damage: 72, impactMs: 2100, durationMs: 4400 },
} as const

export type UtsuroSupportEvent = { id: number; kind: UtsuroSupportKind }

export function resolveUtsuroSupport(hp: number, kind: UtsuroSupportKind) {
  const damage = Math.min(Math.max(0, hp), UTSURO_SUPPORT[kind].damage)
  return { hp: Math.max(0, hp - damage), damage }
}
