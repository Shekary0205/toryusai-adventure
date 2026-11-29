import test from 'node:test'
import assert from 'node:assert/strict'
import { seasoningResult, SEASONING_SHAKE_TARGET } from '../src/potatoSeasoningRules.ts'
import { MORI_MAX_HP, fryTotal, resolveBattleHit } from '../src/potatoFryRules.ts'

test('まぶし度・仕上がり・ダメージは連打数に対応し、過剰入力でも上限を超えない', () => {
  for (const [shakes, coverage, grade, damage] of [[0, 0, 'try', 12], [9, 38, 'try', 24], [10, 42, 'nice', 25], [17, 71, 'nice', 35], [18, 75, 'good', 36], [23, 96, 'good', 43], [24, 100, 'perfect', 44], [1000, 100, 'perfect', 44]]) {
    const result = seasoningResult(shakes)
    assert.equal(result.coverage, coverage)
    assert.equal(result.grade, grade)
    assert.equal(result.damage, damage)
  }
  for (const shakes of [-10, Infinity, NaN]) assert.equal(seasoningResult(shakes).damage, 12)
  for (let i = 1; i <= SEASONING_SHAKE_TARGET; i++) assert.ok(seasoningResult(i).damage >= seasoningResult(i - 1).damage)
})

test('各攻撃力と全27通りの揚げ結果・全25通りの連打数で2回発生して通常戦闘へ戻る', () => {
  for (const attack of [14, 22, 34, 42, 58, 1000]) {
    for (const a of ['perfect', 'good', 'early']) for (const b of ['perfect', 'good', 'late']) for (const c of ['perfect', 'good', 'late']) {
      for (let shakes = 0; shakes <= SEASONING_SHAKE_TARGET; shakes++) {
        let hp = MORI_MAX_HP
        let started = 0
        const seen = []
        let ordinarySinceChallenge = 0
        for (let turn = 0; turn < 60 && hp > 0; turn++) {
          const hit = resolveBattleHit('A10', hp, MORI_MAX_HP, attack, started)
          hp = hit.hp
          ordinarySinceChallenge++
          if (!hit.intermission) continue
          assert.ok(ordinarySinceChallenge > 0)
          seen.push(hit.intermission)
          started++
          const power = hit.intermission === 'frying' ? fryTotal([a, b, c]).damage : seasoningResult(shakes).damage
          const challenge = resolveBattleHit('A10', hp, MORI_MAX_HP, power, started)
          assert.equal(challenge.intermission, null)
          assert.ok(challenge.hp > 0)
          hp = challenge.hp
          ordinarySinceChallenge = 0
        }
        assert.deepEqual(seen, ['frying', 'seasoning'])
        assert.equal(hp, 0)
        assert.ok(ordinarySinceChallenge > 0)
      }
    }
  }
})
