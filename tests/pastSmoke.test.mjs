import test from 'node:test'
import assert from 'node:assert/strict'
import { PAST_SMOKE_IDS, createSmokeGame, startSmokeGame, advanceSmokeGame, strikeSmoke, replaySmokeMemory, revealedSmokeLight, smokePurity, smokePulseQuality, PULSE_PERIOD, PULSE_TARGET } from '../src/pastSmokeRules.ts'
import { emptyPastProgress, clearPastSmoke, pastSmokeComplete, purifiedSmokeIds, readPastProgress, clearPastStop, pastLockReason, nextPastStop } from '../src/pastStoryProgress.ts'

const permutations = xs => xs.length ? xs.flatMap((x, i) => permutations(xs.filter((_, j) => i !== j)).map(rest => [x, ...rest])) : [[]]
test('3地点を任意の順で浄化したときだけ入口を開く。重複クリアで水増ししない', () => {
  for (const order of permutations(PAST_SMOKE_IDS)) {
    let state = emptyPastProgress()
    for (const id of order) {
      assert.ok(pastLockReason('PAST-GATE', state))
      assert.equal(nextPastStop(state), undefined)
      assert.strictEqual(clearPastStop(state, 'PAST-GATE'), state)
      state = clearPastSmoke(state, id)
      assert.strictEqual(clearPastSmoke(state, id), state)
      assert.deepEqual(readPastProgress(JSON.parse(JSON.stringify(state))), state)
    }
    assert.equal(pastSmokeComplete(state), true)
    assert.equal(pastLockReason('PAST-GATE', state), null)
    assert.equal(nextPastStop(state).id, 'PAST-GATE')
    assert.ok(clearPastStop(state, 'PAST-GATE').cleared.includes('PAST-GATE'))
  }
})
test('保存の途中進行を復元し、不正ID・重複・先取り入口を取り除き、旧セーブは維持する', () => {
  const fresh = emptyPastProgress()
  assert.strictEqual(clearPastSmoke(fresh, 'bogus'), fresh)
  const indoor = { ...fresh, activeMap: 'indoor' }
  assert.strictEqual(clearPastSmoke(indoor, 'wind'), indoor)
  const partial = readPastProgress({ cleared: ['PAST-GATE', 'PAST-HQ'], smokeCleared: ['wind', 'wind', 'bogus'], activeMap: 'indoor' })
  assert.deepEqual(partial, { ...fresh, smokeCleared: ['wind'] })
  const old = readPastProgress({ cleared: ['PAST-GATE', 'PAST-HQ'], activeMap: 'indoor' })
  assert.deepEqual(old.cleared, ['PAST-GATE', 'PAST-HQ'])
  assert.deepEqual(purifiedSmokeIds(old), PAST_SMOKE_IDS)
  assert.equal(old.activeMap, 'indoor')
  assert.equal(pastSmokeComplete(readPastProgress({ cleared: [] })), false)
})
test('風：12個の核を3波にわたり払う必要があり、連打・時間切れではクリアしない', () => {
  let game = createSmokeGame('wind')
  assert.strictEqual(strikeSmoke(game), game)
  game = startSmokeGame(game)
  for (let wave = 0; wave < 3; wave++) {
    assert.equal(game.round, wave)
    for (let i = 0; i < 4; i++) {
      game = strikeSmoke(game, i)
      if (i < 3) assert.strictEqual(strikeSmoke(game, i), game)
    }
  }
  assert.equal(game.phase, 'cleared'); assert.equal(smokePurity(game), 1)
  assert.strictEqual(strikeSmoke(game, 0), game)
  const expired = advanceSmokeGame(startSmokeGame(createSmokeGame('wind')), 45001)
  assert.equal(expired.phase, 'failed'); assert.strictEqual(strikeSmoke(expired), expired)
})
test('響：実際の輪の位置で判定し、一周期に1回だけ、4成功で浄化', () => {
  assert.equal(smokePulseQuality(PULSE_PERIOD * PULSE_TARGET), 'perfect')
  assert.equal(smokePulseQuality(PULSE_PERIOD * (PULSE_TARGET + .08)), 'hit')
  assert.equal(smokePulseQuality(0), 'miss')
  let game = strikeSmoke(startSmokeGame(createSmokeGame('pulse')))
  assert.equal(game.hits, 0)
  const first = advanceSmokeGame(game, 1728)
  assert.strictEqual(strikeSmoke(first), first, '失敗直後に同じ輪を連打して成功しない')
  for (let i = 1; i <= 4; i++) {
    game = advanceSmokeGame(game, (i * PULSE_PERIOD + 1728) - game.elapsed)
    game = strikeSmoke(game)
  }
  assert.equal(game.phase, 'cleared')
})
test('結：デモ中は入力不可。順序一致でのみ進行し、誤答3回で再挑戦', () => {
  let game = startSmokeGame(createSmokeGame('memory', () => .4))
  assert.strictEqual(strikeSmoke(game, 0), game)
  assert.equal(revealedSmokeLight(advanceSmokeGame(game, 750)), game.sequences[0][0])
  assert.equal(revealedSmokeLight(advanceSmokeGame(game, 1350)), null)
  for (let round = 0; round < 3; round++) {
    game = advanceSmokeGame(game, 6000)
    const replay = replaySmokeMemory(game)
    assert.equal(replay.phase, 'showing'); assert.equal(replay.mistakes, 0)
    for (const id of game.sequences[round]) game = strikeSmoke(game, id)
  }
  assert.equal(game.phase, 'cleared'); assert.equal(smokePurity(game), 1)
  let fail = startSmokeGame(createSmokeGame('memory'))
  for (let i = 0; i < 3; i++) {
    fail = advanceSmokeGame(fail, 6000)
    fail = strikeSmoke(fail, (fail.sequences[0][0] + 1) % 4)
  }
  assert.equal(fail.phase, 'failed')
})
