import test from 'node:test'
import assert from 'node:assert/strict'
import { RING_ROUNDS, judgeRingAnswer, ringAnswerTime, timingLoopPoint, timingLoopPath, smoothMorph } from '../src/internalOrderRules.ts'
import { RING_PERFECT_MS, RING_GOOD_MS, STAR_BEAT_MS } from '../src/starLiveRules.ts'

test('正解と輪のタイミングの両方を満たしたときだけ回避する', () => {
  for (const { damage } of RING_ROUNDS) {
    assert.deepEqual(judgeRingAnswer(true, 0, damage), { verdict: 'perfect', damage: 0, charge: 5 })
    assert.deepEqual(judgeRingAnswer(false, 0, damage), { verdict: 'wrong', damage, charge: 0 })
    assert.deepEqual(judgeRingAnswer(true, -300, damage), { verdict: 'early', damage, charge: 0 })
  }
})
test('外部部門と共通の±85ms / ±180msの判定窓を使う', () => {
  for (const offset of [-RING_PERFECT_MS, RING_PERFECT_MS]) assert.equal(judgeRingAnswer(true, offset, 8).verdict, 'perfect')
  for (const offset of [-RING_GOOD_MS, -86, 86, RING_GOOD_MS]) assert.deepEqual(judgeRingAnswer(true, offset, 8), { verdict: 'dodge', damage: 0, charge: 3 })
  assert.equal(judgeRingAnswer(true, -181, 8).verdict, 'early')
  assert.equal(judgeRingAnswer(true, 181, 8).verdict, 'timeout')
})
test('時間切れ・不正な時計は正解しても回避にならない', () => {
  for (const offset of [null, NaN, Infinity, -Infinity, 500]) assert.deepEqual(judgeRingAnswer(true, offset, 8), { verdict: 'timeout', damage: 8, charge: 0 })
})
test('輪の一致を音楽の拍にそろえる', () => {
  for (const { duration } of RING_ROUNDS) for (const beat of [0, .2, 19.86, 125.5]) {
    const arrival = ringAnswerTime(duration, beat)
    assert.ok(arrival >= duration && arrival < duration + STAR_BEAT_MS)
    const dueBeat = beat + arrival / STAR_BEAT_MS
    assert.ok(Math.abs(dueBeat - Math.round(dueBeat)) < 1e-9)
  }
})
test('バーは水平に始まり、継ぎ目のない円に変わる', () => {
  for (const width of [270, 366, 540]) {
    for (let i = 0; i <= 64; i++) {
      const pos = i / 64
      const line = timingLoopPoint(pos, 0, width, 40, 31)
      assert.equal(line.y, 20)
      assert.ok(Math.abs(line.x - (18 + (width - 36) * pos)) < 1e-9)
      const ring = timingLoopPoint(pos, 1, width, 148, 31)
      assert.ok(Math.abs(Math.hypot(ring.x - width / 2, ring.y - 74) - 31) < 1e-9)
    }
    const start = timingLoopPoint(0, 1, width, 148, 31), end = timingLoopPoint(1, 1, width, 148, 31)
    assert.ok(Math.hypot(start.x - end.x, start.y - end.y) < 1e-9)
  }
})
test('変形の全フレームと逆再生で輪郭が連続し、値が破綻しない', () => {
  for (let frame = 0; frame <= 100; frame++) {
    const morph = smoothMorph(frame / 100)
    const path = timingLoopPath(morph, 540, 40 + 108 * morph, 31)
    assert.doesNotMatch(path, /NaN|Infinity/)
    assert.equal((path.match(/L/g) ?? []).length, 64)
    for (const pos of [0, .25, .5, .75, 1]) {
      const now = timingLoopPoint(pos, morph, 540, 148, 31)
      const next = timingLoopPoint(pos, smoothMorph((frame + 1) / 100), 540, 148, 31)
      assert.ok(Math.hypot(now.x - next.x, now.y - next.y) < 12)
    }
  }
})
