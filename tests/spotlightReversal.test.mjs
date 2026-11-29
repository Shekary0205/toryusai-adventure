import test from 'node:test'
import assert from 'node:assert/strict'
import { spotlightBattleHit, spotlightFrame, SPOTLIGHT_TIMING } from '../src/spotlightReversalRules.ts'

test('70%で照明を一度だけ発動し、輪っか用の35%チェックポイントは残さない', () => {
  assert.deepEqual(spotlightBattleHit(180,180,999,false),{hp:126,trigger:true})
  assert.deepEqual(spotlightBattleHit(180,180,53,false),{hp:127,trigger:false})
  assert.deepEqual(spotlightBattleHit(127,180,1,false),{hp:126,trigger:true})
  assert.deepEqual(spotlightBattleHit(126,180,70,true),{hp:56,trigger:false})
  assert.deepEqual(spotlightBattleHit(56,180,999,true),{hp:0,trigger:false})
  for (const damage of [0,-20]) assert.deepEqual(spotlightBattleHit(180,180,damage,false),{hp:180,trigger:false})
  assert.deepEqual(spotlightBattleHit(0,180,999,false),{hp:0,trigger:false})
  assert.deepEqual(spotlightBattleHit(100,180,1,false),{hp:100,trigger:true},'途中のHPでも回復させない')
})
test('判定位置は完全に白い間に切り替え、白が引いてから反転を見せる', () => {
  assert.equal(spotlightFrame(0).white,0)
  assert.equal(spotlightFrame(800).white,0)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.invert).white,1)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.invert+100).white,1)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.reveal).white,0)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.reveal).phase,'reveal')
  assert.ok(spotlightFrame(2500).title>.9)
  const done=spotlightFrame(SPOTLIGHT_TIMING.end)
  for (const key of ['dim','beam','white','bloom','title','reveal']) assert.equal(done[key],0,key)
})
test('ホワイトアウトは一度だけで、動きを減らす設定では移動と強い白を抑える', () => {
  const opacity=Array.from({length:361},(_,i)=>spotlightFrame(i*10).white)
  const firstPeak=opacity.indexOf(1),lastPeak=opacity.lastIndexOf(1)
  assert.ok(firstPeak>=0)
  for(let i=1;i<=firstPeak;i++) assert.ok(opacity[i]>=opacity[i-1])
  for(let i=lastPeak+1;i<opacity.length;i++) assert.ok(opacity[i]<=opacity[i-1])
  assert.equal(spotlightFrame(300,true).converge,1)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.invert,true).white,.65)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.invert-1,true).split,0)
  assert.equal(spotlightFrame(SPOTLIGHT_TIMING.invert,true).split,1)
})
