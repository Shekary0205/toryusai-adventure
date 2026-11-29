import { AWAKENING_DURATION } from './festivalAwakeningMotion.ts'

export const ENDING_SCENES = ['warning', 'rampage', 'promise', 'awakening', 'seal', 'farewell', 'return', 'applause', 'reunion', 'legend', 'end'] as const
export type EndingScene = typeof ENDING_SCENES[number]
export type EndingSound = 'utsuro-rewind' | 'utsuro-break' | 'utsuro-shatter' | 'ending-bloom' | 'ending-root' | 'ending-storm' | 'ending-impact' | 'ending-seal' | 'ending-return' | 'ending-applause'
export type EndingSpeaker = 'ryu' | 'suketto' | 'ellie' | 'host' | 'audience'
export type EndingLine = { speaker: EndingSpeaker; text: string }

export const ENDING_LEGEND = {
  title: '紫祭から藤龍祭へ',
  paragraphs: [
    'かつて、紫祭は忘却の闇に包まれた。',
    '祭りを救ったのは、藤の木のような龍だった。',
    '人々はその龍の功績を讃え、紫祭を「藤龍祭」と改めた。',
  ],
} as const

export const ENDING_DIALOGUE: Partial<Record<EndingScene, readonly EndingLine[]>> = {
  warning: [
    { speaker: 'suketto', text: 'やった……！ ウツロを倒した！\nこれで、みんなで帰れるんだよね？' },
    { speaker: 'ellie', text: '（待って……！ 残った忘却の力が、\n行き場を失って暴走しているよ！）' },
    { speaker: 'ryu', text: 'このままじゃ、帰り道まで消えてしまう！\nみんな、ぼくのそばへ！' },
  ],
  promise: [
    { speaker: 'suketto', text: 'りゅうりゅうくん、スタンプ帳が光ってる！\n集めたスタンプが、ひとつにつながって……！' },
    { speaker: 'ellie', text: '（表紙の龍……藤の花をまとった、大木の姿。\nあなたの中の力に、応えているんだね。）' },
    { speaker: 'ryu', text: 'そっか。この龍を見たとき、\nなつかしかったのは、そういうことだったんだ。' },
    { speaker: 'ryu', text: '出会ったみんなの想いを、未来へつなぐ。\n忘れさせない。ぼくが、この祭りを守る！' },
  ],
  farewell: [
    { speaker: 'ellie', text: '（ウツロの力が、藤の結界に封じられたよ。\nみんなの思い出は、もう消えないよ。）' },
    { speaker: 'ryu', text: 'ありがとう。みんながいてくれたからだよ。\nさあ、帰ろう。ぼくらの藤龍祭へ！' },
  ],
  reunion: [
    { speaker: 'host', text: '……そして、光の向こうから、見事に帰還！\nみなさま、盛大な拍手をお願いします！' },
    { speaker: 'audience', text: 'すごい！ 今の龍、本物みたいだった！\nこんなマジック、初めて！ 感動したよ！' },
    { speaker: 'suketto', text: 'ここ……魔法学園のマジックショー！？\n向こうでの大冒険が、ほんの一瞬だったんだ。' },
    { speaker: 'ellie', text: '（みんな、笑っているよ。\nこの景色を、守ることができたんだね。）' },
    { speaker: 'ryu', text: 'うん。夢じゃないよ。ほら、スタンプ帳。\nみんなと出会った記憶が、ちゃんと残ってる。' },
    { speaker: 'ryu', text: '一緒に冒険してくれて、ありがとう！\nこの祭りの思い出を、ずっと大切にしようね。' },
  ],
}

export const ENDING_TIMING: Partial<Record<EndingScene, { duration: number; cues: readonly (readonly [number, EndingSound])[]; captions: readonly (readonly [number, string, string])[] }>> = {
  rampage: { duration: 6200, cues: [[100, 'utsuro-rewind'], [2100, 'utsuro-break']], captions: [[0, '忘却が、あふれ出す。', '倒されたウツロの力が、亜空間をのみ込んでいく。'], [2700, '帰り道が、消えていく。', 'そのとき、小さな帳面に光が灯った。']] },
  awakening: { duration: AWAKENING_DURATION, cues: [], captions: [[0, 'ひとつひとつの出会いが、光になる。', 'スタンプ帳に刻まれた、祭りの記憶。'], [3100, '大地を揺らし、嵐を越えて。', '藤の花が舞い上がり、巨大な龍が天へと伸びる。'], [6800, '想いをつなぐ、藤の龍。', 'まばゆい光の中で、りゅうりゅうくんが目を覚ます。'], [12500, 'この想いで、未来を守る。', '嵐がほどけ、その力はひとつの願いへ。']] },
  seal: { duration: 9200, cues: [], captions: [[0, '忘却よ、この藤に眠れ。', '大木から伸びた藤の枝が、ウツロを包み込む。'], [4700, '封印。', '幾重もの藤の結界が、暴走する力を包み込んだ。'], [7100, '思い出は、消えない。', '亜空間に、静けさが戻る。']] },
  return: { duration: 6200, cues: [[400, 'ending-return']], captions: [[0, '光の先に、聞き慣れた声。', '「さあ、みなさま。ご注目ください！」'], [3500, 'ただいま、藤龍祭。', 'まばゆい光がほどけると、そこはマジックショーの舞台だった。']] },
  applause: { duration: 6800, cues: [[200, 'ending-applause'], [2700, 'ending-bloom']], captions: [[0, '会場いっぱいの、大喝采。', '「すごい！」「もう一度見たい！」'], [3300, 'みんなの笑顔が、ここにある。', '不思議な冒険は、最高のマジックとして迎えられた。']] },
}

export function nextEndingScene(scene: EndingScene): EndingScene {
  return ENDING_SCENES[Math.min(ENDING_SCENES.length - 1, ENDING_SCENES.indexOf(scene) + 1)]
}

// Visible playback time owns both cues and completion, including manual pause.
// Slow frames (up to 250ms) count in full so the score stays in sync below 12.5fps; longer stalls still count as 80ms.
export function createEndingClock(scene: EndingScene) {
  let elapsed = 0, previous: number | null = null, wasActive = false, cue = 0, finished = false
  const timing = ENDING_TIMING[scene]
  return { step(now: number, active: boolean) {
    if (previous !== null && active && wasActive) { const gap = Math.max(0, now - previous); elapsed += gap <= 250 ? gap : 80 }
    previous = now; wasActive = active
    const sounds: EndingSound[] = []
    while (timing && cue < timing.cues.length && elapsed >= timing.cues[cue][0]) sounds.push(timing.cues[cue++][1])
    const complete = !!timing && !finished && elapsed >= timing.duration
    if (complete) finished = true
    const caption = timing?.captions.reduce((selected, item) => elapsed >= item[0] ? item : selected, timing.captions[0])
    return { elapsed, sounds, complete, caption, progress: timing ? Math.min(1, elapsed / timing.duration) : 0 }
  } }
}
