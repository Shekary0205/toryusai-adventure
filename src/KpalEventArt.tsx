import { useId } from 'react'

export default function KpalEventArt({ kind, className = '', color = '#f9a8b9', characterSrc }: { kind: string; className?: string; color?: string; characterSrc?: string }) {
  const id = useId().replace(/:/g, '')
  const gold = `url(#${id}-gold)`
  const body = `url(#${id}-body)`
  return <svg className={className} style={{color}} viewBox="0 0 360 280" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-gold`} x2=".9" y2="1"><stop stopColor="#fff2b2"/><stop offset=".5" stopColor="#e9b856"/><stop offset="1" stopColor="#a97135"/></linearGradient>
      <linearGradient id={`${id}-body`} x2=".7" y2="1"><stop stopColor="#6ecac5"/><stop offset=".5" stopColor="#268b99"/><stop offset="1" stopColor="#165569"/></linearGradient>
      <radialGradient id={`${id}-lens`}><stop stopColor="#070f25"/><stop offset=".55" stopColor="#172541"/><stop offset=".8" stopColor="#527786"/><stop offset="1" stopColor="#142231"/></radialGradient>
      <radialGradient id={`${id}-zen-light`}><stop stopColor="#dae5b5" stopOpacity=".2"/><stop offset="1" stopColor="#829c85" stopOpacity=".03"/></radialGradient>
      <linearGradient id={`${id}-bronze`} x2="1" y2=".4"><stop stopColor="#776444"/><stop offset=".35" stopColor="#d4b778"/><stop offset=".65" stopColor="#b49a5e"/><stop offset="1" stopColor="#6d6343"/></linearGradient>
      <clipPath id={`${id}-crane-window`}><rect x="32" y="49" width="296" height="193" rx="8"/></clipPath>
    </defs>
    {kind === 'strawberry' && <g transform="rotate(-12 180 150)"><path d="M79 118C55 30 157 24 181 64C229 9 320 69 278 147L198 242Q178 270 151 237Z" fill="#f65d79" stroke="#8f244c" strokeWidth="6"/><path d="M89 91Q141 125 177 59Q214 120 270 81L225 131L187 89L145 134Z" fill="#569b58" stroke="#245d45" strokeWidth="5"/><path d="M177 74Q166 31 196 18" stroke="#83b56c" strokeWidth="14" strokeLinecap="round"/>{[[109,128],[151,161],[217,137],[189,194],[134,111],[241,103],[177,126]].map(([x,y],i)=><ellipse key={i} cx={x} cy={y} rx="4" ry="8" fill="#ffedb0" transform={`rotate(20 ${x} ${y})`}/>)}<path d="M98 113Q78 151 140 197" stroke="#ffb4ba" strokeWidth="10" strokeLinecap="round" opacity=".7"/></g>}
    {kind === 'orange' && <g><circle cx="180" cy="152" r="99" fill="#f59636" stroke="#b86728" strokeWidth="6"/><path d="M116 88Q71 130 100 182" stroke="#ffe0a0" strokeWidth="12" strokeLinecap="round"/><path d="M176 52Q202 3 257 34Q226 69 183 58" fill="#68aa62" stroke="#2e6a47" strokeWidth="5"/><circle cx="203" cy="165" r="74" fill="#ffdf8e" stroke="#fff0c4" strokeWidth="9"/><circle cx="203" cy="165" r="63" fill="#ffb347"/>{Array.from({length:8},(_,i)=><path key={i} d="M203 165V103" stroke="#fff0c4" strokeWidth="4" transform={`rotate(${i*45} 203 165)`}/>)}<circle cx="203" cy="165" r="7" fill="#fff7d8"/></g>}
    {kind === 'grape' && <g><path d="M183 73Q172 29 209 12" stroke="#a3be6d" strokeWidth="10" strokeLinecap="round"/><path d="M183 50Q142 0 100 47Q148 68 183 50" fill="#79ae6b" stroke="#3b6c54" strokeWidth="4"/>{[[124,95],[184,87],[238,111],[102,151],[164,145],[218,165],[141,202],[193,214],[167,252]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="32" fill={i%2 ? '#9466c8':'#b88adc'} stroke="#64408c" strokeWidth="4"/><ellipse cx={x-10} cy={y-12} rx="9" ry="5" fill="#e8c7ff" opacity=".8" transform={`rotate(-30 ${x-10} ${y-12})`}/></g>)}</g>}
    {kind === 'mendako' && <g>
      <path d="M102 115Q44 98 43 48Q97 40 125 89M235 95Q256 40 313 48Q315 104 256 120" fill="currentColor" stroke="#634d7866" strokeWidth="6"/>
      <path d="M90 102Q102 28 180 30Q261 29 271 103L292 176Q322 211 292 229Q271 239 255 216Q245 257 216 253Q193 254 181 226Q163 258 136 253Q110 252 105 221Q79 244 61 224Q43 208 67 178Z" fill="currentColor" stroke="#634d7866" strokeWidth="6" strokeLinejoin="round"/>
      <path d="M114 83Q143 50 183 55" stroke="#ffffff77" strokeWidth="13" strokeLinecap="round"/>
      <ellipse cx="141" cy="149" rx="11" ry="16" fill="#293345"/><ellipse cx="218" cy="149" rx="11" ry="16" fill="#293345"/>
      <circle cx="144" cy="143" r="4" fill="#fff"/><circle cx="221" cy="143" r="4" fill="#fff"/>
      <ellipse cx="111" cy="170" rx="18" ry="9" fill="#ff6c9877"/><ellipse cx="248" cy="170" rx="18" ry="9" fill="#ff6c9877"/>
      <path d="M169 173Q180 183 192 173" stroke="#654e68" strokeWidth="5" strokeLinecap="round"/>
      <path d="M82 202Q100 205 105 221M144 222Q163 219 181 226M216 220Q237 217 255 216" stroke="#ffffff55" strokeWidth="5" strokeLinecap="round"/>
    </g>}
    {kind === 'zazen-garden' && <g>
      <circle cx="180" cy="106" r="83" fill={`url(#${id}-zen-light)`} stroke="#c2cba329" strokeWidth="1"/>
      <path className="ke-zen-enso" d="M242 156C284 112 252 29 190 25C126 15 83 73 102 128C111 155 132 177 153 179" stroke="#d3d9ad" strokeOpacity=".45" strokeWidth="7" strokeLinecap="round" pathLength="1"/>
      <path d="M113 152L119 78M246 150L241 64M111 123L120 124M114 101L122 101M236 99L246 98M237 122L247 121" stroke="#91ab8155" strokeWidth="3" strokeLinecap="round"/>
      <path d="M119 108Q97 106 90 89Q112 93 119 108M119 94Q134 72 143 75Q139 93 119 94M243 87Q220 77 217 61Q238 66 243 87M244 113Q261 91 273 94Q266 112 244 113" fill="#a4be844a"/>
      <text className="ke-zen-silence" x="180" y="125" textAnchor="middle" fontFamily="serif" fontSize="56" fill="#e6e6c6">静</text>
      <ellipse cx="180" cy="232" rx="156" ry="32" fill="#10282b" opacity=".45"/>
      <ellipse cx="180" cy="222" rx="153" ry="32" fill="#939879" fillOpacity=".2" stroke="#bac2a036"/>
      {[0,1,2,3].map(i=><ellipse key={i} cx="180" cy="219" rx={137-i*19} ry={27-i*4} stroke="#c4c8a2" strokeOpacity=".2" strokeWidth="1"/>)}
      <ellipse cx="88" cy="219" rx="31" ry="9" fill="#657b5f"/><path d="M65 212Q66 187 83 185Q103 185 112 210Q94 223 65 212Z" fill="#526365" stroke="#85958d" strokeWidth="1.5"/>
      <path d="M72 204L84 190L100 203" stroke="#a4ada266" strokeWidth="2"/>
      <ellipse cx="271" cy="218" rx="26" ry="8" fill="#657b5f"/><path d="M248 213Q247 197 260 190Q275 182 288 211Q274 221 248 213Z" fill="#485a5d" stroke="#85958d" strokeWidth="1.5"/>
      {[0,1,2].map(i=><ellipse key={i} className="ke-zen-ripple" cx="180" cy="188" rx="46" ry="15" stroke="#e4e9b3" strokeWidth="1.5" style={{animationDelay:`${1.9+i*.24}s`}}/>)}
      <ellipse cx="180" cy="228" rx="49" ry="13" fill="#203f3d" stroke="#98a985" strokeWidth="2"/>
      <path d="M135 225Q180 242 225 225M153 221L151 231M169 225V236M191 225V236M207 221L210 231" stroke="#789678" strokeWidth="2"/>
      <g className="ke-zen-bell">
        <path d="M134 182Q137 223 180 226Q223 223 226 182Z" fill={`url(#${id}-bronze)`} stroke="#ead49a" strokeWidth="1.5"/>
        <ellipse cx="180" cy="182" rx="46" ry="14" fill="#504d39" stroke="#dfc78e" strokeWidth="3"/>
        <ellipse cx="180" cy="184" rx="37" ry="8" fill="#303c32"/>
        <path d="M146 197Q151 215 169 217" stroke="#efdfa780" strokeWidth="3" strokeLinecap="round"/>
      </g>
      <g className="ke-zen-striker"><path d="M236 176L275 155" stroke="#b0956c" strokeWidth="7" strokeLinecap="round"/><path d="M226 181L241 173" stroke="#e0c898" strokeWidth="12" strokeLinecap="round"/></g>
    </g>}
    {kind === 'crane' && <g>
      <rect x="20" y="12" width="320" height="252" rx="18" fill="#15364c" stroke="#a7c9ed" strokeWidth="5"/>
      <rect x="31" y="49" width="298" height="193" rx="8" fill="#071d35" stroke="#6b97b5" strokeWidth="2"/>
      <path d="M42 59L131 59L43 164Z" fill="#b7f5ff11"/><path d="M267 60L319 60L319 199L229 199Z" fill="#d7c3ff0b"/>
      <rect x="37" y="24" width="286" height="18" rx="7" fill="#d2b0df"/>
      <text x="180" y="37" textAnchor="middle" fontSize="11" letterSpacing="3" fill="#4a3965" fontWeight="900">KPAL UFO CATCHER</text>
      <path d="M40 66H320" stroke="#8de0e2" strokeWidth="5"/>
      <g clipPath={`url(#${id}-crane-window)`}><g className="ke-claw-lift">
        <g className="ke-claw-descend">
          <path d="M180-160V123" stroke="#c7d7df" strokeWidth="5"/><path d="M183-160V123" stroke="#788ea1" strokeWidth="2"/>
          <rect x="154" y="119" width="52" height="30" rx="10" fill="#bfa4dc" stroke="#e9d1f8" strokeWidth="3"/>
          <ellipse cx="180" cy="139" rx="9" ry="7" fill="#88f1e6"/>
          <path className="ke-claw-finger ke-claw-finger--left" d="M157 143Q129 163 140 190L158 207" stroke="#dceaf1" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
          <path className="ke-claw-finger ke-claw-finger--right" d="M203 143Q231 163 220 190L202 207" stroke="#dceaf1" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M180 149V189" stroke="#9bb3c4" strokeWidth="6" strokeLinecap="round"/>
        </g>
        {characterSrc && <image className="ke-crane-prize" href={characterSrc} x="132" y="166" width="96" height="76"/>}
      </g>
      </g>
      <path d="M33 242H327" stroke="#cc9cda" strokeWidth="5"/>
      <rect x="115" y="251" width="131" height="14" rx="5" fill="#061326"/>
    </g>}
    {/* The blinking lights sit on their own unfiltered layer, so the machine's drop-shadow is not redrawn every frame. */}
    {kind === 'crane-lights' && [46,314].map(x=><g key={x}>{[81,121,161,201].map((y,i)=><circle key={y} cx={x} cy={y} r="3" fill={i%2?'#ffbed8':'#a4fff1'}/>)}</g>)}
    {kind === 'camera' && <g><rect x="39" y="76" width="285" height="164" rx="28" fill="#263c4c" stroke="#97b5c6" strokeWidth="5"/><path d="M109 76L126 46H221L237 76" fill="#486172" stroke="#9fb9c4" strokeWidth="5"/><rect x="56" y="91" width="252" height="128" rx="18" fill="#132b39"/><path d="M69 115V205" stroke="#ffffff22" strokeWidth="3"/><rect x="264" y="94" width="39" height="26" rx="5" fill="#d3e9e9"/><rect x="73" y="62" width="26" height="13" rx="4" fill={gold}/><circle cx="181" cy="151" r="78" fill="#506b7b" stroke="#aec7d0" strokeWidth="5"/><circle cx="181" cy="151" r="63" fill={`url(#${id}-lens)`} stroke="#8ba4b6" strokeWidth="3"/><circle cx="181" cy="151" r="42" stroke="#82cbc8" strokeWidth="3" opacity=".5"/><path d="M147 125Q178 99 211 129" stroke="#bbf4e9" strokeWidth="7" strokeLinecap="round" opacity=".6"/><circle cx="199" cy="169" r="14" fill="#a47cc9" opacity=".3"/><text x="275" y="204" textAnchor="middle" fill="#c6d4d9" fontSize="13" fontWeight="900">KPAL</text></g>}
    {kind === 'bus' && <g><path d="M22 68Q22 35 59 35H282Q313 36 323 66L344 127V225H18Z" fill={body} stroke="#123e56" strokeWidth="5"/><rect x="37" y="52" width="209" height="65" rx="9" fill="#c7e9e3"/>{[89,143,197].map(x=><path key={x} d={`M${x} 54V116`} stroke="#1f6174" strokeWidth="7"/>)}<path d="M263 54H285Q300 55 305 75L321 116H263Z" fill="#d7f1e9"/><path d="M24 143H339" stroke="#f6d39a" strokeWidth="12"/><path d="M24 169H339" stroke="#c6e9df" strokeWidth="3" opacity=".6"/><rect x="273" y="132" width="38" height="88" rx="5" fill="#135469" stroke="#80bfc4" strokeWidth="3"/><rect x="280" y="142" width="24" height="39" rx="3" fill="#bddedb"/><rect x="321" y="178" width="18" height="15" rx="4" fill="#fff0b8"/><rect x="15" y="209" width="331" height="16" rx="6" fill="#173648"/>{[83,270].map(x=><g key={x} className="ke-bus-wheel" style={{transformOrigin:`${x}px 222px`}}><circle cx={x} cy="222" r="33" fill="#142231" stroke="#5a6777" strokeWidth="5"/><circle cx={x} cy="222" r="18" fill="#a9b6ba"/><path d={`M${x-13} 222H${x+13}M${x} 209V235`} stroke="#e8eeee" strokeWidth="3"/></g>)}<text x="146" y="198" textAnchor="middle" fill="#fff4d3" fontSize="22" fontWeight="900" letterSpacing="4">KPAL TOUR</text></g>}
    {kind === 'key' && <g transform="rotate(-35 180 140)"><circle cx="114" cy="126" r="54" fill={gold} stroke="#fff0b3" strokeWidth="5"/><circle cx="114" cy="126" r="26" fill="#413d4e" stroke="#b88735" strokeWidth="5"/><path d="M165 114H311V157H285V185H258V159H227V144H165Z" fill={gold} stroke="#fff0b3" strokeWidth="4"/><path d="M178 122H292" stroke="#fff3c7" strokeWidth="5"/><path d="M82 110Q95 87 118 93" stroke="#fff6d4" strokeWidth="7" strokeLinecap="round"/></g>}
    {kind === 'mochi' && <g><ellipse cx="180" cy="244" rx="117" ry="18" fill="#120d1d" opacity=".3"/><path d="M79 136H282L266 242Q184 269 95 242Z" fill="#9e633f" stroke="#583d33" strokeWidth="5"/>{[107,140,176,210,245].map(x=><path key={x} d={`M${x} 156l-2 80`} stroke="#5f3d30" strokeWidth="4" opacity=".6"/>)}<path d="M86 192Q181 218 275 192M90 216Q181 242 270 216" stroke="#d4a86d" strokeWidth="10"/><ellipse cx="180" cy="140" rx="105" ry="40" fill="#d9ae79" stroke="#744b33" strokeWidth="6"/><ellipse cx="180" cy="140" rx="82" ry="26" fill="#704936"/><path className="ke-rice" d="M110 144Q116 105 151 124Q181 79 207 123Q241 103 253 143Q190 173 110 144Z" fill="#fffae6" stroke="#e8d7b5" strokeWidth="3"/><g className="ke-mallet"><path d="M198 129L294 6" stroke="#bd8654" strokeWidth="18" strokeLinecap="round"/><rect x="128" y="60" width="119" height="57" rx="14" transform="rotate(25 180 90)" fill="#ebc18c" stroke="#885c3b" strokeWidth="5"/><path d="M150 63L133 102M162 70L145 108" stroke="#af7b48" strokeWidth="3"/></g></g>}
  </svg>
}
