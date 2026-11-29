import './pastTimePassage.css'

export default function PastTimePassage({ immersive = false }: { immersive?: boolean }) {
  return <div className={`past-time-passage ${immersive ? 'past-time-passage--immersive' : 'past-time-passage--memories'}`} aria-hidden="true">
    <div className="past-time-passage-tunnel"/>
    {['紫祭','藤龍祭','未来の祭り'].map((name,i)=><div key={name} className={`past-time-memory past-time-memory--${i}`}>
      <svg viewBox="0 0 260 175" fill="none">
        <path d="M10 150L45 90H215L250 150Z" fill="#646b7766"/>
        <path d="M20 50H240M25 50l18 22 18 -22 18 22 18 -22 18 22 18 -22 18 22 18 -22 18 22 18 -22 18 22 18 -22" stroke="#dec894" strokeWidth="2"/>
        <path d="M34 135V86H108V135M153 135V86H228V135" fill={['#7e5653','#526a80','#63745f'][i]} stroke="#f0dcac"/>
        <path d="M27 86L42 69H102L115 86ZM146 86L161 69H222L235 86Z" fill="#b3a080"/>
        {[62,124,182,210].map((x,j)=><g key={x} stroke="#f3e7bf" strokeWidth="4" strokeLinecap="round"><circle cx={x} cy={117+j%2*13} r="5" fill="#f3e7bf"/><path d={`M${x} ${124+j%2*13}v17m0 -11l-9 -${j%2?9:2}m9 2l10 -10m-10 19l-5 10m5 -10l5 10`}/></g>)}
      </svg><span>{name}</span>
    </div>)}
  </div>
}
