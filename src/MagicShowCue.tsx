import type { CSSProperties } from 'react'

export type MagicCueKind = 'opening' | 'cards' | 'deal' | 'stars' | 'hat'

// Stage props are decorative; the timed scene owns input and progression.
export default function MagicShowCue({ kind }: { kind: MagicCueKind }) {
  const cards = kind === 'cards' || kind === 'deal'
  const stars = kind === 'stars' || kind === 'hat'
  return <div className="magic-cue" data-cue={kind} aria-hidden="true">
    <div className="magic-cue-halo" /><div className="magic-cue-ring" />
    {Array.from({ length: 18 }, (_, i) => <span key={i} className="magic-cue-spark" style={{
      '--spark-angle': `${i * 20}deg`, '--spark-radius': `${85 + i % 4 * 24}px`, '--spark-delay': `${i % 6 * 90}ms`,
    } as CSSProperties}>{i % 3 ? '✦' : '✧'}</span>)}
    {kind === 'opening' && <><div className="magic-opening-drape magic-opening-drape-left" /><div className="magic-opening-drape magic-opening-drape-right" /><div className="magic-cue-copy"><small>今宵だけの、不思議な舞台。</small><strong>SHOWTIME!</strong><span>マジックショー、開幕！</span></div></>}
    {cards && <><div className="magic-cue-cards">{['♠', '★', '☾'].map((symbol, i) => <span key={symbol} style={{ '--card-i': i, '--fan-rotation': `${(i - 1) * 18}deg`, '--fan-x': `${(i - 1) * 70}px` } as CSSProperties}><i>{symbol}</i><small>MAGIC</small></span>)}</div><div className="magic-cue-caption"><small>ACT 01</small><strong>{kind === 'deal' ? '３枚のカードに、ご注目。' : 'カードマジックへ。'}</strong></div></>}
    {stars && <><div className="magic-cue-star-orbit">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ '--star-i': i, '--star-x': `${(i % 5 - 2) * 48}px`, '--star-y': `${-35 - i % 3 * 48}px` } as CSSProperties}>★</span>)}</div><div className="magic-cue-hat"><div className="magic-hat-crown"><i /></div><div className="magic-hat-brim" /></div><div className="magic-cue-caption"><small>{kind === 'stars' ? 'ACT 02' : 'さあ、次はあなたの出番。'}</small><strong>{kind === 'stars' ? '星降るシルクハット' : '空っぽの帽子に、星の魔法。'}</strong></div></>}
  </div>
}
