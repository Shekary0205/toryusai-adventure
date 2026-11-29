import test from 'node:test'
import assert from 'node:assert/strict'
import { createDragonBattle, completeDragonTurn, dragonTimingWindows, dragonTimingQuality, DRAGON_BREATH_MS, applyDragonFire, applyDragonWind, applyDragonRubble, applyDragonLight } from '../src/dragonBattleRules.ts'

test('正誤に依存せず2回答後に龍縛を一度だけ発動する', () => {
  const start = createDragonBattle()
  const first = completeDragonTurn(start, 200, true)
  assert.equal(first.breathe, false)
  const second = completeDragonTurn(first.state, 180, true)
  assert.equal(second.breathe, true)
  assert.equal(second.state.turns, 2)
  let state = second.state
  for (let i = 0; i < 12; i++) {
    const next = completeDragonTurn(state, 100, true)
    assert.equal(next.breathe, false)
    state = next.state
  }
  assert.deepEqual(start, { turns: 0, breathUsed: false, fireUsed: false, tailUsed: false, windUsed: false, rubbleUsed: false })
  assert.equal(createDragonBattle().breathUsed, false, '再戦時にはリセット')
})

test('2回答目でも撃破・全滅を優先し、龍縛を発動しない', () => {
  const first = completeDragonTurn(createDragonBattle(), 200, true).state
  for (const [hp, alive] of [[0, true], [200, false], [0, false]]) {
    const end = completeDragonTurn(first, hp, alive)
    assert.equal(end.breathe, false)
    assert.strictEqual(end.state, first)
  }
})

test('表示幅と実際の判定が一致し、縮小後も中央ではPERFECTを狙える', () => {
  assert.deepEqual(dragonTimingWindows(false), { perfect: 15, good: 28 })
  assert.deepEqual(dragonTimingWindows(true), { perfect: 8, good: 16 })
  for (const bound of [true, false]) {
    const { perfect, good } = dragonTimingWindows(bound)
    for (const sign of [-1, 1]) {
      assert.equal(dragonTimingQuality(50 + perfect * sign, bound).quality, 'perfect')
      assert.equal(dragonTimingQuality(50 + (perfect + .01) * sign, bound).quality, 'good')
      assert.equal(dragonTimingQuality(50 + good * sign, bound).quality, 'good')
      assert.equal(dragonTimingQuality(50 + (good + .01) * sign, bound).quality, 'hit')
    }
    assert.equal(dragonTimingQuality(50, bound).mult, 2.2)
  }
  assert.equal(dragonTimingQuality(62, false).quality, 'perfect')
  assert.equal(dragonTimingQuality(62, true).quality, 'good')
  assert.equal(dragonTimingQuality(70, false).quality, 'good')
  assert.equal(dragonTimingQuality(70, true).quality, 'hit')
})

test('竜がバー中央を通過する瞬間に縮小し、通過後に操作を返す', () => {
  assert.equal(DRAGON_BREATH_MS.impact, DRAGON_BREATH_MS.windup + DRAGON_BREATH_MS.flight / 2)
  assert.ok(DRAGON_BREATH_MS.finish > DRAGON_BREATH_MS.windup + DRAGON_BREATH_MS.flight + 220)
})


test('4回答後に炎を一度だけ吐き、再戦ではリセットする', () => {
  let state = createDragonBattle()
  for (let turn = 1; turn <= 10; turn++) {
    const result = completeDragonTurn(state, 100, true)
    assert.equal(result.burn, turn === 4)
    state = result.state
  }
  assert.equal(createDragonBattle().fireUsed, false)
  assert.equal(completeDragonTurn({ turns: 3, breathUsed: true, fireUsed: false, tailUsed: false, windUsed: false, rubbleUsed: false }, 0, true).burn, false)
})

test('炎は全員に10ダメージ。戦闘不能者を復活させず、HPを負にしない', () => {
  const party = [{ hp: 50 }, { hp: 6 }, { hp: 0 }]
  const result = applyDragonFire(party)
  assert.deepEqual(result.damage, [10, 6, 0])
  assert.deepEqual(result.allies.map(a => a.hp), [40, 0, 0])
  assert.equal(result.defeated, false)
  assert.deepEqual(party.map(a => a.hp), [50, 6, 0])
  assert.equal(applyDragonFire([{ hp: 10 }, { hp: 4 }, { hp: 1 }]).defeated, true)
})


test('6回答後に尻尾を一度だけ叩きつけ、終了と再戦を正しく扱う', () => {
  let state = createDragonBattle()
  for (let turn = 1; turn <= 10; turn++) {
    if (turn === 6) {
      assert.equal(completeDragonTurn(state, 0, true).smash, false)
      assert.equal(completeDragonTurn(state, 100, false).smash, false)
    }
    const result = completeDragonTurn(state, 100, true)
    assert.equal(result.smash, turn === 6)
    state = result.state
  }
  assert.equal(state.tailUsed, true)
  assert.equal(createDragonBattle().tailUsed, false)
})


test('尻尾の次の回答で風を一度だけ発動。撃破・全滅時は発動しない', () => {
  let state = createDragonBattle()
  for(let turn=1;turn<=10;turn++) {
    if(turn===7) {
      assert.equal(completeDragonTurn(state,0,true).gust,false)
      assert.equal(completeDragonTurn(state,100,false).gust,false)
    }
    const next=completeDragonTurn(state,100,true,()=>.99)
    assert.equal(next.gust,turn===7)
    state=next.state
  }
  assert.equal(createDragonBattle().windUsed,false)
  const party=[{hp:20},{hp:5},{hp:0}]
  assert.deepEqual(applyDragonWind(party).damage,[8,5,0])
  assert.deepEqual(party,[{hp:20},{hp:5},{hp:0}])
  assert.equal(applyDragonWind([{hp:8},{hp:0}]).defeated,true)
})


test('風の次の回答で瓦礫を一度だけ発動し、全滅・撃破を優先する', () => {
 let state=createDragonBattle()
 for(let turn=1;turn<=11;turn++) {
   if(turn===8) {
     assert.equal(completeDragonTurn(state,0,true).rubble,false)
     assert.equal(completeDragonTurn(state,100,false).rubble,false)
   }
   const next=completeDragonTurn(state,100,true,()=>.99)
   assert.equal(next.rubble,turn===8)
   state=next.state
 }
 assert.equal(createDragonBattle().rubbleUsed,false)
 const party=[{hp:20},{hp:3},{hp:0}]
 assert.deepEqual(applyDragonRubble(party).damage,[6,3,0])
 assert.deepEqual(party,[{hp:20},{hp:3},{hp:0}])
 assert.equal(applyDragonRubble([{hp:6},{hp:0}]).defeated,true)
})


test('9ターン目は光弾、10ターン目以降は三種類のみを抽選する', () => {
 let state=createDragonBattle()
 for(let turn=1;turn<=9;turn++) {
  const next=completeDragonTurn(state,200,true)
  assert.equal(next.volley,turn===9)
  state=next.state
 }
 for(const [roll,expected] of [[0,'gust'],[.49,'rubble'],[.99,'volley']]) {
  const next=completeDragonTurn(state,200,true,()=>roll)
  assert.equal(next[expected],true)
  assert.equal([next.gust,next.rubble,next.volley].filter(Boolean).length,1)
  assert.equal(next.breathe||next.burn||next.smash,false)
 }
 assert.equal(completeDragonTurn(state,0,true).volley,false)
 assert.equal(completeDragonTurn(state,200,false).volley,false)
 assert.deepEqual(applyDragonLight([{hp:10},{hp:3},{hp:0}]).damage,[7,3,0])
 assert.equal(applyDragonLight([{hp:7},{hp:0}]).defeated,true)
})
