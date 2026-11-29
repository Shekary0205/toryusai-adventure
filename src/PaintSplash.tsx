import { useId, type CSSProperties } from 'react'

const PAINT_SHAPES = [
  'M39 48C33 43 24 44 21 37C17 28 25 24 33 29C43 36 45 38 52 33C59 29 51 17 60 15C71 12 71 30 81 28C91 27 96 13 106 17C118 22 105 32 115 34C129 38 135 24 146 29C156 35 143 40 149 46C155 52 170 44 177 51C187 61 165 65 161 71C157 78 168 83 160 89C151 95 139 81 130 84C119 87 122 107 111 108C98 109 105 88 93 89C80 91 80 102 70 98C59 94 70 82 59 81C49 80 43 92 34 86C23 78 42 66 36 60C30 54 16 65 13 56C10 47 27 45 39 48Z',
  'M36 50C26 49 21 39 28 34C36 28 47 43 53 36C58 31 50 21 57 17C68 10 76 32 85 29C94 26 89 10 100 10C113 11 104 30 116 31C129 31 137 20 146 26C153 33 139 40 148 45C158 51 174 37 181 47C188 57 164 64 166 72C168 79 180 81 174 89C168 97 149 79 137 83C125 86 132 103 119 103C106 102 113 91 102 91C87 91 86 111 73 105C62 99 73 88 62 85C50 82 39 98 31 89C23 80 46 70 37 64C29 58 12 66 11 58C10 49 25 47 36 50Z',
  'M43 43C37 38 27 41 25 34C22 24 36 24 42 29C51 36 57 36 60 28C64 16 69 10 78 16C86 22 77 32 89 33C100 34 104 21 113 24C121 27 115 37 124 39C138 43 150 25 159 34C165 41 152 48 159 52C167 57 185 52 187 63C187 72 162 70 157 77C152 85 165 94 155 99C144 104 138 86 127 88C115 89 116 108 105 107C92 106 105 88 90 87C76 86 72 102 62 95C55 90 64 80 52 79C41 78 31 89 24 81C16 71 37 65 35 57C34 50 13 50 16 42C19 34 32 45 43 43Z',
] as const

export default function PaintSplash({ className = '', style, variant = 0 }: { className?: string; style?: CSSProperties; variant?: number }) {
  const id = useId()
  const shape = PAINT_SHAPES[variant % PAINT_SHAPES.length]
  return <svg className={className} style={style} viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <clipPath id={`${id}-edge`}><path d={shape} /></clipPath>
      <radialGradient id={`${id}-wet`} cx="36%" cy="25%" r="75%">
        <stop stopColor="#fff" stopOpacity=".26" />
        <stop offset=".48" stopColor="#fff" stopOpacity=".04" />
        <stop offset="1" stopColor="#30142c" stopOpacity=".18" />
      </radialGradient>
    </defs>
    <path fill="currentColor" d={shape} />
    <path fill={`url(#${id}-wet)`} d={shape} />
    <g clipPath={`url(#${id}-edge)`} fill="none" strokeLinecap="round">
      <path d="M47 47C63 38 69 46 84 39C99 32 104 45 122 43" stroke="#fff" strokeOpacity=".2" strokeWidth="2.5" />
      <path d="M53 72C74 82 87 75 104 81C126 89 140 76 155 74" stroke="#34112b" strokeOpacity=".08" strokeWidth="3" />
    </g>
    <g fill="currentColor">
      <ellipse cx="9" cy="32" rx="3.2" ry="4.5" transform="rotate(-35 9 32)" />
      <ellipse cx="37" cy="12" rx="5" ry="3.2" transform="rotate(34 37 12)" />
      <circle cx="166" cy="18" r="3.5" />
      <ellipse cx="191" cy="84" rx="4" ry="6" transform="rotate(-42 191 84)" />
      <circle cx="44" cy="106" r="4" /><circle cx="177" cy="105" r="2.5" />
    </g>
  </svg>
}

