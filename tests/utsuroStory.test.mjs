import test from 'node:test'
import assert from 'node:assert/strict'
import { utsuroStoryAtTurn, resolveUtsuroSupport, UTSURO_SUPPORT } from '../src/utsuroStoryRules.ts'
import { createUtsuroAttackClock } from '../src/utsuroAttacks.ts'

test('3・4・6ターン目だけ会話が入り、同じターンの必殺技や援護では繰り返さない', () => {
  const seen = new Set(), events = []
  for (let turn = 1; turn <= 10; turn++) {
    const scene = utsuroStoryAtTurn(turn, seen)
    if (!scene) continue
    events.push([turn, scene.id, scene.support])
    seen.add(scene.id)
    assert.equal(utsuroStoryAtTurn(turn, seen), null)
  }
  assert.deepEqual(events, [[3, 'struggle', undefined], [4, 'oni-arrival', 'oni'], [6, 'dragon-arrival', 'dragon']])
  assert.equal(utsuroStoryAtTurn(3, new Set()).id, 'struggle', '再挑戦は新しい会話履歴で開始する')
})

test('鬼とドラゴンの援護は敵HPだけを減らし、致死ダメージを残りHPに丸める', () => {
  assert.deepEqual(resolveUtsuroSupport(480, 'oni'), { hp: 432, damage: 48 })
  assert.deepEqual(resolveUtsuroSupport(432, 'dragon'), { hp: 360, damage: 72 })
  assert.deepEqual(resolveUtsuroSupport(12, 'dragon'), { hp: 0, damage: 12 })
  assert.deepEqual(resolveUtsuroSupport(0, 'oni'), { hp: 0, damage: 0 })
})

test('援護の着弾と終了は表示時間に同期し、非表示中は進まず、着弾は一度だけ', () => {
  for (const move of Object.values(UTSURO_SUPPORT)) {
    const clock = createUtsuroAttackClock(move.impactMs, move.durationMs)
    let now = 0, hits = 0, completions = 0
    for (; now < 800; now += 20) clock.step(now, true)
    clock.step(now, false)
    now += 10000
    const resumed = clock.step(now, true)
    assert.equal(resumed.impact, false)
    for (let i = 0; i < 250; i++) {
      now += 20
      const tick = clock.step(now, true)
      hits += Number(tick.impact); completions += Number(tick.complete)
      if (tick.impact) assert.ok(tick.elapsed >= move.impactMs && tick.elapsed < move.durationMs)
    }
    assert.equal(hits, 1); assert.equal(completions, 1)
  }
})
