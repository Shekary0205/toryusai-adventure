import test from 'node:test'
import assert from 'node:assert/strict'
import { GACHA_REWARDS, drawGacha, applyGachaReward, craneTarget, busTarget, nextKpalAlly, kpalQuizCounter, KPAL_RIDDLES, drawRiddle } from '../src/kpalGachaRules.ts'

const reward = id => GACHA_REWARDS.find(item => item.id === id)
const state = (extra = {}) => ({ allies: [{ name: 'りゅうりゅうくん', hp: 20, maxHp: 40 }, { name: 'すけっと', hp: 30, maxHp: 36 }], enemy: {hp:180,maxHp:250}, active: 0, gauge: 0, stunned: false, ...extra })

test('個別フルーツ3種類と追加イベントがすべて抽選され、重みの境界が一致する', () => {
  assert.equal(GACHA_REWARDS.length, 12)
  assert.deepEqual(GACHA_REWARDS.filter(item=>item.scene==='fruit').map(item=>item.id), ['strawberry','orange','grape'])
  for (const id of ['frozen-fruit','watermelon','pineapple']) assert.equal(reward(id), undefined)
  const total=GACHA_REWARDS.reduce((sum,item)=>sum+item.weight,0)
  const samples=total*100
  const counts=Object.fromEntries(GACHA_REWARDS.map(item=>[item.id,0]))
  for(let i=0;i<samples;i++) counts[drawGacha(()=>(i+.5)/samples).id]++
  let threshold=0
  for(const item of GACHA_REWARDS) {
    assert.equal(counts[item.id],item.weight*100)
    assert.equal(drawGacha(()=>(threshold+.0001)/total).id,item.id)
    threshold+=item.weight
    assert.equal(drawGacha(()=>(threshold-.0001)/total).id,item.id)
  }
})

test('いちごは22ダメージで、仲間や他の状態を変えない', () => {
  const result=applyGachaReward(reward('strawberry'),state({gauge:40,stunned:true}))
  assert.equal(result.damage,22)
  assert.deepEqual(result.allies.map(a=>a.hp),[20,30])
  assert.deepEqual(result.taken,[0,0])
  assert.deepEqual(result.restored,[0,0])
  assert.equal(result.enemyRestored,0)
  assert.equal(result.gauge,40)
  assert.equal(result.stunned,true)
})

test('オレンジは手番の仲間だけ16回復、上限・戦闘不能・離脱を守る', () => {
  const initial=state()
  const result=applyGachaReward(reward('orange'),initial)
  assert.deepEqual(result.restored,[16,0])
  assert.deepEqual(result.allies.map(a=>a.hp),[36,30])
  assert.equal(result.enemyRestored,0)
  assert.equal(result.enemyHp,180)
  assert.deepEqual(initial.allies.map(a=>a.hp),[20,30])
  assert.deepEqual(applyGachaReward(reward('orange'),state({active:1})).restored,[0,6])
  const absent=state({allies:[{name:'りゅうりゅうくん',hp:0,maxHp:40,abducted:true,busHp:20},{name:'すけっと',hp:25,maxHp:36}]})
  const fallback=applyGachaReward(reward('orange'),absent)
  assert.equal(fallback.target,1)
  assert.deepEqual(fallback.restored,[0,11])
  assert.equal(fallback.allies[0].busHp,20)
  assert.deepEqual(applyGachaReward(reward('orange'),state({allies:[{name:'すけっと',hp:0,maxHp:36}]})).restored,[0])
})

test('ぶどうは必殺ゲージを35増やし、100を超えない', () => {
  for(const [before,after] of [[0,35],[50,85],[90,100],[100,100]]) {
    const result=applyGachaReward(reward('grape'),state({gauge:before}))
    assert.equal(result.gauge,after)
    assert.equal(result.damage,0)
    assert.equal(result.enemyRestored,0)
    assert.deepEqual(result.allies.map(a=>a.hp),[20,30])
  }
})

test('座禅会はエリーちゃんだけ24回復し、HP上限を超えない', () => {
  const result=applyGachaReward(reward('zazen'),state({gauge:80,stunned:true}))
  assert.deepEqual(result.restored,[0,0])
  assert.deepEqual(result.taken,[0,0])
  assert.equal(result.enemyHp,204)
  assert.equal(result.enemyRestored,24)
  assert.equal(result.gauge,80)
  assert.equal(result.stunned,true)
  assert.equal(applyGachaReward(reward('zazen'),state({enemy:{hp:240,maxHp:250}})).enemyRestored,10)
  assert.equal(applyGachaReward(reward('zazen'),state({enemy:{hp:0,maxHp:250}})).enemyRestored,0)
})

test('めんだこは動ける味方全員に10ダメージ、離脱中の仲間には当たらない', () => {
  const result=applyGachaReward(reward('mendako'),state({stunned:true}))
  assert.deepEqual(result.taken,[10,10])
  assert.deepEqual(result.allies.map(a=>a.hp),[10,20])
  assert.equal(result.enemyHp,180)
  assert.equal(result.stunned,true)
  const low=applyGachaReward(reward('mendako'),state({allies:[{name:'りゅうりゅうくん',hp:4,maxHp:40},{name:'すけっと',hp:0,maxHp:36,abducted:true,busHp:30}]}))
  assert.deepEqual(low.taken,[4,0])
  assert.equal(low.defeated,true)
  assert.equal(low.allies[1].busHp,30)
})

test('クレーンは動ける味方1体を抽選し、演出で選んだ1体だけに18ダメージ', () => {
  const initial=state()
  assert.equal(craneTarget(initial.allies,()=>0),0)
  assert.equal(craneTarget(initial.allies,()=>.999),1)
  assert.deepEqual(applyGachaReward(reward('crane'),initial,{target:1}).taken,[0,18])
  assert.deepEqual(applyGachaReward(reward('crane'),initial,{target:0}).taken,[18,0])
  const one=state({allies:[{name:'りゅうりゅうくん',hp:0,maxHp:40,abducted:true},{name:'すけっと',hp:9,maxHp:36}]})
  assert.equal(craneTarget(one.allies,()=>0),1)
  const result=applyGachaReward(reward('crane'),one,{target:0})
  assert.equal(result.target,1)
  assert.deepEqual(result.taken,[0,9])
  assert.equal(result.defeated,true)
  assert.equal(craneTarget([{name:'すけっと',hp:0,maxHp:36}]),-1)
})

test('カエルカタツムリは手番の仲間に26ダメージ、HPを0未満にしない', () => {
  const result=applyGachaReward(reward('snail'),state())
  assert.deepEqual(result.taken,[20,0])
  assert.deepEqual(result.allies.map(a=>a.hp),[0,30])
  assert.equal(result.defeated,false)
  assert.equal(nextKpalAlly(result.allies,0),1)
  assert.deepEqual(applyGachaReward(reward('snail'),state({active:1})).taken,[0,26])
})

test('謎解きは回答前に解決せず、正解は敵、不正解は味方にダメージ', () => {
  assert.throws(()=>applyGachaReward(reward('riddle'),state()),/answered/)
  const right=applyGachaReward(reward('riddle'),state(),{riddleCorrect:true})
  assert.equal(right.damage,30)
  assert.deepEqual(right.taken,[0,0])
  const wrong=applyGachaReward(reward('riddle'),state({stunned:true}),{riddleCorrect:false})
  assert.equal(wrong.damage,0)
  assert.deepEqual(wrong.taken,[12,0])
  assert.equal(wrong.stunned,true, '謎解きはカメラの次問保護を消費しない')
})

test('カメラは次の通常クイズだけ反撃を防ぎ、正解時にも保護を消費する', () => {
  const flashed=applyGachaReward(reward('camera'),state())
  assert.equal(flashed.stunned,true)
  const wrong=kpalQuizCounter(false,flashed.stunned,12)
  assert.deepEqual(wrong,{damage:0,stunned:false,blocked:true})
  assert.equal(kpalQuizCounter(false,wrong.stunned,12).damage,12)
  assert.deepEqual(kpalQuizCounter(true,true,12),{damage:0,stunned:false,blocked:false})
  assert.deepEqual(applyGachaReward(reward('mochi'),state({stunned:true})).taken,[12,12])
})

test('バスは動けるりゅうりゅうくん・すけっとだけを選び、以後の手番と回復から除外', () => {
  const initial=state()
  assert.equal(busTarget(initial.allies,()=>0),0)
  assert.equal(busTarget(initial.allies,()=>.999),1)
  const result=applyGachaReward(reward('bus'),initial,{target:0})
  assert.equal(result.allies[0].abducted,true)
  assert.equal(result.allies[0].hp,0)
  assert.equal(initial.allies[0].hp,20, '入力データは変更しない')
  assert.equal(nextKpalAlly(result.allies,1),1)
  assert.equal(busTarget(result.allies,()=>0),0, '残り1人なら帰ってくる仲間を選ぶ')
  const healed=applyGachaReward(reward('key'),state({allies:result.allies,active:1}))
  assert.deepEqual(healed.restored,[0,6])
  assert.equal(healed.allies[0].hp,0)
  const returned=applyGachaReward(reward('bus'),state({allies:result.allies,active:1}),{target:0})
  assert.equal(returned.defeated,false)
  assert.equal(returned.busMode,'return')
  assert.deepEqual(returned.returned,[0])
  assert.deepEqual(returned.taken,[0,0])
  assert.equal(returned.allies[0].hp,20, '離脱前のHPで戻る')
  assert.equal(returned.allies[0].abducted,false)
  assert.equal(nextKpalAlly(returned.allies,1),0)
  const secondTrip=applyGachaReward(reward('bus'),state({allies:returned.allies}),{target:1})
  assert.equal(secondTrip.allies[1].abducted,true)
  const secondReturn=applyGachaReward(reward('bus'),state({allies:secondTrip.allies}),{target:1})
  assert.equal(secondReturn.allies[1].hp,30)
  assert.equal(secondReturn.defeated,false)
  assert.equal(busTarget([{name:'エリーちゃん',hp:32,maxHp:32}]),-1)
})

test('残り1人で帰還する仲間がいなければバスは通過し、最後の1人を連れ去らない', () => {
  for (const allies of [
    [{name:'りゅうりゅうくん',hp:1,maxHp:40}],
    [{name:'りゅうりゅうくん',hp:0,maxHp:40},{name:'すけっと',hp:8,maxHp:36}],
  ]) {
    const result=applyGachaReward(reward('bus'),state({allies}),{target:allies.length-1})
    assert.equal(result.busMode,'pass')
    assert.equal(result.defeated,false)
    assert.deepEqual(result.allies.map(a=>a.hp),allies.map(a=>a.hp))
    assert.deepEqual(result.returned,[])
    assert.equal(busTarget(allies),-1)
  }
})

test('鍵は戦闘中の味方全員を回復し、餅つきは全員にダメージ、全滅も判定する', () => {
  assert.deepEqual(applyGachaReward(reward('key'),state()).restored,[20,6])
  const low=state({allies:[{name:'りゅうりゅうくん',hp:9,maxHp:40},{name:'すけっと',hp:3,maxHp:36}]})
  const mochi=applyGachaReward(reward('mochi'),low)
  assert.deepEqual(mochi.taken,[9,3])
  assert.deepEqual(mochi.allies.map(a=>a.hp),[0,0])
  assert.equal(mochi.defeated,true)
  assert.deepEqual(applyGachaReward(reward('key'),state({allies:[{name:'りゅうりゅうくん',hp:0,maxHp:40},{name:'すけっと',hp:1,maxHp:36}]})).restored,[0,24])
})

test('謎解きは正解を必ず1つ含み、直前の問題を避けて選択肢を並べ替える', () => {
  for(const riddle of KPAL_RIDDLES) {
    assert.equal(riddle.choices.filter(x=>x===riddle.answer).length,1)
    assert.equal(new Set(riddle.choices).size,4)
    const next=drawRiddle(riddle.id,()=>.5)
    assert.notEqual(next.id,riddle.id)
    assert.equal(next.choices.filter(x=>x===next.answer).length,1)
  }
})
