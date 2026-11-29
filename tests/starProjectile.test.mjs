import test from 'node:test'
import assert from 'node:assert/strict'
import { STAR_THROW, applyThrownStar, nextStarTarget, starFlightPoint } from '../src/starProjectileRules.ts'

test('星の3連投は1発ずつHPを減らし、入力配列を変更しない', () => {
  const party=[{hp:50},{hp:36},{hp:32}]
  let next=party
  for(let i=0;i<STAR_THROW.count;i++) {
    const hit=applyThrownStar(next,0)
    assert.equal(hit.damage,2);assert.equal(hit.defeated,false);next=hit.party
  }
  assert.deepEqual(next,[{hp:44},{hp:36},{hp:32}])
  assert.deepEqual(party,[{hp:50},{hp:36},{hp:32}])
})
test('戦闘不能の味方を飛ばし、最後の1HPで正しく敗北する', () => {
  const party=[{hp:0},{hp:1},{hp:0}]
  assert.equal(nextStarTarget(party,0),1)
  assert.equal(nextStarTarget(party,2),1)
  assert.equal(applyThrownStar(party,0).damage,0)
  const hit=applyThrownStar(party,1)
  assert.deepEqual(hit,{party:[{hp:0},{hp:0},{hp:0}],damage:1,defeated:true})
  assert.equal(nextStarTarget(hit.party,0),-1)
  assert.equal(nextStarTarget([],0),-1)
  assert.equal(applyThrownStar(party,-1).damage,0)
})
test('星は敵から出て対象カードへ到達し、途中は画面の脇を通る', () => {
  const from={x:200,y:160},to={x:120,y:760}
  assert.deepEqual(starFlightPoint(from,to,10,0),from)
  const end=starFlightPoint(from,to,10,1)
  assert.ok(Math.abs(end.x-to.x)<.001&&Math.abs(end.y-to.y)<.001)
  const middle=starFlightPoint(from,to,10,.5)
  assert.ok(middle.x<to.x)
  assert.ok(middle.y>from.y&&middle.y<to.y)
  assert.ok(STAR_THROW.interval>STAR_THROW.charge+STAR_THROW.flight+STAR_THROW.stagger*2+STAR_THROW.impact)
})
