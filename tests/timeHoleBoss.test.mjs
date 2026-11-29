import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceUtsuroConversation, beginTimeHoleGame, pauseTimeHoleGame, retryAfterTimeHoleBoss, retryTimeHoleBoss, stepTimeHoleGame, useTimeHoleBreath } from '../src/timeHoleRules.ts'
import { createTimeHoleBoss, stepTimeHoleBoss, bossHomeX, bossHitRadius, TIME_HOLE_BOSS_HP } from '../src/timeHoleBoss.ts'
import { timeHoleStoryDuration, UTSURO_ENTRANCE_SECONDS, UTSURO_LINE_COUNT, utsuroLineAt } from '../src/timeHolePartyDialogue.ts'
import { flightBounds, playerHitPoint, timeHoleViewport } from '../src/timeHoleLayout.ts'
const target = { x: .32, y: .5 }
const advance = (game, seconds, aim = target) => {
  for (let i=0;i<Math.ceil(seconds*60);i++) game=stepTimeHoleGame(game,1/60,aim,()=>.5)
  return game
}
const encounter = (aspect=2.5) => stepTimeHoleGame({ ...beginTimeHoleGame(aspect), distance:6499 },.02,target,()=>.5,aspect)
const activeBoss = (phase='volley',aspect=2.5) => ({ ...createTimeHoleBoss(aspect), x:bossHomeX(aspect), y:.5, phase, phaseTime:0, age:3 })

test('6500mをまたぐフレームで一度だけ登場し、敵と敵弾を退けて距離を固定する',()=>{
 let g=stepTimeHoleGame({...beginTimeHoleGame(),distance:6499},.005,target)
 assert.equal(g.boss,null)
 g=stepTimeHoleGame({...g,hostiles:[{x:.8,y:.5,vx:-.2,vy:0,age:0}]},.03,target)
 assert.equal(g.distance,6500);assert.equal(g.boss.phase,'enter');assert.equal(g.boss.hp,TIME_HOLE_BOSS_HP)
 assert.deepEqual(g.enemies,[]);assert.deepEqual(g.hostiles,[])
 const later=advance(g,2)
 assert.equal(later.distance,6500);assert.ok(later.boss.age>g.boss.age);assert.deepEqual(later.enemies,[])
})

test('登場中は攻撃されず、弾幕→予告→突進→反撃の隙が繰り返される',()=>{
 let b=createTimeHoleBoss(2.5),phases=new Set(),shots=[];let lock
 for(let i=0;i<60*15;i++){
  const {boss,shots: volley}=stepTimeHoleBoss(b,1/60,{x:.32,y:i%2?.3:.6},2.5)
  if(boss.phase==='enter')assert.equal(volley.length,0)
  if(boss.phase==='windup' && b.phase!=='windup')lock=boss.lockedY
  if(boss.phase==='windup')assert.equal(boss.lockedY,lock,'予告後に狙いを追尾しない')
  phases.add(boss.phase);shots.push(...volley);b=boss
 }
 assert.deepEqual([...phases],['enter','volley','windup','dash','recover'])
 assert.ok(b.cycle>=1);assert.ok(shots.length>6);assert.ok(shots.every(s=>s.kind==='boss'&&Number.isFinite(s.vx)&&Number.isFinite(s.vy)))
})

test('時空砲は中ボスに大ダメージを与えるが一撃では倒さず、入力を破壊しない',()=>{
 const before={...encounter(),boss:activeBoss(),energy:100,hostiles:[{x:.6,y:.5,vx:-.3,vy:0,age:0}]}
 const after=useTimeHoleBreath(before)
 assert.equal(after.boss.hp,TIME_HOLE_BOSS_HP-26);assert.equal(after.energy,0);assert.deepEqual(after.hostiles,[])
 assert.equal(before.boss.hp,TIME_HOLE_BOSS_HP);assert.equal(before.hostiles.length,1)
 assert.strictEqual(useTimeHoleBreath(after),after)
 assert.equal(useTimeHoleBreath(encounter()).boss.hp,TIME_HOLE_BOSS_HP,'登場演出中に倒せない')
})

test('核への命中、反撃時の2倍ダメージ、狙いを外した射撃を判定する',()=>{
 for(const [phase,offset,damage] of [['volley',0,1],['recover',0,2],['volley',.2,0]]){
  const boss=activeBoss(phase);boss.fromX=boss.x;boss.fromY=boss.y
  const g={...encounter(),boss,shotClock:10,shots:[{x:boss.x-.015,y:boss.y+offset,age:0}]}
  const hit=stepTimeHoleGame(g,.02,target)
  assert.equal(hit.boss.hp,TIME_HOLE_BOSS_HP-damage)
 }
})

test('突進の軌跡で接触を判定し、無敵時間の多重被弾を防ぐ',()=>{
 const point=playerHitPoint(target,2.5)
 const boss={...activeBoss('dash'),x:point.x+.075,y:point.y,fromX:.8,lockedY:point.y,dashEndX:.12,phaseTime:.44}
 const g={...beginTimeHoleGame(),distance:6500,boss,player:target,aim:target,shotClock:10}
 const hit=stepTimeHoleGame(g,.05,target)
 assert.equal(hit.hp,4)
 const protectedHit=stepTimeHoleGame({...g,invincible:1},.05,target)
 assert.equal(protectedHit.hp,5)
})

test('半分以下で弾幕が激しくなり、縦横の画面でも核を狙える位置を移動する',()=>{
 const normal=stepTimeHoleBoss({...activeBoss(),fireClock:0},.02,target,2.5)
 const enraged=stepTimeHoleBoss({...activeBoss(),hp:TIME_HOLE_BOSS_HP/2,fireClock:0},.02,target,2.5)
 assert.equal(normal.shots.length,3);assert.equal(enraged.shots.length,5)
 for(const [w,h] of [[1440,900],[390,844],[320,568],[844,390]]){
  const {aspect}=timeHoleViewport(w,h),bounds=flightBounds(aspect)
  let b=activeBoss('volley',aspect)
  for(let i=0;i<60*20;i++){
   b=stepTimeHoleBoss(b,1/60,{x:bounds.minX,y:(bounds.minY+bounds.maxY)/2},aspect).boss
   assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y))
   assert.ok(b.y>=bounds.minY-bossHitRadius(aspect)&&b.y<=bounds.maxY+bossHitRadius(aspect))
  }
 }
})

test('撃破は報酬と回復を一度だけ与え、演出後に通常飛行へ戻り再出現しない',()=>{
 const before={...encounter(),boss:{...activeBoss(),hp:1},hp:3,score:100}
 let g=useTimeHoleBreath(before)
 assert.equal(g.boss.phase,'defeated');assert.equal(g.bossDefeated,true);assert.equal(g.score,2600);assert.equal(g.hp,4)
 assert.equal(g.boss.hp,0);assert.equal(before.boss.hp,1)
 g=advance({...g,shotClock:99,spawnClock:99},3)
 assert.equal(g.boss,null);assert.equal(g.story,'afterBoss');assert.ok(g.distance>6500);assert.equal(g.score,2600)
 g=advance(g,timeHoleStoryDuration('afterBoss')+1)
 assert.equal(g.story,null);assert.ok(g.distance>6500)
 g=stepTimeHoleGame({...g,distance:6499},.05,target)
 assert.equal(g.boss,null,'撃破済みなら距離を再びまたいでも出現しない')
 assert.equal(beginTimeHoleGame().bossDefeated,false,'リトライでは出現条件がリセットされる')
})

test('中ボス戦の一時停止で攻撃予告・距離・弾が進まない',()=>{
 const g=pauseTimeHoleGame({...encounter(),boss:activeBoss('windup')})
 assert.strictEqual(stepTimeHoleGame(g,10,target),g)
 assert.strictEqual(useTimeHoleBreath(g),g)
 assert.ok(advance(pauseTimeHoleGame(g),.1).boss.phaseTime>g.boss.phaseTime)
})


test('中ボス敗北後の再挑戦は6500m・体力と龍気全快で、過去の得点を維持する',()=>{
 const lost={...encounter(.7),phase:'over',hp:0,energy:12,score:1200,kills:8,elapsed:90,boss:{...activeBoss('dash',.7),hp:12}}
 const retry=retryTimeHoleBoss(lost)
 assert.equal(retry.phase,'playing');assert.equal(retry.distance,6500);assert.equal(retry.hp,5);assert.equal(retry.energy,100)
 assert.equal(retry.boss.phase,'enter');assert.equal(retry.boss.hp,TIME_HOLE_BOSS_HP);assert.equal(retry.score,1200);assert.equal(retry.kills,8)
 assert.equal(retry.bossDefeated,false);assert.equal(retry.story,null);assert.equal(lost.boss.hp,12)
 const again=retryTimeHoleBoss({...retry,phase:'over',hp:0})
 assert.equal(again.distance,6500);assert.equal(again.score,1200)
})

test('撃破後の自動会話中も飛行・射撃・敵出現が続き、10000mでウツロに遭遇する',()=>{
 let g={...beginTimeHoleGame(),bossDefeated:true,distance:6500,sector:5,story:'afterBoss',storyTime:0,invincible:99}
 const paused=pauseTimeHoleGame(g)
 assert.strictEqual(stepTimeHoleGame(paused,1,target),paused)
 assert.equal(useTimeHoleBreath(g).energy,0)
 const moved=stepTimeHoleGame(g,.05,{x:.5,y:.7},()=>.5)
 assert.ok(moved.player.x>g.player.x);assert.ok(moved.player.y>g.player.y)
 assert.ok(moved.shots.length>0)
 g=advance(g,10)
 assert.ok(g.distance>7000 && g.distance<10000)
 assert.equal(g.story,'afterBoss');assert.ok(g.enemies.length>0);assert.ok(g.wave>0)
 g=advance(g,timeHoleStoryDuration('afterBoss')-10+.1)
 assert.equal(g.story,null);assert.equal(g.utsuroMet,false)
 assert.ok(g.distance<10000)
 g=advance(g,20)
 assert.equal(g.distance,10000);assert.equal(g.story,'utsuro');assert.equal(g.utsuroMet,true)
 assert.equal(utsuroLineAt(1).text,'・・・')
 g=advance(g,UTSURO_ENTRANCE_SECONDS+60)
 assert.equal(g.story,'utsuro');assert.equal(g.distance,10000);assert.equal(g.utsuroLine,0)
 const pausedScene=pauseTimeHoleGame(g)
 assert.strictEqual(advanceUtsuroConversation(pausedScene),pausedScene)
 for(let i=0;i<UTSURO_LINE_COUNT;i++)g=advanceUtsuroConversation(g)
 assert.equal(g.utsuroReady,true);assert.equal(g.utsuroLine,UTSURO_LINE_COUNT-1)
 assert.strictEqual(advanceUtsuroConversation(g),g)
 assert.equal(g.hp,5);assert.equal(g.energy,100)
 assert.equal(g.distance,10000);assert.ok(g.utsuro);assert.equal(g.story,null)
 assert.deepEqual(g.enemies,[]);assert.deepEqual(g.hostiles,[])
})


test('ウツロの登場演出中は会話を先送りできず、発砲もできない',()=>{
 const g={...beginTimeHoleGame(),story:'utsuro',storyTime:0,utsuroMet:true,distance:10000}
 assert.strictEqual(advanceUtsuroConversation(g),g)
 assert.strictEqual(useTimeHoleBreath(g),g)
 const entered=advance(g,4.1)
 assert.equal(entered.utsuroLine,0)
 assert.equal(advanceUtsuroConversation(entered).utsuroLine,1)
 assert.equal(entered.utsuroLine,0)
})


test('ウツロの出現境界は10000mで、中ボス後の会話中も被弾する',()=>{
 const before={...beginTimeHoleGame(),bossDefeated:true,distance:9990,sector:7}
 const near=stepTimeHoleGame(before,.05,target,()=>.5)
 assert.equal(near.utsuroMet,false)
 const arrived=stepTimeHoleGame({...before,distance:9999},.05,target,()=>.5)
 assert.equal(arrived.distance,10000);assert.equal(arrived.story,'utsuro')
 const point=playerHitPoint(before.player,before.aspect)
 const hit=stepTimeHoleGame({...before,distance:6500,story:'afterBoss',hostiles:[{x:point.x,y:point.y,vx:0,vy:0,age:0}]},.01,target,()=>.5)
 assert.equal(hit.hp,before.hp-1)
 assert.equal(hit.story,'afterBoss')
})


test('中ボス撃破後の敗北は6500mから全快で再開し、敵・弾・裂け目をリセットする',()=>{
 const lost={...beginTimeHoleGame(),phase:'over',bossDefeated:true,distance:9200,hp:0,energy:12,
  score:4200,kills:24,elapsed:110,riftsPassed:3,rift:{x:.3,gapY:.4,age:3},
  story:'afterBoss',storyTime:7,shots:[{x:.5,y:.5,age:.1}],hostiles:[{x:.4,y:.4,vx:-.1,vy:0,age:0}]}
 const retry=retryAfterTimeHoleBoss(lost,.7)
 assert.equal(retry.phase,'playing');assert.equal(retry.distance,6500)
 assert.equal(retry.hp,5);assert.equal(retry.energy,100);assert.equal(retry.aspect,.7)
 assert.equal(retry.bossDefeated,true);assert.equal(retry.boss,null)
 assert.equal(retry.story,'afterBoss');assert.equal(retry.storyTime,0)
 assert.equal(retry.score,4200);assert.equal(retry.kills,24)
 assert.deepEqual(retry.shots,[]);assert.deepEqual(retry.hostiles,[]);assert.deepEqual(retry.enemies,[])
 assert.equal(retry.rift,null);assert.equal(retry.riftsPassed,0)
 assert.equal(retry.utsuroMet,false);assert.equal(retry.utsuro,null)
 const moving=stepTimeHoleGame(retry,.05,retry.player,()=>.5,.7)
 assert.ok(moving.distance>6500);assert.equal(moving.boss,null)
 assert.ok(moving.shots.length>0);assert.ok(moving.storyTime>0)
 const again=retryAfterTimeHoleBoss({...moving,phase:'over',hp:0})
 assert.equal(again.distance,6500);assert.equal(again.bossDefeated,true)
 assert.equal(lost.hp,0);assert.equal(lost.distance,9200)
})
