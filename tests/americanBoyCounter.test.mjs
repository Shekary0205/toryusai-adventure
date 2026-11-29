import test from 'node:test'
import assert from 'node:assert/strict'
import { applyAmericanBoyPunch } from '../src/americanBoyCounter.ts'

test('パンチは狙った仲間だけに当たり、HPを0未満にしない', () => {
  const party = [{ hp: 0 }, { hp: 5 }, { hp: 32 }]
  const hit = applyAmericanBoyPunch(party, 1, 9)
  assert.deepEqual(hit.party, [{ hp: 0 }, { hp: 0 }, { hp: 32 }])
  assert.equal(hit.taken, 5)
  assert.equal(hit.defeated, false)
  assert.deepEqual(party, [{ hp: 0 }, { hp: 5 }, { hp: 32 }])
})

test('最後の仲間が倒れた着弾で全滅を判定する', () => {
  const first = applyAmericanBoyPunch([{ hp: 0 }, { hp: 10 }, { hp: 0 }], 1, 9)
  assert.equal(first.defeated, false)
  const last = applyAmericanBoyPunch(first.party, 1, 9)
  assert.equal(last.taken, 1)
  assert.equal(last.defeated, true)
  assert.equal(applyAmericanBoyPunch(last.party, 1, 9).taken, 0)
})
