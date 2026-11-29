import { useEffect, useRef, useState } from 'react'
import SummonSprite from './SummonSprite'
import { SUMMON_NAMES, type SummonKind } from './pastTakoRules'
import oniImage from './assets/gakuyukai-oni-hd.png'

type Cue = 'call' | 'ink' | 'arrive' | 'leave' | 'ready'

// 舞台・HP・回答欄を残したまま、その場で二人の役者を交代させる。
export default function TakoEncounter({ kind, round, returning, getBeat, onDone, onSound }: {
  kind: SummonKind; round: number; returning: boolean; getBeat: () => number; onDone: () => void; onSound: () => void
}) {
  const [cue, setCue] = useState<Cue>('call')
  const callbacks = useRef({ onDone, onSound })
  callbacks.current = { onDone, onSound }
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeline: [number, Cue][] = returning
      ? [[650, 'ink'], [1150, 'arrive'], [2100, 'ready']]
      : [[700, 'ink'], [1350, 'arrive'], [2650, 'leave'], [4650, 'ready']]
    const timers = timeline.map(([delay, next]) => setTimeout(() => {
      setCue(next)
      if (next === 'arrive') callbacks.current.onSound()
    }, reduced ? delay * .55 : delay))
    timers.push(setTimeout(() => callbacks.current.onDone(), reduced ? 2900 : returning ? 3300 : 5900))
    return () => timers.forEach(clearTimeout)
  }, [returning])
  const name = SUMMON_NAMES[kind]
  const finale = returning && kind === 'tako'
  const title = returning ? finale ? '勝負は、まだ終わらない' : '鬼が再び構える' : cue === 'leave' || cue === 'ready'
    ? `${name}が立ちはだかる！`
    : `${['', '一', '二', '三'][round]}の召喚 · ${name}`
  const line = returning
    ? finale ? cue === 'ready' ? '学友会の鬼「タコさんも退けましたか。ですが、私との勝負はまだ終わっておりません。」' : '霧が晴れ、鬼が再び一行の前に立つ。'
      : cue === 'ready' ? kind === 'dog' ? '学友会の鬼「速さにも対応できるのですね。では、私の攻めも受けていただきます。」' : '学友会の鬼「空からの攻めも越えましたか。私も、さらに踏み込みましょう。」' : `${name}が退き、墨の向こうから鬼が戻ってくる。`
    : cue === 'call' || cue === 'ink' ? kind === 'dog' ? '学友会の鬼「その勢い、受け止めてみせましょう。犬さん！」' : kind === 'bird' ? '学友会の鬼「では、攻め方を変えましょう。鳥さん、参りなさい！」' : '学友会の鬼「……この力も、越えてみせますか。タコさん！」'
      : cue === 'arrive' ? kind === 'dog' ? '鋭い鳴き声とともに、学友会の犬が駆け込んできた！' : kind === 'bird' ? '羽音が響き、学友会の鳥が頭上へ舞い上がる！' : '墨を押し広げ、巨大なタコがせり上がる！'
        : cue === 'leave' ? kind === 'dog' ? 'りゅうりゅうくん「鬼さんが消えた！？ みんな、前を見て！」' : 'りゅうりゅうくん「また姿が消えた……！ でも、ここは突破するよ！」'
          : kind === 'tako' ? 'エリーちゃん「（大きいね……。みんな、足の動きをよく見て。）」' : kind === 'dog' ? 'すけっと「速い……！ 動きをよく見て、迎え撃とう！」' : 'すけっと「上から来るよ！ みんな、気をつけて！」'
  return <div className="tako-handoff" data-cue={cue} data-kind={kind} data-round={round} data-returning={returning}>
    <div className="tako-handoff-burst" aria-hidden="true" />
    <div className="tako-handoff-portal" aria-hidden="true"><i /><i /><i /></div>
    <div className="tako-handoff-actor tako-handoff-oni"><img src={oniImage} alt="学友会の鬼" /></div>
    {!finale && <div className="tako-handoff-actor tako-handoff-tako"><SummonSprite kind={kind} getBeat={getBeat} /></div>}
    <div className="tako-handoff-copy" role="status" aria-live="polite" aria-atomic="true">
      <strong>{title}</strong><p>{line}</p>
    </div>
    <button type="button" className="tako-handoff-skip" onClick={onDone}>演出をスキップ</button>
  </div>
}
