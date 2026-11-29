import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { PARTY_MEMBERS } from './partyMembers'
import type { PartyId } from './partyRules'

type RecruitId = Exclude<PartyId, 'ryu'>
const RECRUITMENT_COPY: Partial<Record<RecruitId, { title: string; quote: string; party: PartyId[] }>> = {
  A10: { title: 'もりプロの頼れる助っ人', quote: '助っ人なら任せて！これからよろしくね。', party: ['ryu'] },
  C4: { title: 'KPALの不思議な仲間', quote: '不思議な力で、みんなの冒険を支えるよ。', party: ['ryu', 'A10'] },
  'PAST-ONI': { title: '祭りの記憶を守る仲間', quote: '私も、ともに参りましょう。', party: ['ryu', 'A10', 'C4'] },
  INFO: { title: '211教室のひらめきエンジニア', quote: '仲間との接続、完了！一緒にわくわくを作ろう！', party: ['ryu', 'A10', 'C4'] },
}

/** The native modal keeps the map inert while the new companion is welcomed. */
export default function CompanionRecruitment({ companionId = 'A10', party, onContinue }: { companionId?: RecruitId; party?: readonly PartyId[]; onContinue: () => void }) {
  const member = PARTY_MEMBERS[companionId]
  const copy = RECRUITMENT_COPY[companionId] ?? {
    title: 'ブースで出会った新しい仲間', quote: 'これからは、力を合わせて冒険しよう！', party: ['ryu' as const],
  }
  const welcomingParty = [...new Set(party ?? copy.party)].filter(id => id !== companionId).slice(0, 3)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    dialog.focus({ preventScroll: true })
    // A tap / held Enter used to finish the dialogue must not dismiss the reveal.
    const timer = setTimeout(() => setReady(true), reducedMotion ? 150 : 1400)
    return () => {
      clearTimeout(timer)
      clearTimeout(exitTimer.current)
      dialog.close()
    }
  }, [reducedMotion])

  useEffect(() => {
    if (ready) continueRef.current?.focus({ preventScroll: true })
  }, [ready])

  const continueAdventure = () => {
    if (!ready || closing.current) return
    closing.current = true
    setLeaving(true)
    exitTimer.current = setTimeout(onContinue, reducedMotion ? 0 : 280)
  }

  return <dialog ref={dialogRef} className="suketto-recruitment" data-leaving={leaving} tabIndex={-1}
    aria-labelledby="suketto-recruitment-title" aria-describedby="suketto-recruitment-description"
    onCancel={event => { event.preventDefault(); continueAdventure() }}
    onKeyDown={event => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault() }}>
    <div className="recruitment-atmosphere" aria-hidden="true">
      <div className="recruitment-rays" />
      {Array.from({ length: 24 }, (_, index) => <i key={index} className="recruitment-confetti" style={{
        '--piece-x': `${(index * 43 + 7) % 100}%`,
        '--piece-delay': `${(index % 8) * .12}s`,
        '--piece-drift': `${(index % 2 ? 1 : -1) * (24 + index % 5 * 16)}px`,
        '--piece-color': ['#ffe2a0', '#f29cae', '#a9d8bb', '#fff4dc'][index % 4],
      } as CSSProperties} />)}
    </div>

    <div className="recruitment-scene">
      <p className="recruitment-eyebrow"><span aria-hidden="true">✦</span> 新しい仲間 <span aria-hidden="true">✦</span></p>
      <div className="recruitment-portrait">
        <div className="recruitment-halo" aria-hidden="true" />
        <div className="recruitment-orbit" aria-hidden="true"><span>✦</span><span>✦</span><span>✧</span></div>
        <img className="recruitment-suketto" src={member.img} alt={member.name} draggable={false} />
        <span className="recruitment-nameplate" aria-hidden="true">{copy.title}</span>
      </div>
      <div className="recruitment-copy">
        <h1 id="suketto-recruitment-title"><span>{member.name}</span>が<br />仲間になった！</h1>
        <p className="recruitment-quote">「{copy.quote}」</p>
        <p id="suketto-recruitment-description">{welcomingParty.length >= 3 ? 'メンバー編成で、出撃する仲間を選べるよ！' : '次のバトルから、一緒に戦ってくれる！'}</p>
      </div>
      <div className="recruitment-party" aria-label={`仲間：${[...welcomingParty.map(id => PARTY_MEMBERS[id].name), member.name].join('、')}`}>
        <>{welcomingParty.map(id => <img key={id} src={PARTY_MEMBERS[id].img} alt={PARTY_MEMBERS[id].name} />)}</>
        <span className="recruitment-party-link" aria-hidden="true">··· ✦ ···</span>
        <span className="recruitment-party-new"><img src={member.img} alt={member.name} /><small>NEW</small></span>
        <span className="recruitment-party-caption">冒険は、もっとにぎやかに。</span>
      </div>
      <button ref={continueRef} type="button" className="recruitment-continue" disabled={!ready || leaving} onClick={continueAdventure}>
        一緒に冒険へ！ <span aria-hidden="true">→</span>
      </button>
    </div>
  </dialog>
}
