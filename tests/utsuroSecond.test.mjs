import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceHeart, heartPoint, letterFits, chooseMemoryGame } from '../src/utsuroSecondRules.ts'
test('各回答で5種類の記憶を均等に抽選できる',()=>{
 const games=Array.from({length:5},(_,i)=>chooseMemoryGame(()=>(i+.5)/5))
 assert.deepEqual(games,['letter','ribbon','shooting','fireworks','shrine'])
 assert.equal(chooseMemoryGame(()=>.999),'shrine')
})
test('投函口の外は失敗し、ハートは順番に結ぶ必要がある',()=>{
 assert.equal(letterFits({x:520,y:250},{x:500,y:235}),true)
 assert.equal(letterFits({x:700,y:250},{x:500,y:235}),false)
 assert.equal(advanceHeart(0,heartPoint(.5)),0)
 let progress=0;for(let i=1;i<=32;i++)progress=advanceHeart(progress,heartPoint(i/32))
 assert.equal(progress,32)
})
