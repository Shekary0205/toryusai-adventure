import test from 'node:test'
import assert from 'node:assert/strict'
import { starLiveHit, judgeRing, ringPattern, ringRadius, starPartyHit, RING_PERFECT_MS, RING_GOOD_MS, RING_APPROACH_MS, STAR_BEAT_MS } from '../src/starLiveRules.ts'

test('強い攻撃でも音波の輪を2回体験してから勝利になる', () => {
  assert.deepEqual(starLiveHit(180, 180, 999, 0), { hp: 126, round: 1 })
  assert.deepEqual(starLiveHit(126, 180, 999, 1), { hp: 63, round: 2 })
  assert.deepEqual(starLiveHit(63, 180, 999, 2), { hp: 0, round: null })
  assert.deepEqual(starLiveHit(180, 180, 0, 0), { hp: 180, round: null })
  assert.deepEqual(starLiveHit(180, 180, -100, 0), { hp: 180, round: null })
  assert.deepEqual(starLiveHit(128, 180, 1, 0), { hp: 127, round: null })
})
test('早押し・遅押しの判定幅は対称で、境界も判定できる', () => {
  for (const sign of [-1, 1]) {
    assert.equal(judgeRing(sign * RING_PERFECT_MS), 'perfect')
    assert.equal(judgeRing(sign * (RING_PERFECT_MS + 1)), 'good')
    assert.equal(judgeRing(sign * RING_GOOD_MS), 'good')
    assert.equal(judgeRing(sign * (RING_GOOD_MS + 1)), 'miss')
  }
  assert.equal(judgeRing(0), 'perfect')
  assert.equal(ringRadius(0), 62, '判定時刻に金色の輪と完全に重なる')
  assert.equal(ringRadius(RING_APPROACH_MS), 140)
})
test('第1幕4連撃から第2幕6連撃になり、連続する判定窓は重ならない', () => {
  for (const round of [1, 2]) {
    const notes = ringPattern(round, STAR_BEAT_MS, 300)
    assert.equal(notes.length, round === 1 ? 4 : 6)
    assert.equal(notes[0], 300 + STAR_BEAT_MS * 4)
    notes.slice(1).forEach((note, i) => assert.ok(note - notes[i] > RING_APPROACH_MS + RING_GOOD_MS))
  }
})
test('失敗ダメージは生存中の味方に一度だけ・HPの下限は0', () => {
  const party = [{hp:0}, {hp:3}, {hp:10}]
  const first = starPartyHit(party, 0, 7)
  assert.deepEqual(first.party, [{hp:0}, {hp:0}, {hp:10}])
  assert.equal(first.damage, 3)
  assert.equal(first.next, 2)
  assert.equal(first.defeated, false)
  assert.deepEqual(party, [{hp:0}, {hp:3}, {hp:10}], '入力を変更しない')
  const second = starPartyHit(first.party, first.next, 15)
  assert.equal(second.damage, 10)
  assert.equal(second.defeated, true)
  assert.equal(starPartyHit(second.party, 0, 7).damage, 0)
  assert.equal(starPartyHit([], 0, 7).defeated, true)
})
