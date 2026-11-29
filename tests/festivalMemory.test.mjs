import test from 'node:test'
import assert from 'node:assert/strict'
import { shotTarget, shootingTargets, fireworkGauge, fireworkLaunches, sealFits, SHRINE_SEALS, emergingTalisman, TALISMAN_READY_MS } from '../src/festivalMemoryRules.ts'
test('射的は動く的だけを判定し、倒した的を二重に数えない',()=>{
 const t=2000,p=shootingTargets(t)[1]
 assert.equal(shotTarget(p,t,[]),1)
 assert.equal(shotTarget(p,t,[1]),-1)
 assert.equal(shotTarget({x:0,y:0},t,[]),-1)
 assert.notDeepEqual(shootingTargets(0),shootingTargets(t))
})
test('花火は金色の帯だけで点火成功し、往復する',()=>{
 assert.equal(fireworkLaunches(0),false)
 assert.equal(fireworkLaunches(450),true)
 assert.equal(fireworkLaunches(900),false)
 assert.equal(fireworkLaunches(1350),true)
 assert.ok(fireworkGauge(1800)<.001)
})
test('お札は対応した印だけに貼れ、鳥居から手元へ現れる',()=>{
 SHRINE_SEALS.forEach((p,i)=>{assert.equal(sealFits(p,i),true);assert.equal(sealFits(SHRINE_SEALS[(i+1)%3],i),false)})
 assert.equal(sealFits({x:500,y:600},0),false)
 assert.equal(sealFits(SHRINE_SEALS[0],3),false)
 assert.deepEqual(emergingTalisman(0),{x:500,y:295})
 assert.deepEqual(emergingTalisman(TALISMAN_READY_MS),{x:500,y:600})
})
