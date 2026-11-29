import test from 'node:test'
import assert from 'node:assert/strict'
import { COMMITTEE_MEMORIES, committeeMemoryAvailable, createCommitteeMemoryDeck, resolveCommitteeMemory, resolveMemoryCrisis, resolveMemoryRescue, memoryResultText, MEMORY_CRISIS_IMPACT_MS, MEMORY_RESCUE_ENTRY_MS, MEMORY_IMPACT_MS, MEMORY_DURATION_MS } from '../src/committeeMemoryRules.ts'
import { createCommitteeMemoryClock } from '../src/committeeMemoryClock.ts'
import { createUtsuroAttackClock, createUtsuroAttackDeck } from '../src/utsuroAttacks.ts'

const member = id => COMMITTEE_MEMORIES.find(memory => memory.id === id)
const party = [{ hp: 30, maxHp: 50 }, { hp: 9, maxHp: 36 }, { hp: 0, maxHp: 32 }]

test('HPが厳密に半分未満のときだけ記憶が応える。撃破後は発動しない', () => {
  assert.equal(committeeMemoryAvailable(241, 480), false)
  assert.equal(committeeMemoryAvailable(240, 480), false)
  assert.equal(committeeMemoryAvailable(239, 480), true)
  assert.equal(committeeMemoryAvailable(1, 480), true)
  assert.equal(committeeMemoryAvailable(0, 480), false)
})

test('9部門をランダムに巡回し、ウツロの5攻撃の巡回には影響しない', () => {
  const deck = createCommitteeMemoryDeck(() => 0)
  const enemy = createUtsuroAttackDeck(() => .5), baseline = createUtsuroAttackDeck(() => .5)
  let last
  for (let round = 0; round < 10; round++) {
    const selected = Array.from({ length: 9 }, () => { assert.deepEqual(enemy.next(), baseline.next()); return deck.next() })
    assert.equal(new Set(selected.map(m => m.id)).size, 9)
    assert.notEqual(selected[0].id, last)
    last = selected[8].id
  }
})

test('内部は最も傷ついた1人、本部・会計・連絡は生存者全員を回復', () => {
  assert.deepEqual(resolveCommitteeMemory(party, 100, 30, member('internal')).restored, [0, 16, 0])
  assert.deepEqual(resolveCommitteeMemory(party, 100, 30, member('headquarters')).restored, [8, 8, 0])
  const accounting = resolveCommitteeMemory(party, 100, 95, member('accounting'))
  assert.deepEqual(accounting.restored, [5, 5, 0]); assert.equal(accounting.gaugeAdded, 5); assert.equal(accounting.gauge, 100)
  const liaison = resolveCommitteeMemory(party, 100, 30, member('liaison'))
  assert.deepEqual(liaison.restored, [4, 4, 0]); assert.equal(liaison.enemyDamage, 10)
})

test('書記だけが戦闘不能を復帰させ、全員健在なら傷ついた仲間を回復', () => {
  const revival = resolveCommitteeMemory(party, 100, 0, member('secretary'))
  assert.equal(revival.revived, 2); assert.deepEqual(revival.restored, [0, 0, 18]); assert.equal(revival.party[2].hp, 18)
  assert.match(memoryResultText(revival), /復帰/)
  const healing = resolveCommitteeMemory(party.slice(0, 2), 100, 0, member('secretary'))
  assert.equal(healing.revived, null); assert.deepEqual(healing.restored, [0, 14])
  assert.deepEqual(party.map(a => a.hp), [30, 9, 0])
})

test('攻撃とゲージの実効果は部門ごとに異なり、HP・ゲージ上限を超えない', () => {
  for (const [id, damage, charge] of [['external', 18, 0], ['publicity', 14, 8], ['planning', 22, 0], ['gate', 20, 0]]) {
    const result = resolveCommitteeMemory(party, 50, 0, member(id))
    assert.equal(result.enemyDamage, damage); assert.equal(result.enemyHp, 50 - damage); assert.equal(result.gaugeAdded, charge)
    const lethal = resolveCommitteeMemory(party, 1, 100, member(id))
    assert.equal(lethal.enemyHp, 0); assert.equal(lethal.enemyDamage, 1); assert.equal(lethal.gaugeAdded, 0)
  }
  const full = party.map(a => ({ ...a, hp: a.maxHp }))
  for (const memory of COMMITTEE_MEMORIES) {
    const result = resolveCommitteeMemory(full, 50, 100, memory)
    assert.ok(result.party.every(a => a.hp <= a.maxHp))
    assert.ok(result.restored.every(amount => amount === 0))
    assert.equal(result.gaugeAdded, 0)
  }
})

test('全滅後・勝利後の遅延コールバックは回復も攻撃も発生させない', () => {
  for (const memory of COMMITTEE_MEMORIES) {
    for (const [allies, hp] of [[party.map(a => ({ ...a, hp: 0 })), 20], [party, 0]]) {
      const result = resolveCommitteeMemory(allies, hp, 40, memory)
      assert.deepEqual(result.party, allies)
      assert.equal(result.enemyDamage, 0); assert.equal(result.gaugeAdded, 0)
    }
  }
})

test('大攻撃で全員HP1、本部の救援で全員が全回復。敵HPとゲージは変化しない', () => {
  const crisis = resolveMemoryCrisis(party, 239)
  assert.deepEqual(crisis.party.map(a => a.hp), [1, 1, 1])
  assert.deepEqual(crisis.amounts, [29, 8, 0])
  const rescue = resolveMemoryRescue(crisis.party, 239, 35)
  assert.deepEqual(rescue.party.map(a => a.hp), [50, 36, 32])
  assert.deepEqual(rescue.restored, [49, 35, 31])
  assert.equal(rescue.enemyHp, 239); assert.equal(rescue.gauge, 35)
  assert.deepEqual(party.map(a => a.hp), [30, 9, 0])
  for (const hp of [0, 239]) {
    const defeated = party.map(a => ({ ...a, hp: 0 }))
    assert.deepEqual(resolveMemoryCrisis(defeated, hp).party, defeated)
    assert.deepEqual(resolveMemoryRescue(defeated, hp, 35).party, defeated)
  }
  assert.deepEqual(resolveMemoryCrisis(party, 0).party, party)
  assert.deepEqual(resolveMemoryRescue(party, 0, 35).party, party)
})

test('大攻撃→HP1の間→救援の順序を維持し、背景タブと再開で重複しない', () => {
  const clock = createCommitteeMemoryClock(true)
  clock.step(0, true)
  let now = 0, hits = 0, crises = 0, done = 0, frame
  while (now < MEMORY_RESCUE_ENTRY_MS) {
    now += 16; frame = clock.step(now, true); crises += Number(frame.crisis)
    assert.equal(frame.impact, false)
    if (now < MEMORY_CRISIS_IMPACT_MS) assert.equal(frame.crisis, false)
  }
  assert.equal(crises, 1)
  const before = frame.elapsed
  clock.step(now + 1, false)
  now += 60000
  assert.equal(clock.step(now, true).elapsed, before)
  for (let i = 0; i < 250; i++) { now += 16; frame = clock.step(now, true); crises += Number(frame.crisis); hits += Number(frame.impact); done += Number(frame.complete) }
  assert.equal(crises, 1); assert.equal(hits, 1); assert.equal(done, 1)
  const normal = createCommitteeMemoryClock(false)
  for (let i = 0; i < 250; i++) assert.equal(normal.step(i * 16, true).crisis, false)
})
