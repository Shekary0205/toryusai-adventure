import test from 'node:test'
import assert from 'node:assert/strict'
import { createUtsuroFinaleClock, utsuroFinaleBeat, UTSURO_DEFEAT_MS, UTSURO_TRANSFORM_MS } from '../src/utsuroFinaleSequence.ts'

test('撃破と変身はそれぞれ順番にカットが切り替わる', () => {
  assert.deepEqual([0, 800, 1800, 3600].map(t => utsuroFinaleBeat('defeat', t)), ['last-hit', 'fracture', 'shatter', 'aftermath'])
  assert.deepEqual([0, 1800, 3800, 5800, 7000].map(t => utsuroFinaleBeat('transform', t)), ['gather', 'rupture', 'rebuild', 'eruption', 'second-form'])
})

test('コマは12fpsで保持し、背景タブの時間は加算しない', () => {
  const clock = createUtsuroFinaleClock('transform')
  clock.step(0, true)
  assert.equal(clock.step(40, true).cel, 0)
  assert.equal(clock.step(80, true).cel, 0)
  assert.equal(clock.step(100, true).cel, 1)
  clock.step(100, false)
  assert.equal(clock.step(60100, false).elapsed, 100)
  assert.equal(clock.step(60101, true).elapsed, 100)
  assert.equal(clock.step(60141, true).elapsed, 140)
})

test('音の合図と完了は一度だけ。各演出は独立した時計で開始する', () => {
  for (const [mode, duration, expected] of [
    ['defeat', UTSURO_DEFEAT_MS, ['utsuro-break', 'utsuro-shatter']],
    ['transform', UTSURO_TRANSFORM_MS, ['utsuro-rewind', 'utsuro-break', 'utsuro-rebuild', 'utsuro-awaken']],
  ]) {
    const clock = createUtsuroFinaleClock(mode), sounds = []
    let completed = 0
    for (let now = 0; now <= duration + 1000; now += 20) {
      const frame = clock.step(now, true)
      sounds.push(...frame.sounds); completed += Number(frame.complete)
      if (now < duration) assert.equal(frame.complete, false)
    }
    assert.deepEqual(sounds, expected); assert.equal(completed, 1)
  }
})
