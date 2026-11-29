import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { PARTY_MEMBERS } from './partyMembers'
import { specialSummary } from './companionSpecials'
import { normalizeFormation, swapPartyMember, type PartyId } from './partyRules'
import './partyFormation.css'

interface Props {
  roster: PartyId[]
  formation?: PartyId[]
  tutorial: boolean
  onConfirm: (members: PartyId[]) => void
  onClose: () => void
}

export default function PartyFormation({ roster, formation, tutorial, onConfirm, onClose }: Props) {
  const [guided] = useState(tutorial)
  const [original] = useState(() => normalizeFormation(formation, roster))
  const [draft, setDraft] = useState(original)
  const [incoming, setIncoming] = useState<PartyId | null>(null)
  const [practiced, setPracticed] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const confirmedRef = useRef(false)
  const activeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const reserveRefs = useRef<(HTMLButtonElement | null)[]>([])
  const confirmRef = useRef<HTMLButtonElement>(null)
  const [guideId] = useState(() => roster.find(id => !normalizeFormation(formation, roster).includes(id)) ?? roster[0])
  const reserve = roster.filter(id => !draft.includes(id))
  const step = confirmed ? 4 : practiced ? 3 : incoming ? 2 : 1

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    titleRef.current?.focus()
    return () => dialog.close()
  }, [])

  const selectMember = (id: PartyId) => {
    setIncoming(id)
    setAnnouncement(`${PARTY_MEMBERS[id].name}を選択。交代する出撃メンバーを選んでください。`)
    requestAnimationFrame(() => activeRefs.current[0]?.focus())
  }
  const selectSlot = (slot: number) => {
    if (!incoming) {
      if (!guided || practiced) selectMember(draft[slot])
      return
    }
    if (draft[slot] === incoming) { setIncoming(null); return }
    const outgoing = draft[slot]
    setDraft(swapPartyMember(draft, incoming, slot, roster))
    setIncoming(null)
    setPracticed(true)
    setAnnouncement(`${PARTY_MEMBERS[incoming].name}と${PARTY_MEMBERS[outgoing].name}を交代しました。編成を確定すると、次の戦闘から反映されます。`)
    // Bring the confirmation control into view after a swap.
    requestAnimationFrame(() => confirmRef.current?.focus({ preventScroll: true }))
  }
  const confirm = () => {
    if (confirmedRef.current) return
    confirmedRef.current = true
    onConfirm(draft)
    setConfirmed(true)
    setIncoming(null)
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
  }
  const close = () => {
    // Reading the guide is enough. Skipping also discards any unconfirmed swaps.
    if (guided && !confirmedRef.current) {
      confirmedRef.current = true
      onConfirm(original)
    }
    onClose()
  }
  const memberCard = (id: PartyId, slot?: number, reserveIndex = 0) => {
    const member = PARTY_MEMBERS[id]
    const isReserve = slot === undefined
    const isTarget = !isReserve && !!incoming && incoming !== id
    const tutorialTarget = guided && !confirmed && (incoming ? isTarget : !practiced && isReserve && id === guideId)
    return <button key={id} type="button" className={`party-member ${isReserve ? 'party-member--reserve' : ''} ${incoming === id ? 'is-selected' : ''} ${isTarget ? 'is-target' : ''} ${tutorialTarget ? 'past-tutorial-target' : ''}`}
      ref={node => { if (slot !== undefined) activeRefs.current[slot] = node; else reserveRefs.current[reserveIndex] = node }}
      style={{ '--member-color': member.color } as CSSProperties}
      disabled={confirmed || guided && !practiced && !incoming && !isReserve}
      aria-pressed={incoming === id} aria-label={`${isReserve ? '控え' : `出撃${slot! + 1}`}：${member.name}${isTarget ? 'と交代' : ''}`}
      aria-description={`${member.special.name}：${specialSummary(member.special)}`}
      onClick={() => isReserve ? selectMember(id) : selectSlot(slot!)}>
      <span className="party-member-top"><span>{isReserve ? '控え' : `0${slot! + 1}`}</span><small>{member.role}</small></span>
      <img src={member.img} alt="" />
      <strong>{member.name}</strong>
      <span className="party-member-stats"><span>HP <b>{member.maxHp}</b></span><span>攻撃 <b>{member.power}</b></span></span>
      <span className="party-member-special"><b>{member.special.name}</b><span className="party-member-special-flavor">{member.special.description}</span><span>{specialSummary(member.special)}</span></span>
      <span className="party-member-action">{confirmed ? '出撃準備OK' : isTarget ? 'この仲間と交代' : incoming === id ? '選択中' : isReserve ? '選んで交代 →' : '出撃メンバー'}</span>
    </button>
  }

  return <dialog ref={dialogRef} className="party-dialog" aria-labelledby="party-title" aria-describedby="party-description"
    onCancel={event => { event.preventDefault(); close() }}>
    <div className="party-sheet">
      <header className="party-heading">
        <div><span className="party-eyebrow">{confirmed ? 'READY FOR ADVENTURE' : guided ? 'はじめてのメンバー編成' : '冒険の仲間たち'}</span>
          <h2 ref={titleRef} id="party-title" tabIndex={-1}>{confirmed ? 'この3人で、冒険へ！' : 'メンバー編成'}</h2></div>
        <button type="button" className="party-close" onClick={close} aria-label={confirmed ? 'マップへ戻る' : '変更せず閉じる'}>×</button>
      </header>
      <div className="party-content">
        <section className={`party-coach ${confirmed ? 'party-coach--done' : ''}`} aria-live="polite">
          <img src={PARTY_MEMBERS[guided ? guideId : 'ryu'].img} alt="" />
          <div>{guided && <div className="party-steps" aria-label={`チュートリアル ${Math.min(step, 3)} / 3`}>{['仲間を選ぶ', '交代する', '確定する'].map((label, i) => <span key={label} className={step > i + 1 ? 'is-done' : step === i + 1 ? 'is-current' : ''}>{step > i + 1 ? '✓' : i + 1} {label}</span>)}</div>}
            <h3>{confirmed ? '編成を確定しました' : guided && !practiced ? incoming ? '交代する出撃メンバーを選ぼう' : '今の編成のままでも進めるよ' : '準備ができたら、編成を確定しよう'}</h3>
            <p id="party-description">{confirmed ? '次の戦闘は、この3人で挑戦。控えの仲間も一緒に旅を続けます。マップの「メンバー編成」で、いつでも交代できます。'
              : incoming ? `${PARTY_MEMBERS[incoming].name}を入れる場所を、上の出撃メンバーから選んでください。選んだ位置の仲間と交代します。`
              : guided && !practiced ? `仲間が4人以上になったよ！戦闘に出られるのは3人まで。交代を試すなら、控えの「${PARTY_MEMBERS[guideId].name}」を選んでから、出撃メンバーを選ぼう。交代しなくても「変更せず進む」で続けられるよ。`
              : '仲間を選んでから、交代先を選ぼう。出撃メンバー同士なら順番も変更できます。確定するまで、元の編成は変わりません。'}</p>
            {guided && !practiced && !incoming && <button type="button" className="party-jump" onClick={() => reserveRefs.current[0]?.focus()}>控えの仲間へ ↓</button>}
          </div>
        </section>
        <section aria-labelledby="party-active-title">
          <div className="party-section-title"><h3 id="party-active-title">出撃メンバー <span>{draft.length} / 3</span></h3><p>左から順番に行動</p></div>
          <div className="party-active-grid">{draft.map((id, slot) => memberCard(id, slot))}</div>
        </section>
        {!confirmed && <section aria-labelledby="party-reserve-title">
          <div className="party-section-title"><h3 id="party-reserve-title">控えの仲間 <span>{reserve.length}人</span></h3><p>交代して、一緒に戦おう</p></div>
          <div className="party-reserve-grid">{reserve.map((id, i) => memberCard(id, undefined, i))}</div>
        </section>}
        {confirmed && <p className="party-next-note">控えの仲間も、大切な旅の仲間。挑戦するブースに合わせて、得意な力を組み合わせよう！</p>}
        <p className="party-announcement" role="status">{announcement || '回復は戦闘中のHPが残っている味方が対象（最大HPまで）。集中回復はHPの割合が最も低い1人へ、同率なら出撃順が先の仲間を優先。必殺技は共通ゲージを消費し、応援効果があれば発動後に補充します。エリーちゃんの復活効果は、気絶した仲間全員をHP満タンで復活させます。'}</p>
      </div>
      <footer className="party-footer">
        {!confirmed && <div className="party-footer-note">{incoming ? <button type="button" onClick={() => { setIncoming(null); setAnnouncement('選択を取り消しました。'); reserveRefs.current[0]?.focus() }}>選択を取り消す</button> : <span>仲間 {roster.length}人 ／ 出撃 {draft.length}人</span>}</div>}
        {!confirmed && <button type="button" className="party-cancel" onClick={close}>{guided ? '変更せず進む' : '変更せず戻る'}</button>}
        <button ref={confirmRef} type="button" className={`party-confirm ${guided && practiced && !incoming ? 'past-tutorial-target' : ''}`} onClick={confirmed ? onClose : confirm}>
          {confirmed ? 'マップへ戻る →' : 'この編成で決定 ✓'}
        </button>
      </footer>
    </div>
  </dialog>
}
