import test from 'node:test'
import assert from 'node:assert/strict'
import { createDragonStory, hitDragonStory, DRAGON_STORY_CHECKPOINTS, DRAGON_FINAL_QUESTION, DRAGON_SCENE_MS } from '../src/dragonStoryRules.ts'
import { createDragonBattle, completeDragonTurn } from '../src/dragonBattleRules.ts'

test('途中の見せ場でダメージを切り捨てず、背景をそのまま進める', () => {
  const initial = createDragonStory()
  const hit = hitDragonStory(initial, 220, 220, 100, 'answer')
  assert.equal(hit.hp, 120, '城壁への到達でも余剰ダメージを保つ')
  assert.equal(hit.state.completed, 2)
  assert.equal(hit.state.finalReady, false)
  assert.deepEqual(initial, createDragonStory(), '入力状態を変更しない')
  const next = hitDragonStory(hit.state, hit.hp, 220, 10, 'answer')
  assert.equal(next.hp, 113, '演出の完了通知を待たず次の攻撃を受け付ける')
  assert.equal(next.state.wallCracks, 1)
})

test('大ダメージは途中の見せ場をまとめて通過し、最後の問いだけを残す', () => {
  for (const source of ['special', 'answer']) {
    const hit = hitDragonStory(createDragonStory(), 220, 220, 9999, source)
    assert.equal(hit.hp, Math.round(220 * .16))
    assert.equal(hit.state.completed, DRAGON_STORY_CHECKPOINTS.length)
    assert.equal(hit.state.finalReady, true)
    assert.equal(hitDragonStory(hit.state, hit.hp, 220, 9999, 'special').hp, hit.hp)
    assert.equal(hitDragonStory(hit.state, hit.hp, 220, 1, 'answer').hp, 0)
  }
})

test('各境界を越えると、その回答内で背景が切り替わる', () => {
  let state = createDragonStory(), hp = 220
  for (let i = 0; i < DRAGON_STORY_CHECKPOINTS.length; i++) {
    const threshold = Math.round(220 * DRAGON_STORY_CHECKPOINTS[i].ratio)
    while (hp > threshold + 1) {
      const hit = hitDragonStory(state, hp, 220, 1, 'answer')
      state = hit.state; hp = hit.hp
    }
    assert.equal(state.completed, i)
    const hit = hitDragonStory(state, hp, 220, 1, 'answer')
    state = hit.state; hp = hit.hp
    assert.equal(hp, threshold)
    assert.equal(state.completed, i + 1)
    assert.equal(state.finalReady, i === 3)
  }
})

test('城壁は二つの正解でほどけ、以後は通常の威力に戻る', () => {
  const guarded = { ...createDragonStory(), completed: 2 }
  const special = hitDragonStory(guarded, 141, 220, 10, 'special')
  assert.equal(special.hp, 134)
  assert.equal(special.state.wallCracks, 0)
  const first = hitDragonStory(guarded, 141, 220, 10, 'answer')
  assert.equal(first.hp, 134)
  assert.equal(first.state.wallCracks, 1)
  const second = hitDragonStory(first.state, first.hp, 220, 10, 'answer')
  assert.equal(second.hp, 127)
  assert.equal(second.state.wallCracks, 2)
  assert.equal(hitDragonStory(second.state, second.hp, 220, 10, 'answer').hp, 117)
})

test('龍縛は二回答で一度だけ発動し、背景の進行には依存しない', () => {
  const breath1 = completeDragonTurn(createDragonBattle(), 200, true)
  const story = hitDragonStory(createDragonStory(), 200, 220, 100, 'answer')
  const breath2 = completeDragonTurn(breath1.state, story.hp, true)
  assert.equal(breath2.breathe, true)
  assert.equal(story.state.completed, 2)
  assert.equal(completeDragonTurn(breath2.state, story.hp, true).breathe, false)
})

test('無効な攻撃・撃破後は状態を進めない。再戦は初期状態から', () => {
  for (const damage of [0, -1, NaN, Infinity]) {
    const initial = createDragonStory()
    assert.deepEqual(hitDragonStory(initial, 220, 220, damage, 'answer'), { state: initial, hp: 220 })
  }
  assert.deepEqual(hitDragonStory(createDragonStory(), 0, 220, 100, 'answer').state, createDragonStory())
  assert.equal(createDragonStory().finalReady, false)
  assert.equal(new Set(DRAGON_FINAL_QUESTION.choices).size, 4)
  assert.ok(DRAGON_FINAL_QUESTION.choices.includes(DRAGON_FINAL_QUESTION.answer))
})

test('全画面の自動演出は登場と決着のみ短くし、手紙は自動で閉じない', () => {
  assert.deepEqual(Object.keys(DRAGON_SCENE_MS).sort(), ['arrival', 'letter', 'resolve'])
  assert.ok(DRAGON_SCENE_MS.arrival <= 2500)
  assert.ok(DRAGON_SCENE_MS.resolve <= 3000)
  assert.equal(DRAGON_SCENE_MS.letter, Infinity)
})
