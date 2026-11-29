import test from 'node:test'
import assert from 'node:assert/strict'
import { battleTimingZones, battleTimingQuality } from '../src/battleTiming.ts'
import { DRAGON_TIMING, dragonTimingQuality } from '../src/dragonBattleRules.ts'

test('両端PERFECTは左右対称で、中央は通常ヒットになる', () => {
  const windows = DRAGON_TIMING.normal
  for (const position of [0, 15, 85, 100]) assert.deepEqual(battleTimingQuality(position, windows, true), {quality:'perfect',mult:2.2})
  for (const position of [15.01, 28, 72, 84.99]) assert.deepEqual(battleTimingQuality(position, windows, true), {quality:'good',mult:1.4})
  for (const position of [28.01, 50, 71.99]) assert.deepEqual(battleTimingQuality(position, windows, true), {quality:'hit',mult:1})
})
test('表示する帯と判定が一致し、反転してもPERFECT・GOODの総幅を保つ', () => {
  for (const windows of Object.values(DRAGON_TIMING)) {
    for (const edges of [true, false]) {
      for (const [quality, width] of Object.entries(windows)) {
        const zones=battleTimingZones(width, edges)
        assert.equal(zones.reduce((sum,z)=>sum+z.width,0),width*2)
        for (let pos=0;pos<=100;pos+=.25) {
          const inZone=zones.some(z=>pos>=z.left&&pos<=z.left+z.width)
          const judged=battleTimingQuality(pos,windows,edges).quality
          assert.equal(quality==='perfect'?judged==='perfect':judged!=='hit',inZone)
        }
      }
    }
  }
})
test('反転なしでは従来の中央判定と龍縛の判定を保つ', () => {
  for (const bound of [false,true]) {
    for (let pos=0;pos<=100;pos+=.5) assert.deepEqual(battleTimingQuality(pos,bound?DRAGON_TIMING.bound:DRAGON_TIMING.normal),dragonTimingQuality(pos,bound))
  }
  for (const pos of [-1,101,NaN,Infinity]) assert.equal(battleTimingQuality(pos,DRAGON_TIMING.normal,true).quality,'hit')
})
