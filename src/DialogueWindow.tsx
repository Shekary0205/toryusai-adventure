import type { ReactNode } from 'react'

export default function DialogueWindow({ speaker, text, emphasis, speakerColor = '#f0a5a5', footer, className = '' }: {
  speaker: string; text: string; emphasis?: string; speakerColor?: string; footer: ReactNode; className?: string
}) {
  return <div className={`dialogue-window rounded-2xl border p-4 sm:p-5 ${className}`}
    style={{ background: 'rgba(16, 14, 30, 0.94)', borderColor: '#8a6bbe88', boxShadow: '0 8px 30px rgba(0,0,0,0.55)' }}>
    <div className="text-xs font-black mb-1.5 tracking-wide" style={{ color: speakerColor }}>{speaker}</div>
    <div className="dialogue-window-text text-white text-sm sm:text-base leading-relaxed font-semibold min-h-[3em] whitespace-pre-line">{emphasis ? text.split(emphasis).map((part, index) => <span key={index}>{index > 0 && <strong className="rounded px-1 font-black text-amber-200 bg-amber-300/15 underline decoration-amber-300/70 underline-offset-4" style={{ textShadow: '0 0 12px #fbbf2466' }}>{emphasis}</strong>}{part}</span>) : text}</div>
    <div className="text-right text-[10px] mt-1 font-bold" style={{ color: '#a99ad9' }}>{footer}</div>
  </div>
}
