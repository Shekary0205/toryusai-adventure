// Authored visual positions for automatic playback. Ambient motion and music
// continue through the silent pause before the letter arrives.
// 「倒した……？」を受け止める間。反撃・被弾・落下・亜空間入りを一緒に遅らせる。
export const UTSURO_COUNTERATTACK_DELAY = 3
export const UTSURO_FALL_IMPACT = 2.1 + UTSURO_COUNTERATTACK_DELAY
export const SUBSPACE_START = 6 + UTSURO_COUNTERATTACK_DELAY
export const SUBSPACE_DURATION = 91
export const SUBSPACE_END = SUBSPACE_START + SUBSPACE_DURATION
export const SUBSPACE_CHAPTERS = [
  { at: 0, id: 'fall', label: '崩れゆく時空' },
  { at: 7, id: 'void', label: '無の底' },
  { at: 23, id: 'call', label: '時を越える声' },
  { at: 29, id: 'support', label: '紫祭の灯' },
  { at: 45, id: 'memories', label: '出会いは消えない' },
  { at: 63, id: 'rise', label: 'もう一度、立ち上がれ' },
  { at: 75, id: 'confront', label: '忘却との対峙' },
  { at: 86, id: 'ready', label: 'つないだ記憶と、ともに' },
] as const
export type SubspacePhase = typeof SUBSPACE_CHAPTERS[number]['id']
export type SubspaceSpeaker = 'narrator' | 'ryu' | 'suketto' | 'ellie' | 'headquarters' | 'internal' | 'external' | 'publicity' | 'committee' | 'all'
export const SUBSPACE_COMMITTEE_ENTRANCES = [32.3, 35.3, 38.3, 41.3] as const
export const SUBSPACE_LINES: { at: number; speaker: SubspaceSpeaker; text: string }[] = [
  { at: 0, speaker: 'ryu', text: 'みんなっ……！ 手を、離さないで！！' },
  { at: 3.5, speaker: 'narrator', text: '光も、音も、時の流れさえも。\nすべてが、遠ざかっていく。' },
  { at: 7, speaker: 'suketto', text: 'ここ……どこ……？\n体が、動かない……。' },
  { at: 12, speaker: 'ellie', text: '（声が……届かない。\n僕の記憶まで、ほどけて……。）' },
  { at: 17, speaker: 'ryu', text: 'だめだ……目を、開けてなきゃ……。\nみんなと……帰る、んだ……。' },
  { at: 21, speaker: 'narrator', text: '意識が、闇に沈む。' },
  { at: 23, speaker: 'committee', text: '――聞こえるか。\nまだ、終わりじゃない！' },
  { at: 26, speaker: 'suketto', text: 'この声……紫祭の、みんな……？' },
  { at: 32.3, speaker: 'headquarters', text: '君たちは、ひとりじゃない！\nここでつないだ想いを、信じて！' },
  { at: 35.3, speaker: 'internal', text: '何度だって、みんなで立て直してきた。\nだから君たちも、もう一度！' },
  { at: 38.3, speaker: 'external', text: '帰る場所は、ちゃんとある！\n未来の祭りが、君たちを待ってるぞ！' },
  { at: 41.3, speaker: 'publicity', text: '思い出して！ 出会った顔を、その声を！\n君たちがつないできた、全部を！' },
  { at: 45, speaker: 'ryu', text: '……そうだ。屋台で、教室で。\nぼくらを待っていてくれた、みんな……！' },
  { at: 50, speaker: 'suketto', text: '勝負して、笑って、スタンプをもらって。\n相手だったみんなも、大切な思い出だ！' },
  { at: 55, speaker: 'ellie', text: '（感じるよ。あの日の声も、あの笑顔も。\nまだ、僕たちの中に残っている……！）' },
  { at: 59, speaker: 'ryu', text: '忘れてなんか、いない。\nぼくらは、こんなにたくさんの縁をつないだんだ！' },
  { at: 63, speaker: 'committee', text: '立ち上がれ！ その先へ！\n過去も、未来も――つないでいけ！！' },
  { at: 67, speaker: 'suketto', text: 'うん……まだ終われない！\nみんなで、帰るんだから！' },
  { at: 71, speaker: 'ellie', text: '（残っている記憶を、ひとつの力に。\n今なら、みんなと響かせられるよ！）' },
  { at: 75, speaker: 'narrator', text: '闇の向こうに、忘却の影が立つ。\nけれど、もう、目をそらさない。' },
  { at: 80, speaker: 'ryu', text: 'ウツロ！ この思い出は、渡さない！\nみんなの祭りを、未来へつなぐんだ！' },
  { at: 86, speaker: 'all', text: 'いこう。みんなの記憶と、一緒に！' },
]
export function subspaceFrame(time: number) {
  const t = Math.max(0, Math.min(SUBSPACE_DURATION, Number.isFinite(time) ? time : 0))
  let chapter = 0, line = 0
  while (chapter + 1 < SUBSPACE_CHAPTERS.length && t >= SUBSPACE_CHAPTERS[chapter + 1].at) chapter++
  while (line + 1 < SUBSPACE_LINES.length && t >= SUBSPACE_LINES[line + 1].at) line++
  return { time: t, phase: SUBSPACE_CHAPTERS[chapter].id, chapter, line, age: t - SUBSPACE_CHAPTERS[chapter].at, ended: t >= SUBSPACE_DURATION }
}
export function nextSubspaceBeat(time: number) {
  return SUBSPACE_LINES.find(line => line.at > time + .001)?.at ?? SUBSPACE_DURATION
}
