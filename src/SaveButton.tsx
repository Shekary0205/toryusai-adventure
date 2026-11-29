type Props = { onClick: () => void; disabled?: boolean }

export default function SaveButton({ onClick, disabled }: Props) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-haspopup="dialog"
    aria-label="セーブ・コードから再開"
    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full border border-emerald-900/20 bg-emerald-50 px-2 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50 sm:px-3 sm:text-sm">
    <svg className="hidden sm:block" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z" />
      <path d="M7 3v6h9V3M7 21v-8h10v8" />
    </svg>
    セーブ
  </button>
}
