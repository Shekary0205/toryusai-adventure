import { battleDamageTaken } from './ellieSpecialRules.ts'

export const COMMITTEE_MEMORIES = [
  { id: 'internal', department: '内部部門', era: '紫祭の記憶', name: 'ぬくもりの差し入れ', quote: 'おつかれさま。もうひと頑張り、できるように。', description: 'いちばん傷ついた仲間のHPを16回復', color: '#d1b0eb', motif: 'steam' },
  { id: 'external', department: '外部部門', era: 'にぎわいの時代', name: '星をつなぐエール', quote: '会場の外からだって、声は届く！', description: '星の援護射撃でウツロに18ダメージ', color: '#91bfff', motif: 'stars' },
  { id: 'publicity', department: '広報部門', era: '彩りの時代', name: '忘れない色彩', quote: 'この景色を、色あせさせはしない！', description: '14ダメージ ＋ 必殺ゲージ8％', color: '#f799bc', motif: 'paint' },
  { id: 'planning', department: '企画部門', era: '黎明の時代', name: 'とっておきのフィナーレ', quote: 'ここからが、いちばん盛り上がるところ！', description: '三連花火でウツロに22ダメージ', color: '#ffd488', motif: 'fireworks' },
  { id: 'headquarters', department: '本部', era: '紫祭の記憶', name: 'みんなを支える号令', quote: '全員、ここにいる。安心して前を向いて。', description: '戦える仲間全員のHPを8回復', color: '#c6a5ff', motif: 'beacon' },
  { id: 'gate', department: '門部門', era: '創成の時代', name: '明日へ開く門', quote: 'さあ、道は開いた！ その先へ！', description: '記憶の門の衝撃で20ダメージ', color: '#edc086', motif: 'gate' },
  { id: 'secretary', department: '書記部門', era: '手書きの時代', name: '記録は、消えない', quote: 'ちゃんと書いてある。君たちが頑張ったこと。', description: '倒れた仲間1人をHP18で復帰／全員健在なら1人を14回復', color: '#a8caef', motif: 'pages' },
  { id: 'accounting', department: '会計部門', era: 'そろばんの時代', name: '想いの積み立て', quote: '小さな一歩も、足せば大きな力になる。', description: '全員のHPを5回復 ＋ 必殺ゲージ15％', color: '#9cdeb3', motif: 'coins' },
  { id: 'liaison', department: '連絡部門', era: 'これからの時代', name: '時を越えるリレー', quote: '聞こえる？ 未来にも、ちゃんと届いてるよ。', description: '全員のHPを4回復 ＋ 10ダメージ', color: '#93e5e8', motif: 'relay' },
] as const

export type CommitteeMemory = typeof COMMITTEE_MEMORIES[number]
export type CommitteeMemoryId = CommitteeMemory['id']
export type CommitteeMemoryEvent = { id: number; member: CommitteeMemory; rescue: boolean }
export const MEMORY_CRISIS_IMPACT_MS = 1800
// Let the impact settle and hold the HP 1 caption before the rescuer arrives.
export const MEMORY_RESCUE_ENTRY_MS = MEMORY_CRISIS_IMPACT_MS + 4000
export const MEMORY_IMPACT_MS = 1100
export const MEMORY_DURATION_MS = 2900
export const FIRST_MEMORY_RESCUER = COMMITTEE_MEMORIES.find(member => member.id === 'headquarters')!

// The first intervention is a scripted near-defeat, followed by a full rescue.
// Never let a stale callback restart an encounter that has already ended.
export function resolveMemoryCrisis<T extends { hp: number; maxHp: number }>(party: readonly T[], enemyHp: number) {
  const active = enemyHp > 0 && party.some(ally => ally.hp > 0)
  return {
    party: party.map(ally => active ? { ...ally, hp: ally.hp <= 0 ? 1 : ally.hp - battleDamageTaken(ally, ally.hp - 1) } : { ...ally }),
    amounts: party.map(ally => active ? battleDamageTaken(ally, ally.hp - 1) : 0),
  }
}

export function resolveMemoryRescue<T extends { hp: number; maxHp: number }>(party: readonly T[], enemyHp: number, gauge: number) {
  const active = enemyHp > 0 && party.some(ally => ally.hp > 0)
  const restored = party.map(ally => active ? ally.maxHp - ally.hp : 0)
  return {
    party: party.map((ally, i) => ({ ...ally, hp: ally.hp + restored[i] })),
    enemyHp, enemyDamage: 0, gauge, gaugeAdded: 0, restored, revived: null,
  }
}

export function committeeMemoryAvailable(hp: number, maxHp: number) {
  return hp > 0 && hp < maxHp / 2
}

// Draw independently from Utsuro's attack deck. Every department gets a chance,
// and consecutive turns never choose the same memory, including across bags.
export function createCommitteeMemoryDeck(random: () => number = Math.random) {
  let bag: CommitteeMemory[] = [], last: CommitteeMemoryId | undefined
  return { next(): CommitteeMemory {
    if (!bag.length) {
      bag = [...COMMITTEE_MEMORIES]
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
      if (bag[0].id === last) [bag[0], bag[1]] = [bag[1], bag[0]]
    }
    const member = bag.shift()!
    last = member.id
    return member
  } }
}

export function resolveCommitteeMemory<T extends { hp: number; maxHp: number }>(party: readonly T[], enemyHp: number, gauge: number, member: CommitteeMemory) {
  const restored = party.map(() => 0)
  let damage = 0, charge = 0, revived: number | null = null
  const living = party.flatMap((ally, index) => ally.hp > 0 ? [index] : [])
  const weakest = [...living].sort((a, b) => party[a].hp / party[a].maxHp - party[b].hp / party[b].maxHp)[0]
  const heal = (index: number | undefined, amount: number) => {
    if (index !== undefined) restored[index] = Math.min(amount, party[index].maxHp - party[index].hp)
  }
  const healAll = (amount: number) => living.forEach(index => heal(index, amount))
  // A lost battle cannot be rescued by a callback left over from an old scene.
  if (living.length && enemyHp > 0) switch (member.id) {
    case 'internal': heal(weakest, 16); break
    case 'external': damage = 18; break
    case 'publicity': damage = 14; charge = 8; break
    case 'planning': damage = 22; break
    case 'headquarters': healAll(8); break
    case 'gate': damage = 20; break
    case 'secretary': {
      const fallen = party.findIndex(ally => ally.hp <= 0)
      if (fallen >= 0) { heal(fallen, 18); revived = fallen } else heal(weakest, 14)
      break
    }
    case 'accounting': healAll(5); charge = 15; break
    case 'liaison': healAll(4); damage = 10; break
  }
  const enemyDamage = Math.min(Math.max(0, enemyHp), damage)
  const gaugeAdded = Math.min(100 - gauge, charge)
  return {
    party: party.map((ally, index) => ({ ...ally, hp: ally.hp + restored[index] })),
    enemyHp: Math.max(0, enemyHp - enemyDamage), enemyDamage,
    gauge: gauge + gaugeAdded, gaugeAdded, restored, revived,
  }
}

export type CommitteeMemoryResult = Pick<ReturnType<typeof resolveCommitteeMemory>, 'enemyDamage' | 'gaugeAdded' | 'restored' | 'revived'>

export function memoryResultText(result: CommitteeMemoryResult) {
  const healed = result.restored.reduce((sum, amount) => sum + amount, 0)
  const parts = [
    result.revived !== null ? `仲間が復帰！ HP ${result.restored[result.revived]}` : healed ? `HP 合計${healed}回復` : '',
    result.enemyDamage ? `ウツロに${result.enemyDamage}ダメージ` : '',
    result.gaugeAdded ? `必殺ゲージ＋${result.gaugeAdded}％` : '',
  ].filter(Boolean)
  return parts.join(' ／ ') || '仲間のHPは満タン！'
}
