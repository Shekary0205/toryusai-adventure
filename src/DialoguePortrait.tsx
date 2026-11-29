import type { CSSProperties } from 'react'

interface DialoguePortraitProps {
  src?: string
  name: string
  emoji?: string
  tint: string
  speaking: boolean
  mirrored?: boolean
}

export default function DialoguePortrait({ src, name, emoji, tint, speaking, mirrored = false }: DialoguePortraitProps) {
  return (
    <div className="dialogue-portrait" data-speaking={speaking} data-mirrored={mirrored}
      style={{ '--dialogue-glow': tint } as CSSProperties}>
      {src ? <img className="dialogue-portrait-art" src={src} alt={name} />
        : <span className="dialogue-portrait-art text-8xl sm:text-9xl leading-none" role="img" aria-label={name}>{emoji}</span>}
    </div>
  )
}
