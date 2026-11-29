import test from 'node:test'
import assert from 'node:assert/strict'
import { drawEllieSpecial, resolveEllieSpecial, battleAttackPower, battleDamageTaken, completeEllieEffectTurn } from '../src/ellieSpecialRules.ts'
import { applyDragonFire, applyDragonWind, applyDragonRubble, applyDragonLight } from '../src/dragonBattleRules.ts'
import { applyAmericanBoyPunch } from '../src/americanBoyCounter.ts'
import { applyThrownStar } from '../src/starProjectileRules.ts'
import { UTSURO_ATTACKS, resolveUtsuroAttack } from '../src/utsuroAttacks.ts'
import { resolveMemoryCrisis } from '../src/committeeMemoryRules.ts'

const party = () => [
  { name: '龍', hp: 8, maxHp: 80, power: 14 },
  { name: '猫', hp: 0, maxHp: 36, power: 12 },
  { name: 'エリー', hp: 29, maxHp: 32, power: 10 },
]

test('5種類がそれぞれ20％の確率で選ばれ、連続して同じ効果も出る', () => {
  const counts = Object.fromEntries(['attack', 'heal', 'revive', 'boost', 'shield'].map(effect => [effect, 0]))
  for (let i = 0; i < 1000; i++) counts[drawEllieSpecial(() => i / 1000)]++
  assert.deepEqual(Object.values(counts), [200, 200, 200, 200, 200])
  assert.equal(drawEllieSpecial(() => .4), 'revive')
  assert.equal(drawEllieSpecial(() => .4), 'revive')
})

test('攻撃は攻撃力強化中も固定50ダメージで、味方のHPを変えない', () => {
  const source = resolveEllieSpecial(party(), 'boost').allies
  const result = resolveEllieSpecial(source, 'attack')
  assert.equal(result.damage, 50)
  assert.deepEqual(result.allies, source)
  assert.deepEqual(result.restored, [0, 0, 0])
})

test('全体回復は1人50まで・最大HPまでで、気絶した仲間を復活させない', () => {
  const source = party()
  const result = resolveEllieSpecial(source, 'heal')
  assert.deepEqual(result.allies.map(ally => ally.hp), [58, 0, 32])
  assert.deepEqual(result.restored, [50, 0, 3])
  assert.deepEqual(source, party(), '元のパーティを変更しない')
  assert.equal(result.damage, 0)
})

test('復活は気絶した全員をHP満タンにし、健在・離脱中の仲間を変えない', () => {
  const source = [...party(), { name: '鬼', hp: 0, maxHp: 55, power: 16 }, { name: '留守', hp: 0, maxHp: 40, power: 10, abducted: true }]
  const result = resolveEllieSpecial(source, 'revive')
  assert.deepEqual(result.allies.map(ally => ally.hp), [8, 36, 29, 55, 0])
  assert.match(result.message, /2人/)
  assert.match(resolveEllieSpecial(result.allies, 'revive').message, /いなかった/)
})

test('攻撃力1.5倍は全員に適用され、復活後も有効・重複で増加しない', () => {
  let allies = resolveEllieSpecial(party(), 'boost').allies
  assert.deepEqual(allies.map(battleAttackPower), [21, 18, 15])
  allies = resolveEllieSpecial(allies, 'boost').allies
  allies = resolveEllieSpecial(allies, 'revive').allies
  for (let i = 0; i < 10; i++) allies = completeEllieEffectTurn(allies)
  assert.deepEqual(allies.map(battleAttackPower), [21, 18, 15])
  assert.equal(allies[1].hp, 36)
  assert.deepEqual(party().map(battleAttackPower), [14, 12, 10], '次の戦闘の初期値には持ち越さない')
})

test('無敵は2回答分の全ダメージを防ぎ、3回答目には切れ、必殺では減らない', () => {
  let allies = resolveEllieSpecial(party(), 'shield').allies
  for (let turn = 0; turn < 2; turn++) {
    for (let hit = 0; hit < 3; hit++) assert.equal(battleDamageTaken(allies[0], 999), 0)
    allies = resolveEllieSpecial(allies, 'attack').allies
    assert.equal(allies[0].shieldTurns, 2 - turn)
    allies = completeEllieEffectTurn(allies)
  }
  assert.equal(battleDamageTaken(allies[0], 5), 5)
  assert.equal(battleDamageTaken(allies[0], 999), 8)
  assert.equal(battleDamageTaken(allies[1], 999), 0)
  assert.equal(completeEllieEffectTurn(allies)[0].shieldTurns, 0)
  assert.equal(resolveEllieSpecial(allies, 'shield').allies[0].shieldTurns, 2)
})

test('無敵は龍の全体攻撃・パンチ・星・ウツロ全5技と記憶の危機にも有効', () => {
  const allies = resolveEllieSpecial(party().map(ally => ({ ...ally, hp: ally.maxHp })), 'shield').allies
  for (const attack of [applyDragonFire, applyDragonWind, applyDragonRubble, applyDragonLight]) {
    const result = attack(allies)
    assert.deepEqual(result.allies, allies)
    assert.deepEqual(result.damage, [0, 0, 0])
    assert.equal(result.defeated, false)
  }
  assert.deepEqual(applyAmericanBoyPunch(allies, 1, 999).party, allies)
  assert.equal(applyAmericanBoyPunch(allies, 1, 999).taken, 0)
  assert.deepEqual(applyThrownStar(allies, 2).party, allies)
  assert.equal(applyThrownStar(allies, 2).damage, 0)
  for (const move of UTSURO_ATTACKS) {
    const result = resolveUtsuroAttack(allies, { id: 1, move, target: 0, guarded: false, turn: 1 })
    assert.deepEqual(result.party, allies)
    assert.deepEqual(result.amounts, [0, 0, 0])
  }
  assert.deepEqual(resolveMemoryCrisis(allies, 100).party, allies)
  const expired = completeEllieEffectTurn(completeEllieEffectTurn(allies))
  assert.deepEqual(applyDragonFire(expired).damage, [10, 10, 10])
  assert.ok(resolveUtsuroAttack(expired, { id: 1, move: UTSURO_ATTACKS[0], target: 0, guarded: false, turn: 3 }).amounts.every(amount => amount > 0))
})
