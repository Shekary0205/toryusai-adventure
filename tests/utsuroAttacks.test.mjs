import test from 'node:test'
import assert from 'node:assert/strict'
import { UTSURO_ATTACKS, createUtsuroAttackDeck, resolveUtsuroAttack, createUtsuroAttackClock } from '../src/utsuroAttacks.ts'

test('5ターンで全攻撃が出現し、次の巡回との境目も同じ技を続けない', () => {
  for (const random of [() => 0, () => .999, Math.random]) {
    const deck = createUtsuroAttackDeck(random)
    let previous
    for (let round = 0; round < 20; round++) {
      const moves = Array.from({ length: 5 }, () => deck.next())
      assert.equal(new Set(moves.map(move => move.kind)).size, 5)
      assert.notEqual(moves[0].kind, previous)
      previous = moves[4].kind
    }
  }
})

test('単体・全体の対象、正解による軽減、戦闘不能をそれぞれ解決する', () => {
  for (const move of UTSURO_ATTACKS) {
    const party = [{ hp: 50 }, { hp: 36 }, { hp: 0 }]
    const event = { id: 1, move, target: 1, guarded: false, turn: 1 }
    const hit = resolveUtsuroAttack(party, event)
    const guard = resolveUtsuroAttack(party, { ...event, guarded: true })
    assert.equal(hit.amounts[0] > 0, move.all)
    assert.ok(hit.amounts[1] > guard.amounts[1])
    assert.equal(hit.amounts[2], 0)
    assert.deepEqual(party, [{ hp: 50 }, { hp: 36 }, { hp: 0 }])
    assert.equal(hit.defeated, false)
    const lethal = resolveUtsuroAttack([{ hp: 0 }, { hp: 1 }], event)
    assert.equal(lethal.defeated, true)
    assert.deepEqual(lethal.amounts, [0, 1])
    assert.deepEqual(lethal.party, [{ hp: 0 }, { hp: 0 }])
    const deadTarget = resolveUtsuroAttack([{ hp: 50 }, { hp: 0 }], event)
    assert.ok(deadTarget.amounts[0] > 0)
  }
})

test('背景タブで着弾を飛ばさず、復帰しても着弾と完了は一度だけ', () => {
  for (const move of UTSURO_ATTACKS) {
    const clock = createUtsuroAttackClock(move.impactMs, move.durationMs)
    clock.step(0, true)
    let now = 0, impact = 0, complete = 0, frame
    while (now < 500) { now += 16; frame = clock.step(now, true) }
    const before = frame.elapsed
    frame = clock.step(now + 16, false)
    assert.equal(frame.elapsed, before)
    frame = clock.step(now + 60000, false)
    assert.equal(frame.elapsed, before)
    assert.equal(frame.impact, false)
    now += 60016
    assert.equal(clock.step(now, true).elapsed, before)
    for (let i = 0; i < 250; i++) {
      now += 16; frame = clock.step(now, true)
      if (frame.impact) { impact++; assert.ok(frame.elapsed >= move.impactMs); assert.ok(frame.elapsed < move.impactMs + 16) }
      if (frame.complete) { complete++; assert.ok(frame.elapsed >= move.durationMs) }
    }
    assert.equal(impact, 1)
    assert.equal(complete, 1)
  }
})
