import test from 'node:test'
import { SUBSPACE_END } from '../src/subspaceSequence.ts'
import assert from 'node:assert/strict'
import { beginTimeHoleGame, beginUtsuroBattle, stepTimeHoleGame, useTimeHoleBreath, pauseTimeHoleGame } from '../src/timeHoleRules.ts'
import { UTSURO_HP, createUtsuroEnemy, stepUtsuroEnemy } from '../src/timeHoleUtsuro.ts'
import { timeHoleViewport, flightBounds } from '../src/timeHoleLayout.ts'
const start=(aspect=2.5)=>beginUtsuroBattle(beginTimeHoleGame(aspect))

test('ウツロは時空砲だけでは倒れず、通常弾を当てて倒すと墜落演出に移る',()=>{
 const original=start(), blast=useTimeHoleBreath(original)
 assert.equal(original.utsuro.hp,UTSURO_HP);assert.equal(blast.utsuro.hp,UTSURO_HP-18)
 let g={...blast,utsuro:{...blast.utsuro,hp:1},shots:[{x:blast.utsuro.x-.01,y:blast.utsuro.y,age:0}]}
 g=stepTimeHoleGame(g,.02,g.player)
 assert.equal(g.utsuro.hp,0);assert.equal(g.fallTime,0);assert.equal(g.score,1200)
 assert.deepEqual(g.hostiles,[])
 const cinematic={...g,energy:100};assert.strictEqual(useTimeHoleBreath(cinematic),cinematic)
})

test('PCとスマホで、追尾して射撃すれば前座戦を短時間で突破できる',()=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568],[844,390]]){
  const {aspect}=timeHoleViewport(w,h),bounds=flightBounds(aspect)
  let g=useTimeHoleBreath(start(aspect))
  for(let i=0;i<60*25&&g.fallTime===null&&g.phase==='playing';i++)g=stepTimeHoleGame(g,1/60,{x:Math.max(.32,bounds.minX),y:g.utsuro.y},()=>.5,aspect)
  assert.equal(g.phase,'playing');assert.equal(g.fallTime,0);assert.ok(g.hp>0);assert.equal(g.distance,10000)
 }
})

test('撃破後の反撃・落下は一時停止でき、通常敗北にならず亜空間で止まる',()=>{
 let g={...start(),fallTime:0,utsuro:{...start().utsuro,hp:0},score:1200}
 const paused=pauseTimeHoleGame(g);assert.strictEqual(stepTimeHoleGame(paused,1,{x:0,y:0}),paused)
 for(let i=0;i<60*110;i++)g=stepTimeHoleGame(g,1/60,{x:0,y:0})
 assert.equal(g.fallTime,SUBSPACE_END);assert.equal(g.hp,0);assert.equal(g.phase,'playing');assert.equal(g.distance,10000);assert.equal(g.score,1200)
 assert.deepEqual(g.shots,[]);assert.deepEqual(g.hostiles,[])
 const retry=beginUtsuroBattle({...start(),phase:'over',hp:0})
 assert.equal(retry.hp,5);assert.equal(retry.utsuro.hp,UTSURO_HP);assert.equal(retry.energy,100)
})

test('ウツロは狙いをつけた扇状弾を撃ち、半分以下で弾数を増やすが休止時間もある',()=>{
 const enemy={...createUtsuroEnemy(),fireClock:0},player={x:.32,y:.5}
 const normal=stepUtsuroEnemy(enemy,.02,player,2.5)
 const enraged=stepUtsuroEnemy({...enemy,hp:UTSURO_HP/2},.02,player,2.5)
 assert.equal(normal.shots.length,3);assert.equal(enraged.shots.length,5)
 assert.ok(normal.shots.every(s=>s.vx<0&&Number.isFinite(s.vy)))
 const lull=stepUtsuroEnemy({...enemy,age:7},.02,player,2.5)
 assert.deepEqual(lull.shots,[]);assert.ok(lull.enemy.fireClock>0)
 assert.equal(enemy.age,0)
})
