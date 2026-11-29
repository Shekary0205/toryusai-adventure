import type { DialogueLine } from './storyContent'
import type { PastStop } from './pastStoryProgress'

// 訪問順に依存せず、現在の侵食段階に合わせてマップを見ながら話す。
export function departmentReturnLines(stop: PastStop, won: boolean, count: number): DialogueLine[] {
  if (!won) return [
    { speaker: 'suketto', text: 'いったんここで息を整えよう。\nみんな、けがはない？' },
    { speaker: 'oni', text: `${stop.name}の方にも、まだ私たちの声は届くはずです。\n編成を確かめて、もう一度力を合わせましょう。` },
  ]
  const recovered = stop.id === 'PAST-INTERNAL' ? '出展団体を支える喜び'
    : stop.id === 'PAST-EXTERNAL' ? '仲間と音を合わせる力' : '誰かへ思いを伝える気持ち'
  const atmosphere: DialogueLine[][] = [
    [],
    [
      { speaker: 'ryu', text: 'あれ……会場の端が、紫色に暗くなってる。\nさっきまでは、こんな色じゃなかったよね？' },
      { speaker: 'ellie', text: '（あの人の思いは戻ったよ。でも、会場を覆う影は消えていないね。\nむしろ、少し広がっているみたいだよ。）' },
    ],
    [
      { speaker: 'suketto', text: 'また暗くなった……。屋台の向こうまで、影が広がってるよ。\nみんな、離れずに進もう。' },
      { speaker: 'oni', text: '思いを取り戻しても、会場の侵食は続いているようです。\n残る部門の方のもとへ急ぎましょう。' },
    ],
    [
      { speaker: 'ryu', text: '三つの思いが集まったのに……会場がこんなに真っ暗に。\nこのまま、お祭りが見えなくなっちゃうの？' },
      { speaker: 'ellie', text: '（エントランスに、大きな影が見えるよ。\nあれは……大行列ドラゴン。子どもを守っているみたいだね。）' },
      { speaker: 'oni', text: '足元にお気をつけて。皆様でエントランスへ向かいましょう。\n取り戻した思いを、あの龍にも伝えるのです。' },
    ],
  ]
  return [
    { speaker: 'suketto', text: `${stop.name}の人に、僕たちの声が届いたね。\n「${recovered}」、ちゃんと覚えておこう。` },
    ...atmosphere[Math.max(0, Math.min(3, count))],
  ]
}

export function departmentNextLines(next: PastStop): DialogueLine[] {
  const location = next.map === 'outdoor' ? '1号館屋外' : '1号館のエントランス'
  if (next.id === 'PAST-DRAGON') return [
    { speaker: 'suketto', text: '暗くて、先がよく見えないね……。\nでも大丈夫。みんな、ここにいるよ。' },
    { speaker: 'ryu', text: 'うん。大行列ドラゴンに会いに行こう。\n僕たちが、お祭りを救うために来たって伝えなくちゃ！' },
    { speaker: 'oni', text: 'この先がエントランスです。\nまずは、あの龍の話を聞いてみましょう。' },
  ]
  return [
    { speaker: 'ellie', text: `（次は${location}の${next.name}だよ。\nあっちにも、助けを待っている人がいるよ。）` },
    { speaker: 'ryu', text: '影が広がっても、取り戻した思いは消えていないよ。\n次の人にも、僕たちの声を届けよう！' },
  ]
}
