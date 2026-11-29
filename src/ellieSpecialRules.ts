export type HealTarget = 'all' | 'weakest' | 'self'
export interface SpecialHealing { power: number; target: HealTarget }
export type AllySpecial = { name: string; description?: string; gaugeGain?: number; effect?: 'potato-paw' } & (
  | { kind: 'attack'; power: number; healing?: SpecialHealing }
  | { kind: 'heal'; power: number; target?: HealTarget }
  | { kind: 'random' }
)

export interface BattleAllyEffects {
  attackMultiplier?: number
  shieldTurns?: number
}

export const ELLIE_SPECIAL_EFFECTS = ['attack', 'heal', 'revive', 'boost', 'shield'] as const
export type EllieSpecialEffect = typeof ELLIE_SPECIAL_EFFECTS[number]
export const ELLIE_SPECIAL_DESCRIPTION = '各20％：敵1人に50ダメージ／味方全員を50回復／気絶した仲間全員をHP満タンで復活／味方全員の攻撃力1.5倍（戦闘中・重複なし）／味方全員が2ターンダメージ無効'

export function drawEllieSpecial(random: () => number = Math.random): EllieSpecialEffect {
  return ELLIE_SPECIAL_EFFECTS[Math.min(4, Math.max(0, Math.floor(random() * 5)))]
}

// Every damage source uses the same shield check, including delayed and multi-hit attacks.
export function battleDamageTaken(ally: ({ hp: number } & BattleAllyEffects) | undefined, damage: number) {
  return !ally || (ally.shieldTurns ?? 0) > 0 ? 0 : Math.min(Math.max(0, ally.hp), Math.max(0, damage))
}

export function battleAttackPower(ally: { power: number } & BattleAllyEffects) {
  return ally.power * (ally.attackMultiplier ?? 1)
}

// Call once after a question AND all of its counters/intermissions finish. Free specials do not count.
export function completeEllieEffectTurn<T extends BattleAllyEffects>(party: readonly T[]): T[] {
  return party.map(ally => (ally.shieldTurns ?? 0) > 0 ? { ...ally, shieldTurns: ally.shieldTurns! - 1 } : ally)
}

export function resolveEllieSpecial<T extends { hp: number; maxHp: number; abducted?: boolean } & BattleAllyEffects>(
  party: readonly T[], effect: EllieSpecialEffect = drawEllieSpecial(),
) {
  const restored = party.map(ally => ally.abducted ? 0
    : effect === 'heal' && ally.hp > 0 ? Math.min(50, ally.maxHp - ally.hp)
    : effect === 'revive' && ally.hp <= 0 ? ally.maxHp - ally.hp : 0)
  const allies = party.map((ally, index) => ({ ...ally, hp: ally.hp + restored[index],
    ...(effect === 'boost' ? { attackMultiplier: 1.5 } : {}),
    ...(effect === 'shield' ? { shieldTurns: 2 } : {}),
  }))
  const healed = restored.reduce((sum, amount) => sum + amount, 0)
  const revived = restored.filter(amount => amount > 0).length
  const message = effect === 'attack' ? '敵1人に50ダメージ！'
    : effect === 'heal' ? healed > 0 ? `味方全員を50回復！ 合計${healed}回復！` : '味方のHPは満タン！'
    : effect === 'revive' ? revived > 0 ? `気絶していた仲間${revived}人がHP満タンで復活！` : '気絶している仲間はいなかった！'
    : effect === 'boost' ? '味方全員の攻撃力が1.5倍！ この戦闘中ずっと有効！'
    : '味方全員が2ターン、ダメージを受けなくなった！'
  return { allies, effect, restored, damage: effect === 'attack' ? 50 : 0, message }
}
