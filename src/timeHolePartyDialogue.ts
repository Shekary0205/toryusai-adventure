// Advance with flight time, so pausing also pauses the conversation.
const LINE_SECONDS = 5.2
const START_DELAY = .8
export const TIME_HOLE_PARTY_LINES = [
  { speaker: 'ryu', text: 'みんな、つかまって！\nこの先に、ウツロがいるんだね。' },
  { speaker: 'suketto', text: '祭りの記憶を食べる、忘却の影……。\nみんなで準備した思い出まで、消しちゃうなんて。' },
  { speaker: 'ellie', text: '（看板の文字や、企画の記憶が薄れる。\nそれが、ウツロに奪われている兆しだよ。）' },
  { speaker: 'ryu', text: '笑ってくれた顔も、手伝ってくれたことも。\nなかったことになんて、させないよ！' },
  { speaker: 'suketto', text: 'スタンプ帳にも、出会いが残ってる。\n一人で思い出せなくても、僕たちで確かめ合おう。' },
  { speaker: 'ellie', text: '（僕にできるのは、残る記憶を響かせることだよ。\n失われたものを、作り直すことはできないんだ。）' },
  { speaker: 'ryu', text: 'だったら、まだ残っている声を守ろう。\nこの手紙も、必ず未来へ届けるんだ！' },
  { speaker: 'suketto', text: '……エリーちゃん、そのつかまり方で大丈夫？\n僕は両手でつかまってても、どきどきするよ。' },
  { speaker: 'ellie', text: '（うん。こっちは見晴らしがいいからね。\nすけっとは、前を見ていてね。）' },
  { speaker: 'suketto', text: 'う、うん！ 前にも影が来てる！\nりゅうりゅうくん、力を合わせて進もう！' },
  { speaker: 'ryu', text: 'ウツロを倒して、みんなで帰ろう！\n過去の祭りも、未来の祭りも、つなぐんだ！' },
] as const

export function timeHolePartyLineAt(elapsed: number) {
  const index = Math.floor((elapsed - START_DELAY) / LINE_SECONDS)
  if (!Number.isFinite(index) || index < 0 || index >= TIME_HOLE_PARTY_LINES.length) return null
  return { ...TIME_HOLE_PARTY_LINES[index], index }
}

export type TimeHoleStory = 'afterBoss' | 'utsuro'
const STORY_LINES = {
  afterBoss: [
    { speaker: 'suketto', text: 'やった……！ 道が開いたよ！\nみんな、無事？' },
    { speaker: 'ellie', text: '（うん。でも、新しい影が来るよ。\n波打つ翼と、弾を広げる敵に気をつけてね！）' },
    { speaker: 'ryu', text: '空間が裂けてる……光る隙間をくぐろう！\n祭りの思い出を、これ以上奪わせない！' },
    { speaker: 'suketto', text: 'しっかりつかまってるよ！ あと少しだ！\n縁を集めて時空砲で道を開こう。ウツロのところへ！' },
  ],
  utsuro: [
    { speaker: 'ellie', text: '（あの影……ウツロだよ。\nみんな、記憶を強くつなぎとめてね。）' },
    { speaker: 'utsuro', text: '・・・' },
    { speaker: 'suketto', text: 'あれ……？ 僕たち、何を準備してたんだっけ。\nさっきまで、はっきり覚えてたのに……！' },
    { speaker: 'ryu', text: 'すけっと！ みんなで祭りの準備をしたんだよ！\n飾りを作って、声をかけ合って……！' },
    { speaker: 'utsuro', text: '・・・' },
    { speaker: 'ellie', text: '（看板の文字が消えていく……。\n何も言わずに、今も記憶を奪っているよ。）' },
    { speaker: 'suketto', text: 'そうだ……みんなと、一緒に。\n名前が出てこなくても、あの嬉しさは覚えてる！' },
    { speaker: 'ryu', text: 'ウツロ、これ以上は奪わせない！\nみんなの思い出を守るんだ。いくよ！' },
  ],
} as const
export const timeHoleStoryDuration = (story: TimeHoleStory) => START_DELAY + STORY_LINES[story].length * LINE_SECONDS
export function timeHoleStoryLineAt(story: TimeHoleStory, elapsed: number) {
  const index = Math.floor((elapsed - START_DELAY) / LINE_SECONDS)
  const lines = STORY_LINES[story]
  if (!Number.isFinite(index) || index < 0 || index >= lines.length) return null
  return { ...lines[index], index }
}

export const UTSURO_ENTRANCE_SECONDS = 4
export const UTSURO_LINE_COUNT = STORY_LINES.utsuro.length
export const utsuroLineAt = (index: number) => STORY_LINES.utsuro[index]
