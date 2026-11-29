import test from 'node:test'
import assert from 'node:assert/strict'
import { createFryZones, FRY_ROUNDS, MORI_MAX_HP, judgeFry, fryTotal, resolveBattleHit } from '../src/potatoFryRules.ts'

test('成功帯は毎回違う位置に移り、幅と大成功判定を保つ', () => {
  const patterns = new Set()
  for (let seed = 1; seed <= 100; seed++) {
    let state = seed
    const zones = createFryZones(() => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 2 ** 32
    })
    assert.equal(zones.length, FRY_ROUNDS)
    assert.equal(new Set(zones.map(zone => zone.start)).size, FRY_ROUNDS)
    patterns.add(zones.map(zone => zone.start).join(','))
    zones.forEach((zone, i) => {
      assert.ok(zone.start >= 20 && zone.end <= 95)
      assert.equal(zone.end - zone.start, 24)
      assert.equal(zone.perfectEnd - zone.perfectStart, 9)
      if (i) assert.ok(Math.abs(zone.start - zones[i - 1].start) >= 14)
      for (const [progress, expected] of [[0, 'early'], [zone.start - .01, 'early'], [zone.start, 'good'], [zone.perfectStart - .01, 'good'], [zone.perfectStart, 'perfect'], [zone.perfectEnd, 'perfect'], [zone.perfectEnd + .01, 'good'], [zone.end, 'good'], [zone.end + .01, 'late'], [100, 'late']]) {
        assert.equal(judgeFry(progress, zone), expected)
      }
    })
  }
  assert.ok(patterns.size > 3, '毎回同じ順番にはならない')
})

test('揚げ判定は金色・白色の帯の境界と一致し、放置は揚げすぎになる', () => {
  for (const [progress, expected] of [[0, 'early'], [59.99, 'early'], [60, 'good'], [67.99, 'good'], [68, 'perfect'], [77, 'perfect'], [77.01, 'good'], [84, 'good'], [84.01, 'late'], [100, 'late']]) {
    assert.equal(judgeFry(progress), expected, `${progress}%`)
  }
})

test('揚げるチャレンジの最大は48、全PERFECTだけ6ボーナス', () => {
  assert.deepEqual(fryTotal(['perfect', 'perfect', 'perfect']), { base: 42, bonus: 6, damage: 48 })
  assert.equal(fryTotal(['good', 'good', 'good']).damage, 30)
  assert.equal(fryTotal(['early', 'late', 'late']).damage, 12)
  assert.equal(fryTotal(['perfect', 'good', 'early']).damage, 28)
  assert.equal(fryTotal(['perfect', 'perfect']).bonus, 0)
})

test('すけっとは75%で揚げる、40%で味付けをそれぞれ一度だけ発動', () => {
  assert.deepEqual(resolveBattleHit('A10', 320, MORI_MAX_HP, 79, 0), { hp: 241, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', 241, MORI_MAX_HP, 1, 0), { hp: 240, intermission: 'frying' })
  assert.deepEqual(resolveBattleHit('A10', 260, MORI_MAX_HP, 42, 0), { hp: 240, intermission: 'frying' })
  assert.deepEqual(resolveBattleHit('A10', 171, MORI_MAX_HP, 42, 1), { hp: 129, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', 170, MORI_MAX_HP, 42, 1), { hp: 128, intermission: 'seasoning' })
  assert.deepEqual(resolveBattleHit('A10', 128, MORI_MAX_HP, 42, 2), { hp: 86, intermission: null })
})

test('通常攻撃・必殺技がどんなに強くても未体験のチャレンジを飛ばさない', () => {
  for (const damage of [80, 130, 320, 1000]) {
    assert.deepEqual(resolveBattleHit('A10', 260, MORI_MAX_HP, damage, 0), { hp: 240, intermission: 'frying' })
    assert.deepEqual(resolveBattleHit('A10', 180, MORI_MAX_HP, damage, 1), { hp: 128, intermission: 'seasoning' })
  }
  assert.deepEqual(resolveBattleHit('A10', 42, MORI_MAX_HP, 42, 2), { hp: 0, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', 0, MORI_MAX_HP, 42, 0), { hp: 0, intermission: null })
})

test('両チャレンジの最高評価後も通常戦闘が続く', () => {
  const first = resolveBattleHit('A10', 240, MORI_MAX_HP, fryTotal(['perfect', 'perfect', 'perfect']).damage, 1)
  assert.deepEqual(first, { hp: 192, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', first.hp, MORI_MAX_HP, 42, 1), { hp: 150, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', 128, MORI_MAX_HP, 44, 2), { hp: 84, intermission: null })
  assert.deepEqual(resolveBattleHit('A10', 84, MORI_MAX_HP, 42, 2), { hp: 42, intermission: null })
})

test('もりプロ以外の戦闘はHP閾値やダメージを変更しない', () => {
  for (const room of ['A6', 'C4', 'B2', 'A1']) {
    assert.deepEqual(resolveBattleHit(room, 80, 120, 20, 0), { hp: 60, intermission: null })
    assert.deepEqual(resolveBattleHit(room, 65, 120, 20, 0), { hp: 45, intermission: null })
    assert.deepEqual(resolveBattleHit(room, 20, 120, 42, 0), { hp: 0, intermission: null })
  }
})
