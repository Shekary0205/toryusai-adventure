export interface DialogueLine {
  speaker: 'ryu' | 'enemy' | 'suketto' | 'ellie' | 'oni' | 'narrator' | 'student'
  emphasis?: string
  text: string
  illustration?: 'stamp-book' | 'suketto-stamping' | 'ellie-stamping' | 'pink-ribbon'
  guestId?: string // この台詞で登場する、既存ブースのゲストの立ち絵。
}

// エリーちゃんの一人称は「僕」。
// KPALの出店としてガチャを案内するが、何が出るかは事前に知らず、仲間と一緒に中身を知る。
// エリーちゃんの正体・内心・能力の限界は断定しない。
// 魔法学園での過去への移動は、光を押さえようとしたエリーちゃん自身にも予想外の出来事。
// スタンプ帳を以前から知っている設定はない。帳面については旅の中で見聞きして知る。
// 意思疎通は神通力のみ。脳内に直接届く自然な台詞を（ ）で表す。
// 敬語は使わず、「〜だよ」「〜してみてね」のような親しみやすい口調にする。
// 普段は淡々と気軽に応じ、要所の一言やはぐらかしで謎を残す。

export const STORY_TITLES: Record<string, string> = {
  A6: '最初のスタンプ', A10: 'すけっとが仲間に', C4: 'エリーちゃんとの出会い',
  B2: '学友会の鬼と室内への道', 'KPAL-INDOOR': 'ガチャから出たリボン', MAGIC: 'Magic Clubの特別授業',
}

export const INDOOR_ARRIVAL_LINES: DialogueLine[] = [
  { speaker: 'ryu', text: 'ここが室内かー！ここも賑やかだね。\n廊下の向こうから、楽しそうな声が聞こえるよ！' },
  { speaker: 'suketto', text: 'ここは1号館の2階だね。屋外とはまた違う雰囲気！\nこの階には、いろんな出展があるみたいだよ。' },
  { speaker: 'ellie', text: '（2階の206教室は、猫部だね。ステッカーやポストカードもあるそうだよ。）' },
  { speaker: 'ryu', text: '猫部！すけっと、なんだか仲良くなれそうじゃない？\n室内で最初のクイズバトルは、そこにしよう！' },
  { speaker: 'suketto', text: 'ふふ、楽しみだね。1号館2階のマップが解放されたよ。\n会場の選び方を一緒に確かめてから、出発しようね！' },
]

export const INDOOR_KPAL_INVITATION_LINES: DialogueLine[] = [
  { speaker: 'ellie', text: '（そろそろ、205教室に寄っていかない？\nKPALの「そうじゃないんだよな展」があるんだよ。）' },
  { speaker: 'ryu', text: 'そうじゃないんだよな展？ 気になる名前だね！\n室内にもKPALの出店があるんだね！' },
  { speaker: 'ellie', text: '（うん。ガチャもあるから、みんなも回してみてね。）' },
  { speaker: 'suketto', text: 'ガチャもあるんだね、楽しそう！\nじゃあ、次はみんなでKPALに寄ってみよう！' },
  { speaker: 'ryu', text: '決まり！ 1号館2階の205教室へ、出発！' },
]

export const INDOOR_GACHA_INTRO_LINES: DialogueLine[] = [
  { speaker: 'ellie', text: '（205教室へようこそ。「そうじゃないんだよな展」だよ。\nさっそくガチャを回してみてね。）' },
  { speaker: 'ryu', text: '待ってました！いろんな色のカプセルがいっぱい。\nどれが出てくるのかな？' },
  { speaker: 'ellie', text: '（僕も何が出るかは知らないんだ。開けるのが楽しみだね。\nハンドルを1回転させてみてね。）' },
  { speaker: 'ryu', text: '……カプセルの先に、道が見える？\nもしかして、この中を走っていくの！？' },
  { speaker: 'ellie', text: '（曲がる道も、一回転する道もあるよ。\n星を25個以上集めてゴールしよう。\n光の輪に合わせてジャンプボタンを押してみてね。）' },
  { speaker: 'ryu', text: 'よーし、どんな冒険になるかな！\nさっそく回してみよう！' },
]

export const SUKETTO_BATTLE_LINES: DialogueLine[] = [
  { speaker: 'ryu', text: 'いい香り！揚げたてのポテトをひとつ、お願い！' },
  { speaker: 'suketto', text: 'いらっしゃい！もりプロのすけっとだよ。\n社会福祉学科の猫なんだ。君の名前は？' },
  { speaker: 'ryu', text: '僕はりゅうりゅうくん！この子と、お祭りのスタンプを集めてるんだ。' },
  { speaker: 'suketto', text: '見せてくれる？……まだ空いているページがいっぱい。\nこれから、どんな出会いがあるんだろうね。' },
  { speaker: 'ryu', text: 'うん！すけっとと出会ったことも、ここに残したいな。' },
  { speaker: 'suketto', text: 'うれしいな。じゃあ、ポテトが揚がるまで僕とクイズで勝負しよう！' },
  { speaker: 'ryu', text: 'いいね！でも、いいにおいでお腹が鳴っちゃうかも。' },
  { speaker: 'suketto', text: 'ふふ、揚がったらすぐ出すね。それじゃあ、最初の問題！' },
]

export const SUKETTO_VICTORY_LINES: DialogueLine[] = [
  { speaker: 'suketto', text: '君の勝ち！お待たせ、揚げたてポテトをどうぞ！' },
  { speaker: 'ryu', text: 'いただきまーす！……サクサク、ほくほく！おいしい！' },
  { speaker: 'suketto', text: 'ふふ、よかった！さっきの帳面、開いてくれる？\n僕たちが出会ったしるしに、スタンプを押すね。', illustration: 'suketto-stamping' },
  { speaker: 'narrator', text: 'スタンプ帳に猫のスタンプが加わった。おいしい思い出が、またひとつ。', illustration: 'suketto-stamping' },
]

export const STORY_DIALOGUES: Record<string, DialogueLine[]> = {
  A6: [
    { speaker: 'ryu', text: 'ふう、ちょっとドキドキしたね！\n君が一緒に考えてくれて、心強かったよ。' },
    { speaker: 'ryu', text: '最初のスタンプ、うれしいなあ。\nこのページを見るたびに、カレーの香りと行列ドラゴンの笑い声を思い出しそう！' },
    { speaker: 'ryu', text: 'マップを見てみよう。まだまだ気になるお店がいっぱいだね。\n次はどんな人に会えるのかな？' },
    { speaker: 'ryu', text: 'さあ、次の出展ものぞいてみよう！\n君と一緒なら、また楽しい思い出が増えそうだよ。' },
  ],
  A10: [
    { speaker: 'suketto', text: '君たちの話を聞いて、僕もほかのお店を見たくなっちゃった。\nよかったら、一緒に行っていい？' },
    { speaker: 'ryu', text: 'もちろん！すけっとの気になるお店にも寄ろうよ。' },
    { speaker: 'suketto', text: 'ありがとう！君たちと回るの、楽しみだな。' },
    { speaker: 'ryu', text: 'ポテトを食べに来て、友達までできちゃった！\nさあ、一緒に行こう、すけっと！' },
    { speaker: 'narrator', text: 'すけっとが仲間になった！次のバトルから一緒に戦ってくれる。\nさらにスタンプを集めていこう。' },
  ],
  C4: [
    { speaker: 'ellie', text: '（表紙に木が描いてあるんだね。花も、きれいだね。）' },
    { speaker: 'ryu', text: 'うん！行列ドラゴンにもらったんだ。\nこれから、もっとスタンプを増やしていきたいな。' },
    { speaker: 'ellie', text: '（そうなんだ。……僕も、少し一緒に回ろうかな。）' },
    { speaker: 'suketto', text: 'いいね。一緒に行こう！エリーちゃんは、どこを見てみたい？' },
    { speaker: 'ellie', text: '（歩きながら決めるよ。まだ見ていないお店もあるしね。）' },
    { speaker: 'ryu', text: 'じゃあ、気になるところがあったら教えてね。よろしく、エリーちゃん！' },
    { speaker: 'narrator', text: 'エリーちゃんが仲間になった！\n屋外の通常スタンプを計8個集めて、学友会へ向かおう。' },
  ],
  B2: [
    { speaker: 'oni', text: '素晴らしいお手合わせを、ありがとうございました。どうぞ、室内の出展も心ゆくまでお楽しみください。' },
    { speaker: 'suketto', text: 'それじゃあ、進んでみよう。\n僕も一緒だよ。室内では、どんな人に会えるかな？' },
    { speaker: 'ellie', text: '（205教室のKPALにも、あとで寄ろうね。ガチャが待っているよ。）' },
    { speaker: 'oni', text: 'ガチャもございますね。どうぞ、室内でもお楽しみください。' },
    { speaker: 'ellie', text: '（ガチャは、回してからのお楽しみだよ。）' },
    { speaker: 'ryu', text: '気になる出展がいっぱいだね！\nさあ、みんなで室内へ行ってみよう！' },
    { speaker: 'narrator', text: '室内への道が開いた！\n鬼に見送られ、一行は1号館の扉をくぐる。' },
  ],
  'KPAL-INDOOR': [
    { speaker: 'ryu', text: 'ガチャを回したら、カプセルがびゅーん！\nガチャの中で、ひとつ冒険しちゃったね！' },
    { speaker: 'suketto', text: '星もお花も、すごい速さで通り過ぎたね！\n見て、カプセルの中にきれいなリボンが入っているよ。' },
    { speaker: 'ellie', text: '（リボンが入っていたんだね。きれいな色だね。）', illustration: 'pink-ribbon' },
    { speaker: 'suketto', text: '片方は君に。もう片方は僕が持っておくよ。これで、はぐれても大丈夫だね！', illustration: 'pink-ribbon' },
    { speaker: 'ellie', text: '（ほどけないように、結んでおこうか。）', illustration: 'pink-ribbon' },
    { speaker: 'ryu', text: 'うん、お願い。ガチャの冒険の記念になったね！', illustration: 'pink-ribbon' },
    { speaker: 'ellie', text: '（いいものが出たね。）', illustration: 'pink-ribbon' },
    { speaker: 'suketto', text: '大切に持っていこう。次は、どのお店に寄ってみようか？' },
  ],
  MAGIC: [
    { speaker: 'ryu', text: 'やった、煙が止まった！\nみんな、大丈夫？ けがしてない？' },
    { speaker: 'oni', text: 'はい、こちらはみんな無事です。\n後ろの席の方も、ちゃんと結界の中に入れましたよ。' },
    { speaker: 'student', text: '助けてくれて、ありがとう……！ こんな魔法、演目にはなかったのに。' },
    { speaker: 'ellie', text: '（パンフレットの光が、まだ揺れてるね。\n僕の力で、少し落ち着かせてみるよ。）' },
    { speaker: 'ryu', text: 'わっ、光がどんどん大きく……！\n向こうから、お祭りの音がする！ エリーちゃん、何が起きてるの！？' },
    { speaker: 'ellie', text: '（えっ……？ 光を押さえようとしただけなのに。\n待って、こんなことになるなんて……！）' },
    { speaker: 'suketto', text: 'あれ？ 足が床から離れて……僕たち、浮いてる！\nみんな、リボンを離さないで！' },
    { speaker: 'ryu', text: 'うわっ、光に引っ張られる……！\nみんな、手を離さないで！' },
  ],
}
