import test from 'node:test'
import assert from 'node:assert/strict'
import { STAIR_DIRECTIONS, STAIR_POINTS, STAIR_GOAL, STUMBLE_DURATION, createStairChase, startStairChase, advanceStairChase, takeStairStep, pauseStairChase } from '../src/councilChaseRules.ts'

const next = state => takeStairStep(state, STAIR_DIRECTIONS[state.step]).state
const climbTo = target => {
  let game = startStairChase(createStairChase())
  while (game.step < target) { game = next(game); game = advanceStairChase(game, .35) }
  return game
}

test('36段の階段は21回折り返し、画面幅に収まる', () => {
  assert.equal(STAIR_GOAL, 36)
  assert.equal(STAIR_POINTS.length, 37)
  for (let i = 0; i < STAIR_GOAL; i++) {
    assert.equal(STAIR_POINTS[i + 1].x - STAIR_POINTS[i].x, STAIR_DIRECTIONS[i] === 'left' ? -52 : 52)
    assert.equal(STAIR_POINTS[i + 1].y - STAIR_POINTS[i].y, -34)
    assert.ok(STAIR_POINTS[i].x >= -52 && STAIR_POINTS[i].x <= 156)
  }
  assert.equal(STAIR_DIRECTIONS.filter((d, i) => i > 0 && d !== STAIR_DIRECTIONS[i - 1]).length, 21)
})

test('正しい向きでだけ一段上り、連打で歩行中の段を飛ばさない', () => {
  const initial = startStairChase(createStairChase())
  const first = takeStairStep(initial, 'right')
  assert.equal(first.state.step, 1)
  assert.equal(takeStairStep(first.state, 'right').outcome, 'ignored')
  const wrong = takeStairStep(initial, 'left')
  assert.equal(wrong.outcome, 'wrong')
  assert.equal(wrong.state.step, 0)
  assert.equal(wrong.state.smoke, initial.smoke)
  assert.ok(wrong.state.cooldown > first.state.cooldown)
})

test('方向ミスの1.6秒間は入力できず、煙だけが時間で近づく', () => {
  const wrong = takeStairStep(startStairChase(createStairChase()), 'left').state
  const locked = advanceStairChase(wrong, 1.2)
  assert.equal(takeStairStep(locked, 'right').outcome, 'ignored')
  assert.equal(locked.step, 0)
  assert.ok(locked.smoke > wrong.smoke)
  const released = advanceStairChase(locked, STUMBLE_DURATION - 1.2 + .01)
  assert.equal(released.stun, 0)
  assert.equal(takeStairStep(released, 'right').state.step, 1)
})

test('開始前と一時停止中は煙も操作も止まり、再開後に再び動く', () => {
  const ready = createStairChase()
  assert.strictEqual(advanceStairChase(ready, 20), ready)
  assert.equal(takeStairStep(ready, 'right').outcome, 'ignored')
  const paused = pauseStairChase(startStairChase(ready), true)
  assert.strictEqual(advanceStairChase(paused, 100), paused)
  assert.equal(takeStairStep(paused, 'right').outcome, 'ignored')
  assert.ok(advanceStairChase(pauseStairChase(paused, false), 1).smoke > paused.smoke)
})

test('煙に追いつかれるとゲームオーバーになり、再挑戦は必ず入口から', () => {
  for (const reached of [0, 11, 12, 23, 24, 35]) {
    const game = reached === 0 ? startStairChase(createStairChase()) : climbTo(reached)
    const caught = advanceStairChase(game, 60)
    assert.equal(caught.phase, 'caught')
    assert.equal(takeStairStep(caught, 'right').outcome, 'ignored')
    const retry = createStairChase()
    assert.equal(retry.step, 0)
    assert.equal(retry.smoke, -8)
    assert.equal(retry.elapsed, 0)
    assert.equal(retry.stun, 0)
    assert.equal(retry.phase, 'ready')
  }
})

test('煙は入力やプレイヤーとの距離にかかわらず、経過時間だけで進む', () => {
  const start = startStairChase(createStairChase())
  const still = advanceStairChase(start, 2)
  let walking = start
  for (let i = 0; i < 5; i++) walking = advanceStairChase(next(walking), .4)
  assert.ok(Math.abs(walking.elapsed - still.elapsed) < 1e-9)
  assert.ok(Math.abs(walking.smoke - still.smoke) < .01)
  assert.equal(advanceStairChase(start, 8).phase, 'caught')
})

test('36段を登り切った時だけ成功し、その後に煙につかまらない', () => {
  const game = climbTo(STAIR_GOAL)
  assert.equal(game.phase, 'won')
  assert.strictEqual(advanceStairChase(game, 100), game)
  assert.equal(takeStairStep(game, 'right').outcome, 'ignored')
})

test('30fpsと120fpsで煙の進み具合が変わらない', () => {
  let slow = startStairChase(createStairChase()), fast = startStairChase(createStairChase())
  for (let i = 0; i < 90; i++) slow = advanceStairChase(slow, 1 / 30)
  for (let i = 0; i < 360; i++) fast = advanceStairChase(fast, 1 / 120)
  assert.ok(Math.abs(slow.smoke - fast.smoke) < .01)
  assert.equal(slow.phase, fast.phase)
})
