import test from 'node:test'
import assert from 'node:assert/strict'
import { beginTimeHoleGame, createTimeHoleGame, pauseTimeHoleGame, segmentHitsCircle, stepTimeHoleGame, useTimeHoleBreath } from '../src/timeHoleRules.ts'
import { dragonLength, flightBounds, playerHitPoint, timeHoleViewport } from '../src/timeHoleLayout.ts'

const target = { x: .32, y: .5 }
const enemy = (overrides = {}) => ({ id: 1, x: .6, y: .5, baseY: .5, hp: 1, maxHp: 1, kind: 'wisp', seed: 0, age: 0, speed: 0, fireIn: 99, flash: 0, ...overrides })
const advance = (game, seconds, input = target) => {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) game = stepTimeHoleGame(game, 1 / 60, input, () => .5)
  return game
}

test('開始前・一時停止・終了後は時間も弾も止まり、再開で動く', () => {
  for (const phase of ['ready', 'paused', 'over']) {
    const game = { ...createTimeHoleGame(), phase }
    assert.strictEqual(stepTimeHoleGame(game, 10, target), game)
    assert.strictEqual(useTimeHoleBreath(game), game)
  }
  const paused = pauseTimeHoleGame(advance(beginTimeHoleGame(), 1))
  assert.equal(paused.phase, 'paused')
  assert.ok(advance(pauseTimeHoleGame(paused), 1).distance > paused.distance)
})

test('射撃は右へ飛ぶ実弾。遠くの敵には発射した瞬間には当たらない', () => {
  const start = { ...beginTimeHoleGame(), spawnClock: 10, enemies: [enemy({ x: .85, kind: 'crystal' })] }
  const first = stepTimeHoleGame(start, .01, target)
  assert.equal(first.kills, 0)
  assert.ok(first.shots[0].x > first.player.x)
  assert.equal(first.shots[0].y, first.player.y)
  const later = advance(first, .7)
  assert.equal(later.kills, 1)
  assert.equal(start.enemies[0].hp, 1, 'previous state is unchanged')
})

test('横へ進む弾は同じ高さの手前の敵だけに当たり、貫通しない', () => {
  const start = { ...beginTimeHoleGame(), spawnClock: 10, shotClock: 1, shots: [{ x: .52, y: .5, age: 0 }],
    enemies: [enemy({ id: 2, x: .59 }), enemy({ id: 1, x: .56 }), enemy({ id: 3, x: .55, y: .75, baseY: .75 })] }
  const hit = stepTimeHoleGame(start, .05, target)
  assert.equal(hit.kills, 1)
  assert.deepEqual(hit.enemies.map(e => e.id), [2, 3])
  assert.equal(hit.shots.length, 0)
  assert.equal(start.shots[0].x, .52)
})

test('高速の弾と動く敵はフレーム間の軌跡でも当たり判定する', () => {
  assert.ok(segmentHitsCircle(0, .5, 1, .5, .5, .5, .01))
  assert.ok(!segmentHitsCircle(0, .5, 1, .5, .5, .6, .01))
  const game = stepTimeHoleGame({ ...beginTimeHoleGame(), spawnClock: 10, shotClock: 1,
    enemies: [enemy({ x: .58, speed: .7 })], shots: [{ x: .53, y: .5, age: 0 }] }, .05, target)
  assert.equal(game.kills, 1)
})

test('結晶は4発で壊れ、撃破チェーンで得点倍率が上がる', () => {
  let game = { ...beginTimeHoleGame(), combo: 4, spawnClock: 10, shotClock: 1, enemies: [enemy({ kind: 'crystal', hp: 4, maxHp: 4 })] }
  for (let i = 0; i < 4; i++) {
    game = stepTimeHoleGame({ ...game, shots: [{ x: .585, y: .5, age: 0 }] }, .02, target)
    assert.equal(game.kills, i === 3 ? 1 : 0)
  }
  assert.equal(game.score, 360)
  assert.equal(game.combo, 5)
})

test('結晶は予告時間の後に左向きの狙い弾を撃ち、回避できる', () => {
  const ready = { ...beginTimeHoleGame(), spawnClock: 10, shotClock: 10, enemies: [enemy({ kind: 'crystal', hp: 4, maxHp: 4, fireIn: .3, x: .8 })] }
  let game = advance(ready, .2)
  assert.equal(game.hostiles.length, 0)
  game = advance(game, .15)
  assert.equal(game.hostiles.length, 1)
  assert.ok(game.hostiles[0].vx < 0)
  const dodged = advance(game, 3, { x: .32, y: .12 })
  assert.equal(dodged.hp, 5)
})

test('金色の縁は射撃・接触で回収でき、龍気が回復する', () => {
  const shot = stepTimeHoleGame({ ...beginTimeHoleGame(), spawnClock: 10, shotClock: 1, energy: 30,
    enemies: [enemy({ kind: 'memory' })], shots: [{ x: .585, y: .5, age: 0 }] }, .02, target)
  assert.ok(shot.energy > 53)
  assert.equal(shot.score, 50)
  assert.equal(shot.kills, 0)
  const point = playerHitPoint(target, 2.5)
  const contact = stepTimeHoleGame({ ...beginTimeHoleGame(), spawnClock: 10, shotClock: 1, energy: 30,
    enemies: [enemy({ ...point, baseY: point.y, kind: 'memory' })] }, .01, target)
  assert.equal(contact.hp, 5)
  assert.equal(contact.score, 50)
})

test('接触・敵弾で被弾し、無敵時間中は多重被弾しない。体力0で終了', () => {
  const point = playerHitPoint(target, 2.5)
  const danger = enemy({ ...point, baseY: point.y })
  let game = stepTimeHoleGame({ ...beginTimeHoleGame(), hp: 2, combo: 6, spawnClock: 10, shotClock: 1, enemies: [danger, { ...danger, id: 2 }] }, .01, target)
  assert.equal(game.hp, 1)
  assert.equal(game.combo, 0)
  game = stepTimeHoleGame({ ...game, hostiles: [{ ...point, vx: -.3, vy: 0, age: 0 }] }, .01, target)
  assert.equal(game.hp, 1)
  game = stepTimeHoleGame({ ...game, invincible: 0, hostiles: [{ ...point, vx: -.3, vy: 0, age: 0 }] }, .01, target)
  assert.equal(game.hp, 0)
  assert.equal(game.phase, 'over')
  assert.strictEqual(stepTimeHoleGame(game, 1, target), game)
})

test('ブレスは画面内の敵と敵弾を一掃。画面外の次の編隊を消さず、連発もできない', () => {
  const start = { ...beginTimeHoleGame(), enemies: [enemy(), enemy({ id: 2, kind: 'crystal', hp: 4, maxHp: 4 }), enemy({ id: 3, x: 1.4 })], hostiles: [{ x: .7, y: .5, vx: -.1, vy: 0, age: 0 }] }
  const game = useTimeHoleBreath(start)
  assert.deepEqual(game.enemies.map(e => e.id), [3])
  assert.equal(game.hostiles.length, 0)
  assert.equal(game.kills, 2)
  assert.equal(game.energy, 0)
  assert.ok(game.invincible > 0)
  assert.strictEqual(useTimeHoleBreath(game), game)
  assert.equal(start.energy, 100)
})

test('敵は右から編隊で現れ、左へ進む。無限飛行で弾や敵が溜まらない', () => {
  let game = advance({ ...beginTimeHoleGame(), bossDefeated: true, utsuroMet: true }, .65, { x: .32, y: .11 })
  assert.equal(game.enemies.length, 3)
  assert.ok(game.enemies.every(e => e.x > 1))
  const x = game.enemies[0].x
  game = advance(game, .1)
  assert.ok(game.enemies[0].x < x)
  for (let i = 0; i < 60 * 180; i++) {
    game = stepTimeHoleGame({ ...game, invincible: 2 }, 1 / 60, { x: .32, y: game.boss?.y ?? .11 }, () => .5)
    assert.ok(game.enemies.length < 45)
    assert.ok(game.shots.length < 12)
    assert.ok(game.hostiles.length < (game.boss ? 40 : 20))
    assert.ok(game.bursts.length < 25)
  }
  assert.equal(game.phase, 'playing')
  assert.ok(game.sector > 10)
})

test('縦横の画面で当たり判定と描画が同じ座標系を使い、全身が移動範囲に収まる', () => {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) {
    const view = timeHoleViewport(width, height), bounds = flightBounds(view.aspect)
    const game = stepTimeHoleGame(beginTimeHoleGame(view.aspect), 1, { x: -20, y: 30 })
    assert.equal(game.aim.x, bounds.minX)
    assert.equal(game.aim.y, bounds.maxY)
    assert.ok(game.player.x - dragonLength(view.aspect) > 0)
    assert.ok(view.top + view.height < height)
    assert.equal(game.elapsed, .05)
  }
  const fresh = beginTimeHoleGame()
  assert.equal(fresh.hp, 5); assert.equal(fresh.score, 0); assert.equal(fresh.distance, 0)
  assert.deepEqual(fresh.hostiles, []); assert.deepEqual(fresh.enemies, [])
})
