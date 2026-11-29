import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceRunePath, createHatMotion, createStarCatchState, HAT_RIM_Y, magicDropPose, RUNE_ORDER, stepHatMotion, audienceIds, magicAssistantIds, cardSlots, createCardTrick, createMagicDrops, magicShowScore, nextCardAttempt, STAR_CATCH_TARGET, starCatchOutcome, STAR_SHOW_DURATION, stepStarCatch } from '../src/magicShowRules.ts'
import { developerProgress } from '../src/developerProgress.ts'

const emptyCatch = createStarCatchState

test('瞬間移動は３回連続で正解したときだけクリアし、どの回でも失敗すると１回目に戻る', () => {
  for (const round of [0, 1, 2]) assert.deepEqual(nextCardAttempt(round, false), { round: 0, cleared: false })
  assert.deepEqual(nextCardAttempt(0, true), { round: 1, cleared: false })
  assert.deepEqual(nextCardAttempt(1, true), { round: 2, cleared: false })
  assert.deepEqual(nextCardAttempt(2, true), { round: 2, cleared: true })
  let round = 0
  for (const correct of [true, true, false, true, false, true, true]) {
    const result = nextCardAttempt(round, correct)
    assert.equal(result.cleared, false)
    round = result.round
  }
  assert.equal(nextCardAttempt(round, true).cleared, true)
})

test('カードの入れ替えは見た目の位置に従い、星のカードの同一性を保つ', () => {
  assert.deepEqual(cardSlots([[0, 2], [0, 1]], 0), [0, 1, 2])
  assert.deepEqual(cardSlots([[0, 2], [0, 1]], 1), [2, 1, 0])
  assert.deepEqual(cardSlots([[0, 2], [0, 1]], 2), [2, 0, 1])
  for (let round = 0; round < 3; round++) {
    const trick = createCardTrick(round, () => .5)
    assert.equal(trick.swaps.length, 4 + round)
    assert.equal(trick.target, 1)
    assert.deepEqual([...cardSlots(trick.swaps, trick.swaps.length)].sort(), [0, 1, 2])
    trick.swaps.slice(1).forEach((pair, index) => assert.notDeepEqual(pair, trick.swaps[index]))
  }
})

const stationary = (x = .5, angle = 0) => ({ from: { ...createHatMotion(x), angle }, to: { ...createHatMotion(x), angle } })
const geometry = { aspect: 1, halfWidth: .17 }
const simpleDrop = (overrides = {}) => ({ id: 0, at: 0, kind: 'star', x: .5, drift: 0, sway: 0, turns: 1, phase: 0, flight: 2400, size: 1, style: 'waltz', ...overrides })
const crossingAt = (y = HAT_RIM_Y, flight = 2400) => (-.25 + Math.sqrt(.25 ** 2 + 3 * (y + .08) / 1.16)) / 1.5 * flight

test('星の接触はフレームをまたいでも一度だけ加点し、帽子の外は通り過ぎる', () => {
  const before = { ...emptyCatch(), elapsed: crossingAt() - 20 }
  const drops = [simpleDrop()]
  const after = stepStarCatch(before, 40, stationary(), drops, geometry)
  assert.equal(after.caught, 1)
  assert.equal(after.score, 2)
  assert.equal(stepStarCatch(after, 40, stationary(), drops, geometry).score, 2)
  assert.equal(stepStarCatch(before, 40, stationary(.1), drops, geometry).caught, 0)
  assert.equal(before.settled.length, 0)
})

test('移動中の帽子と傾いた開口部にも連続衝突判定を行う', () => {
  const before = { ...emptyCatch(), elapsed: crossingAt() - 40 }
  const sweep = { from: createHatMotion(.8), to: createHatMotion(.2) }
  assert.equal(stepStarCatch(before, 80, sweep, [simpleDrop()], geometry).caught, 1)
  const angle = 20, x = .62
  const tiltedY = HAT_RIM_Y + (x - .5) * Math.tan(angle * Math.PI / 180)
  const tiltedBefore = { ...emptyCatch(), elapsed: crossingAt(tiltedY) - 20 }
  assert.equal(stepStarCatch(tiltedBefore, 40, stationary(.5, angle), [simpleDrop({ x })], geometry).caught, 1)
  assert.equal(stepStarCatch({ ...emptyCatch(), elapsed: crossingAt() + 30 }, 40, stationary(), [simpleDrop()], geometry).caught, 0)
})

test('煙はスコアとコンボを下げ、星を逃すとコンボが途切れる', () => {
  const before = { ...emptyCatch(), elapsed: crossingAt() - 20, score: 2, combo: 3 }
  const hit = stepStarCatch(before, 40, stationary(), [simpleDrop({ kind: 'smoke' })], geometry)
  assert.equal(hit.score, 0)
  assert.equal(hit.combo, 0)
  assert.equal(hit.flash, 'smoke')
  assert.equal(hit.impacts[0].kind, 'smoke')
  const miss = stepStarCatch({ ...emptyCatch(), elapsed: 2500, combo: 3 }, 40, stationary(.1), [simpleDrop()], geometry)
  assert.equal(miss.combo, 0)
})

test('３種の星の軌道は画面内に収まり、加速・横移動し、全て制限時間内に落下する', () => {
  const drops = createMagicDrops(() => .5)
  assert.deepEqual([...new Set(drops.map(drop => drop.style))], ['waltz', 'comet', 'spiral'])
  for (const drop of drops) {
    assert.ok(drop.at + drop.flight * 1.05 < STAR_SHOW_DURATION)
    const first = magicDropPose(drop, drop.at + drop.flight * .25)
    const middle = magicDropPose(drop, drop.at + drop.flight * .5)
    const last = magicDropPose(drop, drop.at + drop.flight * .75)
    assert.ok(last.y - middle.y > middle.y - first.y)
    assert.notEqual(first.x, last.x)
    for (let t = drop.at; t <= drop.at + drop.flight; t += 17) {
      const pose = magicDropPose(drop, t)
      assert.ok(pose.x >= .044 && pose.x <= .956)
    }
  }
})

test('帽子は慣性と揺れを持ち、端を越えず、停止後は安定する', () => {
  let hat = createHatMotion()
  hat = stepHatMotion(hat, .8, 16)
  assert.ok(hat.x > .5 && hat.x < .8)
  assert.ok(Math.abs(hat.angle) > 0)
  for (let i = 0; i < 800; i++) {
    hat = stepHatMotion(hat, 2, 16)
    assert.ok(hat.x >= .19 && hat.x <= .81)
  }
  assert.ok(Math.abs(hat.x - .81) < .001)
  assert.ok(Math.abs(hat.angle) < .01)
  assert.deepEqual(stepHatMotion(hat, .2, 0), hat)
  assert.deepEqual(stepHatMotion(hat, .2, 60000), stepHatMotion(hat, .2, 80))
})

test('放置でも制限時間で完走し、一時停止や復帰で星を飛ばさない', () => {
  const drops = createMagicDrops(() => .5)
  let state = emptyCatch()
  for (let i = 0; i < 1400; i++) state = stepStarCatch(state, 16, stationary(-1), drops, geometry)
  assert.equal(state.elapsed, STAR_SHOW_DURATION)
  assert.equal(state.caught, 0)
  assert.equal(state.settled.length, drops.length)
  assert.equal(stepStarCatch(emptyCatch(), 60000, stationary(), drops, geometry).elapsed, 80)
  assert.equal(stepStarCatch(emptyCatch(), -40, stationary(), drops, geometry).elapsed, 0)
})

test('星の得点上限は40点、カード・完成した結界と合わせて100点', () => {
  let state = emptyCatch()
  const drops = Array.from({ length: 25 }, (_, id) => simpleDrop({ id, at: id * 500 }))
  for (let i = 0; i < 1400; i++) state = stepStarCatch(state, 16, stationary(), drops, geometry)
  assert.equal(state.caught, 25)
  assert.equal(magicShowScore(3, state.score, 6, 0), 100)
  assert.equal(magicShowScore(0, 0, 0, 0), 0)
  assert.equal(magicShowScore(1, 10, 2, 1), 30)
})

test('召喚と結界は５つを結ぶだけでは未完成、１へ戻って初めて完成する', () => {
  let path = []
  for (const id of RUNE_ORDER) {
    const result = advanceRunePath(path, id)
    assert.equal(result.accepted, true)
    assert.equal(result.complete, false)
    path = result.path
  }
  assert.equal(advanceRunePath(path, RUNE_ORDER[4]).accepted, false)
  assert.equal(advanceRunePath(path, RUNE_ORDER[0]).complete, true)
  assert.equal(advanceRunePath(advanceRunePath(path, 0).path, 0).accepted, false)
  assert.deepEqual(advanceRunePath([], RUNE_ORDER[1]).path, [])
})

test('観客はクリア履歴から集め、加入した助手と公演自身は客席に重複させない', () => {
  assert.deepEqual(audienceIds(['A6', 'A6', 'A10', 'C4', 'B2', 'CAT', 'MAGIC', 'KPAL-INDOOR'], ['A10', 'C4']), ['A6', 'B2', 'CAT'])
  assert.deepEqual(audienceIds([], []), [])
  assert.deepEqual(audienceIds(['A10'], []), ['A10'])
})

test('ブースの仲間が増えても、今まで出会った観客は３人に減らない', () => {
  const { cleared } = developerProgress('MAGIC')
  const recruited = cleared.filter(id => !['A6', 'B2', 'A2', 'KPAL-INDOOR'].includes(id))
  const guests = audienceIds(cleared, recruited)
  assert.equal(guests.length, 15)
  assert.deepEqual(guests, audienceIds(cleared, ['A10', 'C4']))
  for (const id of ['A4', 'A7', 'C1', 'A3', 'C2', 'C3', 'CAT', 'CRAFT', 'LOCOMO', 'CUTE-SHOP', 'PHOTO', 'ATELIER']) {
    assert.ok(guests.includes(id), `${id}は加入後も客席で応援する`)
  }
  assert.ok(!guests.includes('A5'), 'まだ出会っていないキャラクターは追加しない')
  assert.deepEqual(magicAssistantIds(recruited), ['A10', 'C4'])
  assert.deepEqual(magicAssistantIds(['A2', 'CAT']), [])
})


test('星10個に達しても最後まで続行し、終了時にクリアか再挑戦を判定する', () => {
  assert.equal(STAR_CATCH_TARGET, 10)
  assert.equal(starCatchOutcome({ caught: 9, elapsed: 10000 }), 'playing')
  assert.equal(starCatchOutcome({ caught: 10, elapsed: 10000 }), 'playing')
  assert.equal(starCatchOutcome({ caught: 11, elapsed: 10000 }), 'playing')
  assert.equal(starCatchOutcome({ caught: 15, elapsed: STAR_SHOW_DURATION - 1 }), 'playing')
  assert.equal(starCatchOutcome({ caught: 15, elapsed: STAR_SHOW_DURATION }), 'cleared')
  assert.equal(starCatchOutcome({ caught: 0, elapsed: STAR_SHOW_DURATION }), 'retry')
  assert.equal(starCatchOutcome({ caught: 9, elapsed: STAR_SHOW_DURATION }), 'retry')
  assert.equal(starCatchOutcome({ caught: 10, elapsed: STAR_SHOW_DURATION }), 'cleared')
})
