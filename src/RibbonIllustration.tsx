import { useId } from 'react'

export default function RibbonIllustration() {
  const id = useId()
  return <svg className="ig-ribbon" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-satin`} x1="45" y1="20" x2="155" y2="185" gradientUnits="userSpaceOnUse">
        <stop stopColor="#ffdeea"/>
        <stop offset=".22" stopColor="#f49bbd"/>
        <stop offset=".43" stopColor="#b94e91"/>
        <stop offset=".57" stopColor="#ffc5dc"/>
        <stop offset=".78" stopColor="#e88caf"/>
        <stop offset="1" stopColor="#ac477e"/>
      </linearGradient>
      <linearGradient id={`${id}-fold`} x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="#76245a" stopOpacity=".65"/>
        <stop offset=".6" stopColor="#b84b85" stopOpacity=".2"/>
        <stop offset="1" stopColor="#e997bd" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g className="ig-ribbon-wave">
      {/* One uninterrupted strip, with two soft folds and two loose ends. */}
      <path d="M151 18C116 10 59 24 50 52C39 89 139 85 135 112C131 136 54 124 49 158C43 180 72 193 92 182L112 164C91 174 67 169 69 158C73 144 153 151 157 115C161 75 67 76 72 56C78 40 122 36 146 38Z"
        fill={`url(#${id}-satin)`} stroke="#f9c3dc" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M50 52C45 73 75 80 102 86C80 75 65 66 72 56C78 40 122 36 146 38C111 27 62 33 50 52Z"
        fill={`url(#${id}-fold)`}/>
      <path d="M49 158C43 180 72 193 92 182L112 164C91 174 67 169 69 158C59 155 53 155 49 158Z"
        fill={`url(#${id}-fold)`}/>
      <path d="M140 23C111 20 74 32 62 48M61 75C85 88 134 87 145 108M135 130C110 142 74 137 61 154"
        fill="none" stroke="#fff1f4" strokeWidth="3" strokeLinecap="round" opacity=".72"/>
      <path d="M148 19L143 36M94 178L108 165" fill="none" stroke="#ffe9dc" strokeWidth="1.5" opacity=".8"/>
    </g>
  </svg>
}
