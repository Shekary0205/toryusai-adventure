import test from 'node:test'
import assert from 'node:assert/strict'
import { FALL_CAST, FALL_CONTACT, FALL_CUT, fallActor, fallCamera } from '../src/subspaceFallMotion.ts'

test('落下の絵が順に切り替わり、全員が接地後は横たわる', () => {
  for (const character of FALL_CAST) {
    assert.deepEqual([.4, 1.8, 3.1, 6].map(t => fallActor(character, t, 1280, 800).pose), [0, 1, 2, 3])
    const before = fallActor(character, FALL_CONTACT[character] - .01, 1280, 800)
    const contact = fallActor(character, FALL_CONTACT[character], 1280, 800)
    assert.equal(before.grounded, false)
    assert.equal(contact.grounded, true)
    assert.equal(contact.y, contact.floor)
  }
})

test('引きのカット後は重力で加速し、着地の反動後には位置が完全に止まる', () => {
  for (const character of FALL_CAST) {
    const samples = [FALL_CUT, FALL_CUT + .3, FALL_CUT + .6].map(t => fallActor(character, t, 1280, 800))
    assert.ok(samples[2].y - samples[1].y > samples[1].y - samples[0].y)
    const resting = fallActor(character, 7, 1280, 800)
    for (const t of [8, 12, 18, 22, 24, 27]) {
      const actor = fallActor(character, t, 1280, 800)
      assert.deepEqual([actor.x, actor.y, actor.rotation, actor.width, actor.scaleY], [resting.x, resting.y, resting.rotation, resting.width, resting.scaleY])
    }
  }
})

test('台詞送りや再生し直しでも同じ姿勢になり、狭い画面でも着地が収まる', () => {
  for (const [w, h] of [[1280, 800], [390, 844], [844, 390]]) for (const character of FALL_CAST) {
    const sought = fallActor(character, 5.6, w, h)
    fallActor(character, 25, w, h)
    assert.deepEqual(fallActor(character, 5.6, w, h), sought)
    const resting = fallActor(character, 8, w, h)
    assert.ok(resting.x - resting.width / 2 > 0)
    assert.ok(resting.x + resting.width / 2 < w)
    assert.ok(resting.y < h * .72)
  }
})

test('動きを抑えた設定では画面揺れと回転をなくし、姿勢の変化は残す', () => {
  for (const t of [0, 1.5, 3.1, 4.2, 5.13, 8, 24]) {
    assert.deepEqual(fallCamera(t, 390, 844, true), { x: 0, y: 0, tilt: 0 })
    for (const character of FALL_CAST) assert.equal(fallActor(character, t, 390, 844, true).rotation, 0)
  }
  assert.equal(fallActor('ryu', 8, 390, 844, true).pose, 3)
})
