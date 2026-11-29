import type { PastSmokeId } from './pastSmokeRules'
import type { DialogueLine } from './storyContent'

const SMOKE_CLEAR_LINES: Record<PastSmokeId, DialogueLine[]> = {
  wind: [
    { speaker: 'ryu', text: 'やった！ 風が黒煙を吹き飛ばしたよ！\nさっきまで見えなかった小径が、はっきり見える！' },
    { speaker: 'suketto', text: 'りゅうりゅうくん、いい風だったね！\n光るところを一緒に追いかけたら、煙がほどけていったよ。' },
    { speaker: 'ellie', text: '（風が通ると、空気も変わるね。\nほら、向こうの屋台の旗も揺れているよ。）' },
  ],
  pulse: [
    { speaker: 'suketto', text: '光の輪が重なったね！\nみんなでタイミングを合わせたら、黒煙がぱっと晴れたよ！' },
    { speaker: 'ryu', text: 'うん！ 最初はドキドキしたけど、\nすけっとの声を聞いていたら、だんだん調子がつかめたよ。' },
    { speaker: 'ellie', text: '（広場の向こうからも、音が聞こえてきたね。\n誰かが、お祭りの準備をしているのかな。）' },
  ],
  memory: [
    { speaker: 'ellie', text: '（うん、その順番。光が全部つながったね。\n門前の小径も、もう煙に隠れていないよ。）' },
    { speaker: 'ryu', text: '光をひとつずつたどるの、なんだか不思議だったな。\n離れていた灯がつながったら、こんなに明るくなるんだね！' },
    { speaker: 'suketto', text: '僕たちのリボンみたいだね。\nこれからも、はぐれないように一緒に進もう！' },
  ],
}

export function pastSmokeClearLines(id: PastSmokeId, clearedCount: number): DialogueLine[] {
  const nextLines: DialogueLine[] = clearedCount >= 3 ? [
    { speaker: 'ryu', text: 'やった！ 3か所の黒煙を、全部払えたよ！\nみんなの光がつながって、入り口までの道が見える！' },
    { speaker: 'suketto', text: '門のそばに、実行委員の人がいるね。\nここがどこなのか、さっそく話を聞いてみよう！' },
  ] : [
    { speaker: 'ryu', text: clearedCount === 1
      ? 'これで1か所、浄化できたね！ 残りはあと2か所。\nマップで次の黒煙を探そう！'
      : 'これで2か所目！ 黒煙はあと1か所だね。\nみんな、この調子で入り口までの道を開こう！' },
  ]
  return [...SMOKE_CLEAR_LINES[id], ...nextLines]
}
