import { useId } from 'react'
import grainTile from './assets/ending-subspace/envelope-grain.webp'

/** Layered vector stationery stays crisp at every cinematic viewport size. */
export default function ShisaiEnvelope({ opening = 0, release = 0 }: { opening?: number; release?: number }) {
  const id = `shisai-letter-${useId().replace(/:/g, '')}`
  const paint = (name: string) => `url(#${id}-${name})`
  const flapScale = Math.cos(opening * Math.PI * .94)
  const flap = <g transform={`translate(0 70) scale(1 ${flapScale}) translate(0 -70)`}>
        <path d="M32 72H528L297 244Q280 257 263 244Z" fill={paint('flap')} />
        <path d="m40 82 225 164q15 11 30 0L520 82" stroke={paint('gold')} strokeWidth="1.25" />
        <path d="M44 74H516" stroke="#fffefa" strokeOpacity=".9" strokeWidth="2" />



        {/* Small, printed wisteria sprigs echo the festival's purple palette. */}
        <g stroke="#88718a" strokeWidth="1.1" opacity=".57">
          <path d="M65 111q40-3 58 36m-40-32 3 29m9-23 5 33m6-25 5 37" />
          <g fill="#a48ba1" stroke="none">
            <ellipse cx="82" cy="133" rx="3.4" ry="6" transform="rotate(-29 82 133)" /><ellipse cx="88" cy="140" rx="3" ry="5.5" transform="rotate(26 88 140)" />
            <ellipse cx="96" cy="140" rx="3.3" ry="6" transform="rotate(-24 96 140)" /><ellipse cx="102" cy="149" rx="3" ry="5.3" transform="rotate(22 102 149)" />
            <ellipse cx="108" cy="151" rx="3.4" ry="6" transform="rotate(-20 108 151)" /><ellipse cx="113" cy="159" rx="2.7" ry="5.3" transform="rotate(22 113 159)" />
            <path d="M87 116q-4-14 12-14-1 13-12 14m17 11q1-15 15-13-3 12-15 13" />
          </g>
        </g>
        <text x="280" y="132" textAnchor="middle" fill="#57404e" fontSize="27" letterSpacing="4" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">届け、未来へ。</text>
        <path d="M225 153H269m22 0h44" stroke={paint('gold')} strokeWidth=".9" />
        <path d="m280 149 4 4-4 4-4-4Z" fill="#a98152" />
        <text x="280" y="179" textAnchor="middle" fill="#8e755f" fontSize="10" letterSpacing="3.6" fontFamily="Georgia,serif">SHISAI · 2002</text>

  </g>
  return <div className="shisai-envelope">
    <div className="shisai-envelope-aura" />
    <svg className="shisai-envelope-art" viewBox="0 0 560 380" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-paper`} x1="60" y1="75" x2="460" y2="360" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff8e7" /><stop offset=".45" stopColor="#e9d8b7" /><stop offset="1" stopColor="#c7ad87" />
        </linearGradient>
        <linearGradient id={`${id}-pocket`} x1="270" y1="185" x2="285" y2="356" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f4e4c8" /><stop offset=".4" stopColor="#f7ead2" /><stop offset="1" stopColor="#dcc49f" />
        </linearGradient>
        <linearGradient id={`${id}-flap`} x1="238" y1="77" x2="308" y2="245" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff9e9" /><stop offset=".6" stopColor="#f1e3c8" /><stop offset="1" stopColor="#d6bc98" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="65" y1="80" x2="440" y2="325" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b68c4e" /><stop offset=".3" stopColor="#eed5a0" /><stop offset=".52" stopColor="#9c713b" /><stop offset=".77" stopColor="#f4dfb1" /><stop offset="1" stopColor="#b58a4e" />
        </linearGradient>
        <radialGradient id={`${id}-wax`} cx=".32" cy=".23" r=".8">
          <stop stopColor="#9e709a" /><stop offset=".3" stopColor="#775074" /><stop offset=".72" stopColor="#512e52" /><stop offset="1" stopColor="#341c3c" />
        </radialGradient>
        <radialGradient id={`${id}-wax-rim`} cx=".25" cy=".15" r=".9">
          <stop stopColor="#d6a6bb" /><stop offset=".42" stopColor="#835276" /><stop offset=".72" stopColor="#412240" /><stop offset="1" stopColor="#ad7290" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#fff9df" stopOpacity="0" /><stop offset=".5" stopColor="#fff9df" stopOpacity=".46" /><stop offset="1" stopColor="#fff9df" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-fibers`} width="42" height="34" patternUnits="userSpaceOnUse">
          <path d="m3 6 9 1m15-3 3 1M18 16l16-2M5 29l13-1m18-4 4 1M10 18l1 6m14-15 1 3" stroke="#71573d" strokeOpacity=".13" strokeWidth=".55" />
          <path d="m1 15 12-1m16 17 11-2M13 2l6 1" stroke="#fffef1" strokeOpacity=".65" strokeWidth=".8" />
        </pattern>
        {/* Paper grain: the fractal-noise filter's output pre-rendered as a tile (tools/make_envelope_grain.py),
            so the glint sweep and the opening flap do not regenerate noise on every repaint. */}
        <pattern id={`${id}-grain`} width="64" height="64" patternUnits="userSpaceOnUse">
          <image href={grainTile} width="64" height="64" />
        </pattern>
        <filter id={`${id}-seal-shadow`} x="-40%" y="-35%" width="180%" height="190%">
          <feDropShadow dx="1" dy="5" stdDeviation="3" floodColor="#3c2537" floodOpacity=".44" />
        </filter>
        <clipPath id={`${id}-edge`}><rect x="32" y="70" width="496" height="286" rx="5" /></clipPath>
      </defs>

      {opening > .53 && <g transform={`translate(0 70) scale(1 ${flapScale}) translate(0 -70)`}>
        <path d="M32 72H528L297 244Q280 257 263 244Z" fill={paint('paper')} />
        <path d="m40 82 225 164q15 11 30 0L520 82" stroke={paint('gold')} strokeWidth="1.25" />
      </g>}
      {/* The thickness and offset edge keep this a folded envelope, not a card. */}
      <rect x="33" y="75" width="495" height="285" rx="5" fill="#8c7054" />
      <rect x="32" y="70" width="496" height="286" rx="5" fill={paint('paper')} stroke="#f7e8c7" strokeWidth="1.5" />
      <g className="shisai-letter-paper" transform={`translate(0 ${-release * 170})`} opacity={Math.min(1, opening * 3)}>
        <rect x="77" y="88" width="406" height="252" rx="3" fill="#fff8e7" stroke="#d9bd86" strokeWidth="2" />
        <rect x="89" y="100" width="382" height="228" fill={paint('fibers')} stroke="#dac69f" />
        <text x="280" y="142" textAnchor="middle" fill="#71516d" fontSize="16" letterSpacing="3" fontFamily="'Yu Mincho',serif">紫祭実行委員会より</text>
        <path d="M167 160H393" stroke={paint('gold')} />
        <text x="280" y="199" textAnchor="middle" fill="#58414e" fontSize="24" letterSpacing="2" fontFamily="'Yu Mincho',serif">未来の皆さんへ</text>
        <text x="280" y="238" textAnchor="middle" fill="#8b715a" fontSize="17" letterSpacing="2" fontFamily="'Yu Mincho',serif">つないだ想いを、信じて。</text>
        <path d="M157 268H403m-246 17h210" stroke="#d9c5a5" strokeWidth=".8" />
      </g>
      <g clipPath={paint('edge')}>
        <path d="M32 78 302 233 32 356Z" fill="#e3cfac" />
        <path d="M528 78 259 233 528 356Z" fill="#dfc9a6" />
        <path d="m34 79 254 164M526 79 271 243" stroke="#ae8c68" strokeOpacity=".5" />
        <path d="M30 356V350L254 183Q280 169 306 183L531 350V356Z" fill={paint('pocket')} />
        <path d="m38 346 215-159q27-17 54 0l215 159" stroke="#fff9e3" strokeWidth="2" strokeOpacity=".7" />
        <path d="m32 83 230 174q18 14 36 0L528 83Z" fill="#715642" opacity={(1 - opening) * .15} />
        <rect x="32" y="70" width="496" height="286" fill={paint('fibers')} />
        <rect x="32" y="70" width="496" height="286" fill={paint('grain')} opacity=".3" />
        {/* A paired gold thread sits in the paper's folds and under the seal. */}
        <path d="M33 238Q144 232 279 249T528 238" stroke="#8c653e" strokeOpacity=".25" strokeWidth="3" />
        <path d="M33 236Q144 230 279 247T528 236M33 239Q147 233 279 250T528 239" stroke={paint('gold')} strokeWidth="1.2" />
        <path d="M279 260q-11 24-24 50l6-2-1 8m24-56q2 22 20 50l-6-3 1 8" stroke={paint('gold')} strokeWidth="1.7" strokeLinecap="round" />
        <text x="64" y="319" fill="#665061" fontSize="16" letterSpacing="2" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">紫祭実行委員会より</text>
        <path d="M64 331H180" stroke={paint('gold')} strokeWidth=".8" />
        <g transform="translate(475 309) rotate(-12)" opacity=".63">
          <circle r="23" stroke="#9d856b" strokeWidth=".8" /><circle r="19" stroke="#9d856b" strokeWidth=".6" />
          <text textAnchor="middle" y="-3" fill="#876a57" fontSize="8" letterSpacing="2" fontFamily="'Yu Mincho',serif">紫 祭</text>
          <path d="M-12 2H12" stroke="#9d856b" strokeWidth=".6" />
          <text textAnchor="middle" y="12" fill="#876a57" fontSize="9" letterSpacing="1.2" fontFamily="Georgia,serif">2002</text>
        </g>
        <path className="shisai-envelope-glint" d="M-155 60H-30L90 365H-35Z" fill={paint('shine')} />
      </g>

      {opening <= .53 && flap}
      {/* An irregular wax rim, a recessed stamp, and a shallow gold impression. */}
      <g transform={`translate(280 ${249 + opening * 48}) scale(${1 + opening * .12})`} opacity={Math.max(0, 1 - opening * 4)} filter={paint('seal-shadow')}>
        <path d="M0-37c8 0 10 4 17 6s11 3 14 11 7 9 7 17-4 12-6 19-9 9-15 14-12 5-20 6-12-4-18-8-12-5-14-13-3-13-3-20 6-11 9-18 12-8 19-12Z" fill={paint('wax-rim')} />
        <circle r="31.5" fill={paint('wax')} stroke="#c696ac" strokeOpacity=".48" strokeWidth="1" />
        <circle r="25" stroke="#2d1737" strokeOpacity=".65" strokeWidth="2" />
        <circle cy=".9" r="25" stroke="#c399a5" strokeOpacity=".52" strokeWidth=".8" />
        <path d="m-18-15 4-3m-7 11 1-4m32-10 4 2" stroke="#eac9d3" strokeOpacity=".5" strokeLinecap="round" />
        <text y="-1" textAnchor="middle" fill="#301830" fontSize="19" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">紫</text>
        <text y="17" textAnchor="middle" fill="#301830" fontSize="15" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">祭</text>
        <text y="-2" textAnchor="middle" fill="#e1bfab" fontSize="19" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">紫</text>
        <text y="16" textAnchor="middle" fill="#e1bfab" fontSize="15" fontFamily="'Hiragino Mincho ProN','Yu Mincho',serif">祭</text>
      </g>
    </svg>
    <i className="shisai-envelope-spark" /><i className="shisai-envelope-spark" /><i className="shisai-envelope-spark" />
  </div>
}
