import test from 'node:test'
import assert from 'node:assert/strict'
import { beginTimeHoleGame, beginUtsuroBattle, timeHoleShootingActive, stepTimeHoleGame, useTimeHoleBreath, pauseTimeHoleGame } from '../src/timeHoleRules.ts'
import { playerHitPoint } from '../src/timeHoleLayout.ts'

const flight = (distance = 7100) => ({ ...beginTimeHoleGame(), distance, sector: 5, bossDefeated: true, spawnClock: 0 })
const step = game => stepTimeHoleGame(game, .05, game.player, () => .5)

test('中ボス後だけ新敵が出現し、後半は扇状弾と編隊数で激しくなる', () => {
  assert.ok(step(flight()).enemies.some(e => e.kind === 'hunter'))
  const later = step(flight(8200))
  const weaver = later.enemies.find(e => e.kind === 'weaver')
  assert.ok(weaver)
  const fired = step({ ...later, enemies: [{ ...weaver, x: .8, fireIn: 0 }], shots: [], shotClock: 99 })
  assert.equal(fired.hostiles.length, 3)
  assert.equal(new Set(fired.hostiles.map(s => s.vy)).size, 3)
  assert.equal(step({ ...flight(9100), wave: 1 }).enemies.length, 0)
  assert.ok(later.enemies.some(e => e.kind === 'memory'))
  assert.equal(step({ ...flight(6200), bossDefeated: false }).enemies.some(e => ['hunter','weaver'].includes(e.kind)), false)
})

test('裂け目は距離ごとに一度だけ予告し、一時停止中は動かない', () => {
  assert.equal(step(flight(7500)).rift, null)
  const warning = step(flight(7600))
  assert.equal(warning.riftsPassed, 1)
  assert.equal(warning.rift.x, 1.04)
  assert.equal(step(warning).riftsPassed, 1)
  const paused = pauseTimeHoleGame(warning)
  assert.strictEqual(step(paused), paused)
  assert.ok(step({ ...warning, rift: { ...warning.rift, age: 1.6 } }).rift.x < 1.04)
  assert.equal(step({ ...warning, distance: 8400, rift: null }).rift, null)
  assert.equal(step({ ...warning, distance: 8500, rift: null }).riftsPassed, 2)
})

test('裂け目の光る隙間は安全で、壁は被弾し、登場地点でも退場まで残る', () => {
  for (const aspect of [2.5, .7]) {
    const game = { ...beginTimeHoleGame(aspect), bossDefeated: true, distance: 7700, spawnClock: 99 }
    const point = playerHitPoint(game.player, aspect)
    const cross = gapY => ({ ...game, rift: { x: point.x + .005, gapY, age: 2 }, riftsPassed: 1 })
    assert.equal(step(cross(point.y)).hp, game.hp)
    assert.equal(step(cross(.2)).hp, game.hp - 1)
    assert.equal(step({ ...cross(.2), rift: { x: point.x, gapY: .2, age: .2 } }).hp, game.hp)
    assert.ok(step({ ...cross(point.y), distance: 9999 }).rift, '登場地点でも裂け目は自然に退場させる')
  }
})

test('道中の会話中も時空砲で新敵を倒せる', () => {
  const spawned = step(flight(8200))
  const game = { ...spawned, story: 'afterBoss', enemies: spawned.enemies.map(e => ({ ...e, x: .8 })) }
  const blast = useTimeHoleBreath(game)
  assert.equal(blast.enemies.length, 0)
  assert.ok(blast.score > game.score)
  assert.equal(blast.story, 'afterBoss')
})


test('9000mで増援が止まり、10000mでも残敵や弾は消さずに退場を待つ', () => {
  const spawned = step(flight(8800))
  const enemy = { ...spawned.enemies.find(e => e.kind !== 'memory'), x: .8, y: .2, baseY: .2, fireIn: 99 }
  let game = { ...flight(9999), enemies: [enemy], riftsPassed: 3, invincible: 99,
    hostiles: [{ x: .5, y: .1, vx: -.2, vy: 0, age: 0 }] }
  const next = step(game)
  assert.equal(next.distance, 10000)
  assert.equal(next.utsuroMet, false)
  assert.equal(next.enemies[0].id, enemy.id)
  assert.ok(next.enemies[0].x < enemy.x)
  assert.ok(next.hostiles.length > 0)
  assert.equal(next.wave, game.wave)
  for (let i = 0; i < 600 && !game.utsuroMet; i++) game = step(game)
  assert.equal(game.story, 'utsuro')
  assert.equal(game.distance, 10000)
  assert.deepEqual(game.enemies, [])
  assert.deepEqual(game.hostiles, [])
  assert.deepEqual(game.shots, [])
  assert.ok(game.shotClock >= 0)
})

test('雑魚が途絶えた後は自動射撃も止まり、残った自弾が飛び去ってから登場する', () => {
  let game = { ...flight(9999), riftsPassed: 3, shots: [{ x: .8, y: .5, age: .2 }] }
  const next = step(game)
  assert.equal(next.utsuroMet, false)
  assert.equal(next.shots.length, 1)
  assert.ok(next.shots[0].x > .8)
  for (let i = 0; i < 30 && !game.utsuroMet; i++) game = step(game)
  assert.equal(game.story, 'utsuro')
})


test('発射口の演出は射撃停止・ウツロ会話で消え、戦闘開始で復帰する', () => {
  const quiet = { ...flight(10000), invincible: 2 }
  assert.equal(timeHoleShootingActive(quiet), false)
  const talking = { ...quiet, story: 'utsuro', utsuroMet: true }
  assert.equal(timeHoleShootingActive(talking), false)
  assert.equal(timeHoleShootingActive(beginUtsuroBattle(talking)), true)
  assert.equal(timeHoleShootingActive(flight(8500)), true)
  assert.equal(timeHoleShootingActive({ ...quiet, hostiles: [{ x: .5, y: .5, vx: -.2, vy: 0, age: 0 }] }), true)
  assert.equal(timeHoleShootingActive({ ...quiet, fallTime: 1, utsuroMet: true }), false)
})
