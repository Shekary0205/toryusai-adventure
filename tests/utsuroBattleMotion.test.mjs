import test from 'node:test'
import assert from 'node:assert/strict'
import { createUtsuroMotionClock, utsuroPose } from '../src/utsuroBattleMotion.ts'

test('攻撃と被弾は異なる動きになり、終了後は待機姿勢に戻る', () => {
  const idle = utsuroPose(4, undefined, 0, 0)
  const attack = utsuroPose(4, 'attack', .34, 0)
  const hurt = utsuroPose(4, 'hurt', .08, 0)
  assert.ok(attack.surge > .08)
  assert.ok(attack.hand < idle.hand - .2)
  assert.ok(Math.abs(hurt.recoil) > .02)
  assert.equal(hurt.surge, 0)
  assert.deepEqual(utsuroPose(4, 'attack', 2, 0), idle)
  assert.deepEqual(utsuroPose(4, 'hurt', 2, 0), idle)
})

test('確認画面・タブ切替では時計が停止し、同じ攻撃IDの再描画では動作を巻き戻さない', () => {
  const clock = createUtsuroMotionClock()
  clock.step(0, true)
  const attack = { id: 1, kind: 'attack' }
  clock.step(.016, true, attack)
  const before = clock.step(.032, true, attack)
  const paused = clock.step(.04, false, attack)
  const hidden = clock.step(60, false, attack)
  assert.equal(paused.time, before.time)
  assert.equal(hidden.time, before.time)
  const resumed = clock.step(61, true, attack)
  assert.equal(resumed.age, before.age)
  const continued = clock.step(61.016, true, attack)
  assert.ok(continued.age > before.age)
  const next = clock.step(61.032, true, { id: 2, kind: 'hurt' })
  assert.equal(next.age, 0)
  assert.equal(next.kind, 'hurt')
})

test('激化しても姿勢は有限で、動きを抑える設定では静止する', () => {
  for (let t = 0; t < 30; t += .025) {
    for (const kind of [undefined, 'hurt', 'attack']) {
      const pose = utsuroPose(t, kind, t % 3, 2)
      assert.ok(Object.values(pose).every(Number.isFinite))
      assert.ok(Math.abs(pose.lean) < .2)
      assert.ok(Math.abs(pose.head) < .4)
      assert.ok(Math.abs(pose.hand) < .45)
    }
  }
  assert.deepEqual(utsuroPose(20, 'attack', .4, 2, true), utsuroPose(0, undefined, 0, 0, true))
})
