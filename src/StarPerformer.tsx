import { useId } from 'react'

export default function StarPerformer({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return <svg className={className} viewBox="0 0 240 300" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-coat`} x1="70" y1="120" x2="174" y2="263" gradientUnits="userSpaceOnUse"><stop stopColor="#fffaec"/><stop offset="1" stopColor="#b0a1dc"/></linearGradient>
      <linearGradient id={`${id}-hair`} x1="98" y1="45" x2="160" y2="126" gradientUnits="userSpaceOnUse"><stop stopColor="#eee0ff"/><stop offset=".5" stopColor="#b499ef"/><stop offset="1" stopColor="#675292"/></linearGradient>
    </defs>
    <ellipse cx="125" cy="285" rx="67" ry="9" fill="#a49bff" opacity=".15"/>
    <g className="dept-star-body" stroke="#3e315e" strokeWidth="2.8" strokeLinejoin="round">
      <path d="M102 214L99 274L115 279L127 215M131 214L143 271L158 270L153 209" fill="#302941"/>
      <path d="M99 269L95 280Q99 287 119 282L117 273M142 267L144 279Q167 284 166 276L156 265" fill="#f7e5c3"/>
      <path d="M97 124Q72 132 69 164L54 190L68 202L91 177L104 151" fill={`url(#${id}-coat)`}/>
      <path d="M53 188Q41 193 44 202Q48 213 58 210L68 201" fill="#f2c5b4"/>
      <path d="M105 118L151 119Q169 151 173 243L143 234L127 206L103 237L78 232Q85 158 105 118Z" fill={`url(#${id}-coat)`}/>
      <path d="M115 124L136 124L148 209L101 212Z" fill="#493568"/>
      <path d="M108 124L98 143L111 148L105 178L124 134L138 177L138 148L151 141L141 121" fill="#faf0df"/>
      <path d="M105 200L146 196L148 207L103 212Z" fill="#e9ba75"/>
      <path d="M146 125Q160 120 173 140L188 115L201 124L183 158Q177 169 164 159L148 145" fill={`url(#${id}-coat)`}/>
      <path d="M187 119L188 102Q192 96 195 104L201 103Q210 111 199 124Z" fill="#f2c5b4"/>
      <path d="M192 109L182 86" stroke="#e7c38c" strokeWidth="8"/>
      <ellipse cx="180" cy="81" rx="10" ry="13" transform="rotate(-24 180 81)" fill="#524a75" stroke="#dbc9ef"/>
      <path d="M112 110L112 128L125 139L138 122L136 106" fill="#efb8a8"/>
      <path d="M89 74Q86 33 124 30Q167 28 169 77L157 115L139 122L102 109Z" fill={`url(#${id}-hair)`}/>
      <path d="M102 68Q96 94 106 108Q120 125 138 109Q154 95 149 68Z" fill="#f5d0bd"/>
      <path d="M94 86Q101 77 116 55Q110 76 126 84L128 59Q138 76 155 82L159 59Q148 39 126 40Q96 39 94 86Z" fill={`url(#${id}-hair)`}/>
      <path d="M105 88L112 87M133 86L140 84" stroke="#4c3a60" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M117 102Q123 107 130 99" stroke="#a55c70" strokeWidth="2" strokeLinecap="round"/>
      <path d="M93 64L90 49L104 53L112 43L113 59L124 66L108 69L102 81L99 68Z" fill="#ffe0a0" stroke="#ad805d" strokeWidth="1.5"/>
      <path d="M146 144L150 153L160 154L152 161L153 171L145 166L136 171L138 160L131 154L142 153Z" fill="#ffdc93" strokeWidth="1.5"/>
      <path d="M86 223L99 226M151 226L166 231" stroke="#f9d998" strokeWidth="3"/>
    </g>
    <g fill="#ffe6aa" className="dept-star-sparks"><path d="M45 83L49 96L62 100L49 104L45 117L41 104L28 100L41 96Z"/><path d="M194 186L197 195L206 198L197 201L194 210L191 201L182 198L191 195Z"/><circle cx="67" cy="52" r="3"/><circle cx="184" cy=" 50" r="0"/></g>
  </svg>
}
