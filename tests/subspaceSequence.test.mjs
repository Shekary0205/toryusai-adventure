import test from 'node:test'
import assert from 'node:assert/strict'
import { SUBSPACE_START, SUBSPACE_END, SUBSPACE_DURATION, subspaceFrame, nextSubspaceBeat } from '../src/subspaceSequence.ts'
import { beginTimeHoleGame, beginUtsuroBattle, pauseTimeHoleGame, stepTimeHoleGame, useTimeHoleBreath } from '../src/timeHoleRules.ts'

test('落下後、意識の消失→応援→現代の記憶→復活→対峙を経て戦闘直前で止まる', () => {
  let game = { ...beginUtsuroBattle(beginTimeHoleGame()), fallTime: 0 }
  const phases = new Set()
  for (let frame = 0; frame < 60 * 115; frame++) {
    game = stepTimeHoleGame(game, 1 / 60, { x: .9, y: .1 })
    if (game.fallTime >= SUBSPACE_START) phases.add(subspaceFrame(game.fallTime - SUBSPACE_START).phase)
  }
  assert.deepEqual([...phases], ['fall', 'void', 'call', 'support', 'memories', 'rise', 'confront', 'ready'])
  assert.equal(game.fallTime, SUBSPACE_END)
  assert.equal(game.phase, 'playing')
  assert.deepEqual(game.shots, [])
  assert.deepEqual(game.hostiles, [])
  assert.equal(subspaceFrame(game.fallTime - SUBSPACE_START).ended, true)
})

test('応援と復活の途中でも一時停止で演出時計が止まり、再開時に飛ばない', () => {
  for (const time of [23.2, 34.5, 64.1, 80]) {
    const game = { ...beginUtsuroBattle(beginTimeHoleGame()), fallTime: SUBSPACE_START + time }
    const paused = pauseTimeHoleGame(game)
    assert.strictEqual(stepTimeHoleGame(paused, 15, game.player), paused)
    assert.strictEqual(useTimeHoleBreath(game), game)
    const resumed = stepTimeHoleGame(pauseTimeHoleGame(paused), 1 / 60, game.player)
    assert.ok(Math.abs(resumed.fallTime - game.fallTime - 1 / 60) < 1e-9)
  }
})

test('台詞送りは物語を順に進め、終端で頭に戻らず決戦直前に留まる', () => {
  let time = 0, last = -1, count = 0
  while (time < SUBSPACE_DURATION) {
    assert.ok(time > last)
    last = time; time = nextSubspaceBeat(time); count++
    assert.ok(count < 30)
  }
  assert.equal(time, SUBSPACE_DURATION)
  assert.equal(nextSubspaceBeat(time), SUBSPACE_DURATION)
  assert.equal(subspaceFrame(-1).phase, 'fall')
  assert.equal(subspaceFrame(NaN).phase, 'fall')
  assert.equal(subspaceFrame(1000).ended, true)
})
