import type { SummonKind } from './pastTakoRules'
import { SUMMON_APPEARANCES } from './gakuyukaiSummons'
import TakoSprite from './TakoSprite'
import type { TakoAction } from './takoMotion'

export default function SummonSprite({ kind, getBeat, action, paused = false }: {
  kind: SummonKind; getBeat: () => number; action?: TakoAction; paused?: boolean
}) {
  if (kind === 'tako') return <TakoSprite getBeat={getBeat} action={action} paused={paused} />
  const guest = SUMMON_APPEARANCES[kind]
  return <div className="summon-sprite" data-kind={kind} data-paused={paused}>
    <div className="summon-sprite-idle"><div className="summon-sprite-action" key={action?.id ?? 'idle'} data-motion={action?.kind}>
      <img src={guest.img} alt={guest.name} draggable={false} />
    </div></div>
  </div>
}
