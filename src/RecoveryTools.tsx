import { useEffect, useRef, useState } from 'react'
import { createRecoveryCode } from './recoveryCode'
import { issueShortRecoveryCode, resolveRecoveryCode } from './shortRecoveryCode'
import type { StoryProgress, StoryRoom } from './storyProgress'

type Props = {
  getProgress: () => StoryProgress
  onRestore: (progress: StoryProgress) => void
  onClose: () => void
  rooms: readonly StoryRoom[]
}

const saveConnection = {
  url: import.meta.env.VITE_SAVE_CODE_URL ?? '',
  apiKey: import.meta.env.VITE_SAVE_CODE_PUBLIC_KEY ?? '',
}

export default function RecoveryTools({ getProgress, onRestore, onClose, rooms }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const issuedField = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null)
  const request = useRef<AbortController | null>(null)
  const [mode, setMode] = useState<'save' | 'restore'>('save')
  const [progress, setProgress] = useState(getProgress)
  const [issued, setIssued] = useState('')
  const [input, setInput] = useState('')
  const [candidate, setCandidate] = useState<StoryProgress | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'issue' | 'lookup' | null>(null)
  const shortIssued = /^\d{6}$/.test(issued)

  const run = async (kind: 'issue' | 'lookup') => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(kind); setError(''); setStatus(''); setCandidate(null)
    try {
      if (kind === 'issue') {
        const snapshot = getProgress()
        const code = await issueShortRecoveryCode(snapshot, saveConnection, controller.signal)
        if (controller.signal.aborted) return
        setProgress(snapshot); setIssued(code)
        setStatus('6桁のセーブコードを発行しました。メモやスクリーンショットで保管してください。')
      } else {
        const restored = await resolveRecoveryCode(input, rooms, saveConnection, controller.signal)
        if (!controller.signal.aborted) setCandidate(restored)
      }
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : '通信に失敗しました。もう一度お試しください。')
    } finally {
      if (request.current === controller) request.current = null
      if (!controller.signal.aborted) setBusy(null)
    }
  }

  useEffect(() => {
    const element = dialog.current!
    const previousFocus = document.activeElement
    element.showModal()
    return () => {
      request.current?.abort()
      element.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued)
      setStatus('コピーしました。メモなどに貼り付けて保管してください。')
    } catch {
      issuedField.current?.focus()
      issuedField.current?.select()
      setStatus('コードを選択しました。長押し、またはコピー操作で保管してください。')
    }
  }
  const button = 'min-h-11 rounded-xl py-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700'
  const primary = `${button} px-4 bg-emerald-800 text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-40`
  const secondary = `${button} px-4 border border-emerald-900/20 bg-white text-emerald-900 hover:bg-emerald-50`
  const summary = candidate ?? progress

  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose() }}
    aria-labelledby="recovery-title" aria-describedby="recovery-description"
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-emerald-900/15 bg-white p-5 text-slate-800 shadow-2xl backdrop:bg-emerald-950/60 sm:p-6">
    <div className="flex items-center justify-between gap-3">
      <h2 id="recovery-title" className="text-base font-black text-emerald-950 min-[400px]:text-xl">セーブ・つづきから</h2>
      <button type="button" onClick={onClose} aria-label="セーブ画面を閉じる"
        className={`${secondary} shrink-0 px-3`}>閉じる</button>
    </div>
    <p id="recovery-description" className="mt-2 text-sm leading-relaxed text-slate-600">6桁の数字で、冒険のつづきから。</p>

    <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-emerald-50 p-1.5" aria-label="セーブの操作">
      {(['save', 'restore'] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} disabled={!!busy}
        onClick={() => { setMode(value); setCandidate(null); setStatus(''); setError('') }}
        className={`${button} whitespace-nowrap px-2 ${mode === value ? 'bg-emerald-800 text-white shadow-sm' : 'text-emerald-900 hover:bg-emerald-100'}`}>
        {value === 'save' ? 'コードを発行' : 'コードを入力'}
      </button>)}
    </div>

    {(mode === 'save' || candidate) && <div className="mt-5 rounded-2xl border border-emerald-900/10 bg-emerald-50/60 p-4">
      <p className="mb-2 text-xs font-bold text-emerald-800">{candidate ? 'このコードの冒険の記録' : issued ? '発行したコードの記録' : '今の冒険の記録'}</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <span>スタンプ <strong className="text-lg text-emerald-950">{summary.cleared.length + (summary.pastProgress?.cleared.length ?? 0)}</strong> 個</span>
        <span>星 <strong className="text-lg text-amber-700">{Object.values(summary.stars).reduce((sum, value) => sum + value, 0)}</strong> 個</span>
      </div>
    </div>}

    {mode === 'save' ? <section className="mt-5 space-y-3" aria-label="セーブコードの発行">
      <p className="text-sm leading-relaxed text-slate-600">スタンプ・星・仲間・物語の進行を保存します。発行した6桁の数字で、別の端末でも再開できます。</p>
      <button type="button" disabled={!!busy} className={`${primary} w-full`} onClick={() => void run('issue')}>
        {busy === 'issue' ? '保存しています…' : issued ? '最新の6桁コードを発行' : '6桁のセーブコードを発行'}
      </button>
      {issued && <>
        <label htmlFor="recovery-issued" className="block text-sm font-bold text-emerald-950">あなたのセーブコード</label>
        {shortIssued ? <input ref={node => { issuedField.current = node }} id="recovery-issued" readOnly value={issued}
          onFocus={event => event.currentTarget.select()}
          className="w-full select-text rounded-2xl border border-emerald-900/20 bg-emerald-50 px-3 py-5 text-center font-mono text-4xl font-bold tracking-[0.2em] text-emerald-950 focus:outline-2 focus:outline-emerald-700" />
        : <textarea ref={node => { issuedField.current = node }} id="recovery-issued" readOnly value={issued} rows={4} spellCheck={false}
          onFocus={event => event.currentTarget.select()}
          className="w-full select-text rounded-xl border border-emerald-900/20 bg-slate-50 p-3 font-mono text-xs break-all focus:outline-2 focus:outline-emerald-700" />}
        <button type="button" className={`${secondary} w-full`} onClick={() => void copy()}>セーブコードをコピー</button>
      </>}
      <p className="text-xs leading-relaxed text-slate-500">コードは発行時点の記録です。進めた後は発行し直してください。戦闘・ミニゲームの途中経過は含まれません。</p>
      <p className="text-xs leading-relaxed text-slate-500">6桁コードの発行・読み込みにはインターネット接続が必要です。</p>
      {error && <button type="button" className={`${secondary} w-full`} onClick={() => {
        const snapshot = getProgress()
        setProgress(snapshot); setIssued(createRecoveryCode(snapshot)); setError('')
        setStatus('通信不要のバックアップコードを発行しました。長いコードをすべてコピーして保管してください。')
      }}>通信せずにバックアップコードを発行</button>}
    </section> : <section className="mt-5 space-y-3" aria-label="セーブコードから再開">
      <label className="block text-sm font-bold text-emerald-950" htmlFor="recovery-input">6桁のセーブコードを入力してください</label>
      <textarea id="recovery-input" value={input} disabled={!!busy} maxLength={32000} rows={2} inputMode="numeric" spellCheck={false} autoCapitalize="none" autoCorrect="off"
        placeholder="例：123456" aria-invalid={!!error} aria-describedby={error ? 'recovery-error' : 'recovery-legacy-hint'}
        onChange={event => { setInput(event.target.value); setCandidate(null); setStatus(''); setError('') }}
        className="w-full select-text rounded-xl border border-emerald-900/20 bg-slate-50 p-3 font-mono text-sm break-all focus:outline-2 focus:outline-emerald-700" />
      <p id="recovery-legacy-hint" className="text-xs text-slate-500">以前発行した長いコードも、ここに貼り付けて使えます。</p>
      <button type="button" disabled={!input.trim() || !!busy} className={`${primary} w-full`} onClick={() => void run('lookup')}>
        {busy === 'lookup' ? '記録を読み込んでいます…' : 'コードを確認'}
      </button>
      {candidate && <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
        <p className="leading-relaxed">現在の進行を、このコードの記録に置き換えます。今の記録も残したい場合は、先にセーブコードを発行してください。</p>
        <button type="button" className={`${primary} w-full`} onClick={() => { onRestore(candidate); onClose() }}>この進行から再開する</button>
      </div>}
    </section>}
    {error && <p id="recovery-error" role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {(status || busy) && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-relaxed text-emerald-900">{busy ? '通信中です。しばらくお待ちください。' : status}</p>}
  </dialog>
}
