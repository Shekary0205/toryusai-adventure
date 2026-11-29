import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import oniImg from './assets/gakuyukai-oni-hd.png'
import { ONI_MOTIONS, oniMotionEffect, type OniAssemblySession, type OniEffects, type OniMotionId } from './oniAssemblyRules'

export type OniAssemblySound = 'oni-gavel' | 'oni-paper' | 'oni-pass' | 'oni-reject'
type AssemblyStage = 'opening' | 'choose' | 'quiz' | 'counting' | 'result' | 'closing'

export default function OniAssembly({ session, effects, onClose, onSound }: {
  session: OniAssemblySession
  effects: OniEffects
  onClose: (passed: OniMotionId | null) => void
  onSound?: (sound: OniAssemblySound) => void
}) {
  const [stage, setStage] = useState<AssemblyStage>('opening')
  const [motion, setMotion] = useState<OniMotionId | null>(null)
  const [answer, setAnswer] = useState<string | null>(null)
  const submitted = useRef(false)
  const closed = useRef(false)
  const dialog = useRef<HTMLElement | null>(null)
  const title = useRef<HTMLHeadingElement | null>(null)
  const body = useRef<HTMLDivElement | null>(null)
  const viewport = useRef<HTMLDivElement | null>(null)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const passed = answer === session.quiz.answer
  // The battle rerenders on every beat. Keep stage timers independent of its callbacks.
  const callbacks = useRef({ onClose, onSound })
  useLayoutEffect(() => { callbacks.current = { onClose, onSound } }, [onClose, onSound])
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let sound: ReturnType<typeof setTimeout> | undefined
    if (stage === 'opening') {
      sound = setTimeout(() => callbacks.current.onSound?.('oni-gavel'), reducedMotion ? 0 : 320)
      timer = setTimeout(() => setStage('choose'), reducedMotion ? 180 : 1800)
    } else if (stage === 'counting') {
      timer = setTimeout(() => {
        callbacks.current.onSound?.(passed ? 'oni-pass' : 'oni-reject')
        setStage('result')
      }, reducedMotion ? 120 : 650)
    } else if (stage === 'closing') {
      timer = setTimeout(() => callbacks.current.onClose(passed ? motion : null), reducedMotion ? 180 : 1100)
    }
    return () => { clearTimeout(timer); clearTimeout(sound) }
  }, [stage, reducedMotion, passed, motion])

  useLayoutEffect(() => {
    const target = stage === 'opening' || stage === 'closing' ? dialog.current : title.current
    target?.focus({ preventScroll: true })
    if (dialog.current) dialog.current.scrollTop = 0
  }, [stage])

  // Resize the same sheet between agenda, ballot and decision, including wrapped mobile text.
  useLayoutEffect(() => {
    const content = body.current, frame = viewport.current
    if (!content || !frame) return
    const measure = () => { frame.style.height = `${content.offsetHeight}px` }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [stage])

  return <section ref={dialog} tabIndex={-1} className="oni-assembly" data-stage={stage} role="dialog" aria-modal="true" aria-labelledby="oni-assembly-title" aria-describedby="oni-assembly-instructions"
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      const first = buttons[0], last = buttons[buttons.length - 1]
      if (!first) { event.preventDefault(); return }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === title.current || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }}>
    <div className="oni-assembly-backdrop" aria-hidden="true" />
    {stage === 'opening' ? <div className="oni-assembly-call">
      <span className="oni-call-round">学友会議長より · 第{session.round === 1 ? '壱' : '弐'}回</span>
      <svg className="oni-call-gavel" viewBox="0 0 120 90" fill="none" aria-hidden="true">
        <g className="oni-gavel-head" fill="currentColor"><rect x="53" y="13" width="35" height="23" rx="3" transform="rotate(-30 70 25)" /><path d="m64 32 8 5-24 36-8-5z" /></g>
        <path d="M29 79h62M38 73h44" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        <circle className="oni-gavel-ring" cx="60" cy="73" r="24" stroke="currentColor" />
      </svg>
      <p className="oni-call-preface">しばし、勝負の手をお止めください。</p>
      <h2 id="oni-assembly-title">臨時学生総会</h2>
      <p id="oni-assembly-instructions" className="oni-call-line">「ただいまより、開会いたします。」</p>
      <span className="oni-call-rule" aria-hidden="true" />
    </div> : <div className="oni-assembly-paper" data-stage={stage} inert={stage === 'closing'}>
      <header className="oni-assembly-header">
        <img src={oniImg} alt="議長・学友会の鬼" />
        <div><p>学友会議長より · 第{session.round === 1 ? '壱' : '弐'}回</p><h2 ref={title} tabIndex={-1} id="oni-assembly-title" aria-label={`臨時学生総会 · ${stage === 'choose' ? '議案を選択' : stage === 'quiz' ? 'クイズで採決' : stage === 'counting' ? '議案を確認中' : passed ? '可決' : '否決'}`}>臨時学生総会</h2></div>
      </header>
      <ol className="oni-assembly-steps" aria-label="総会の進行">{['議案を提出', 'クイズで採決', '決議'].map((label, index) => {
        const current = stage === 'choose' ? 0 : stage === 'quiz' || stage === 'counting' ? 1 : 2
        return <li key={label} aria-current={index === current ? 'step' : undefined} data-done={index < current}><span>0{index + 1}</span>{label}</li>
      })}</ol>
      <div ref={viewport} className="oni-assembly-viewport"><div ref={body} key={stage === 'counting' ? 'quiz' : stage === 'closing' ? 'result' : stage} className="oni-assembly-body">
      <p className="oni-assembly-agenda"><span>本日の議題</span>{session.agenda.title}</p>
      {stage === 'choose' ? <>
        <p className="oni-chair-line">「{session.agenda.chair}」</p>
        <p id="oni-assembly-instructions" className="oni-assembly-instructions">議案を1つ選択 → 議長のクイズに正解で可決。<br />時間制限はございません。どうぞ、ごゆっくり。</p>
        <div className="oni-motion-grid">
          {session.motions.map((id, index) => <button key={id} className="oni-motion" onClick={() => {
            if (motion) return
            setMotion(id); setStage('quiz')
            onSound?.('oni-paper')
          }}>
            <span className="oni-motion-number">第{['一', '二', '三', '四'][index]}号議案</span>
            <strong>{ONI_MOTIONS[id].title}</strong>
            <span className="oni-motion-flavor">{session.agenda.motions[id]}</span>
            <span className="oni-motion-effect">{oniMotionEffect(id, effects)}</span>
          </button>)}
        </div>
      </> : <>
        <p className="oni-selected-motion">提出議案 <strong>{ONI_MOTIONS[motion!].label}</strong></p>
        {stage === 'quiz' || stage === 'counting' ? <>
          <p id="oni-assembly-instructions" className="oni-chair-line">「それでは、採決に移ります。一問、お答えいただけますか。」</p>
          <h3 className="oni-vote-question">{session.quiz.text}</h3>
          <div className="oni-vote-grid" data-counting={stage === 'counting'}>{session.quiz.choices.map(choice => <button key={choice} disabled={stage === 'counting'} data-selected={answer === choice} onClick={() => {
            if (submitted.current) return
            submitted.current = true
            setAnswer(choice)
            setStage('counting')
            onSound?.('oni-paper')
          }}>{choice}</button>)}</div>
          <p className="oni-assembly-footnote" role="status">{stage === 'counting' ? '議長が議案を確認しています……' : '正解なら可決。不正解なら否決。採決中は攻撃や反撃は発生しません。'}</p>
        </> : <div className="oni-vote-result" data-passed={passed}>
          <div className="oni-vote-stamp"><span className="oni-vote-ripple" aria-hidden="true" /><strong className="oni-vote-seal">{passed ? '可決' : '否決'}</strong></div>
          <p id="oni-assembly-instructions" className="oni-chair-line">{passed ? '「お見事です。本議案、可決とさせていただきます。」' : '「残念ながら、今回は見送りとさせていただきます。」'}</p>
          <p className="oni-vote-explanation">{!passed && <>あなたの回答：{answer}<br /></>}正解：{session.quiz.answer}<br />{session.quiz.note}</p>
          <p className="oni-vote-benefit">{passed ? oniMotionEffect(motion!, effects) : '今回の効果はありません。既に可決した効果は続きます。'}</p>
          <button className="oni-assembly-resume" disabled={stage === 'closing'} onClick={() => {
            if (closed.current) return
            closed.current = true
            onSound?.('oni-gavel')
            setStage('closing')
          }}>閉会して戦闘へ <span aria-hidden="true">→</span></button>
        </div>}
      </>}
      </div></div>
    </div>}
    {stage === 'closing' && <div className="oni-assembly-farewell" role="status"><span>閉会</span><p>「それでは、勝負を再開いたしましょう。」</p></div>}
  </section>
}
