import test from 'node:test'
import assert from 'node:assert/strict'
import { MEMORY_SHOTS, memoryShotFrame } from '../src/subspaceMemorySequence.ts'

test('記憶は4人に絞り、台詞の切り替えでだけ前後のカットが重なる', () => {
  assert.deepEqual(MEMORY_SHOTS.map(shot => shot.at), [45, 50, 55, 59])
  assert.equal(new Set(MEMORY_SHOTS.map(shot => shot.character)).size, 4)
  for (let t = 44; t <= 64; t += 1 / 60) {
    const visible = MEMORY_SHOTS.map((_, i) => memoryShotFrame(i, t).opacity).filter(opacity => opacity > 0)
    assert.ok(visible.length <= 2, `No group/list montage at ${t}`)
    if (t >= 46 && t <= 62) assert.ok(Math.max(...visible) >= .4, `No blank between cuts at ${t}`)
  }
})

test('台詞送り・巻き戻し・停止でも同じカットになり、立ち上がる前に光へ溶ける', () => {
  for (const t of [45, 48, 50, 50.4, 55, 59.3, 62.5]) {
    const before = MEMORY_SHOTS.map((_, i) => memoryShotFrame(i, t))
    MEMORY_SHOTS.forEach((_, i) => memoryShotFrame(i, 62.9))
    assert.deepEqual(MEMORY_SHOTS.map((_, i) => memoryShotFrame(i, t)), before)
  }
  assert.ok(memoryShotFrame(3, 62.8).opacity < memoryShotFrame(3, 62.4).opacity)
  for (const t of [44, 63, 80]) assert.ok(MEMORY_SHOTS.every((_, i) => memoryShotFrame(i, t).opacity === 0))
})
