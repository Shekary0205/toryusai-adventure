import test from 'node:test'
import assert from 'node:assert/strict'
import { createSubspaceMusicClock } from '../src/subspaceMusicClock.ts'

test('台詞送りで音楽の拍とメロディーの再生位置を飛ばさない', () => {
  const score = createSubspaceMusicClock()
  let frame
  for (let i = 0; i <= 600; i++) frame = score.update(25, i / 60, true)
  const before = frame
  const after = score.update(80, 601 / 60, true)
  assert.ok(Math.abs(after.elapsed - before.elapsed - 1 / 60) < .00001)
  assert.ok(after.tick - before.tick <= 1)
  assert.ok(after.mix.hope > .95)
  assert.ok(after.mix.threat < .05)
  for (let i = 602; i <= 721; i++) frame = score.update(80, i / 60, true)
  assert.ok(frame.mix.threat > .95)
  assert.ok(frame.mix.hope < .05)
})

test('停止・ミュート・巻き戻し・連打で再生時計をリセットしない', () => {
  const score = createSubspaceMusicClock()
  score.update(30, 0, true)
  for (let i = 1; i <= 100; i++) score.update(30, i / 50, true)
  const paused = score.update(30, 2, false)
  const stopped = score.update(75, 20, false)
  assert.equal(stopped.elapsed, paused.elapsed)
  assert.equal(stopped.newTick, false)
  const resumed = score.update(75, 25, true)
  assert.equal(resumed.elapsed, paused.elapsed)
  const backward = score.update(7, 25.02, true)
  assert.ok(backward.elapsed >= resumed.elapsed)
  assert.ok(backward.mix.hope > .8)
})
