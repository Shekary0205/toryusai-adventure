import test from 'node:test'
import assert from 'node:assert/strict'
import { ENDING_SCENES, ENDING_TIMING, ENDING_DIALOGUE, ENDING_LEGEND, nextEndingScene, createEndingClock } from '../src/festivalEndingSequence.ts'
import { readProgress } from '../src/storyProgress.ts'
import { AWAKENING_DURATION, awakeningAtmosphere, awakeningMotion, dragonSliceOffset, endingDragonLayout, endingDragonShot } from '../src/festivalAwakeningMotion.ts'
import { sealLayout, sealMotion, sealTime, sealTreeLayout, sealVine } from '../src/festivalSealMotion.ts'

test('暴走から変身・封印・現実のショー・祭りの由来を経て、終幕に到達する', () => {
  const visited = ['warning']
  while (visited.at(-1) !== 'end') {
    assert.ok(visited.length < 20)
    visited.push(nextEndingScene(visited.at(-1)))
  }
  assert.deepEqual(visited, ['warning', 'rampage', 'promise', 'awakening', 'seal', 'farewell', 'return', 'applause', 'reunion', 'legend', 'end'])
  assert.equal(nextEndingScene('end'), 'end')
  for (const scene of ENDING_SCENES.slice(0, -1)) assert.ok(ENDING_TIMING[scene] || ENDING_DIALOGUE[scene] || scene === 'legend' && ENDING_LEGEND.paragraphs.length)
})

test('演出の停止中と非表示中は時間を進めず、復帰時にも場面を飛ばさない', () => {
  const clock = createEndingClock('awakening')
  clock.step(0, true)
  assert.equal(clock.step(40, true).elapsed, 40)
  clock.step(40, false)
  assert.equal(clock.step(60040, false).elapsed, 40)
  assert.equal(clock.step(60060, true).elapsed, 40)
  assert.equal(clock.step(60100, true).elapsed, 80)
  assert.equal(clock.step(90100, true).elapsed, 160)
})

test('全自動場面で音の合図と完了通知が一度だけ発生する', () => {
  for (const [scene, timing] of Object.entries(ENDING_TIMING)) {
    const clock = createEndingClock(scene), sounds = []
    let completed = 0
    for (let ms = 0; ms <= timing.duration + 1000; ms += 20) {
      const frame = clock.step(ms, true)
      sounds.push(...frame.sounds); completed += Number(frame.complete)
      if (ms < timing.duration) assert.equal(frame.complete, false)
    }
    assert.deepEqual(sounds, timing.cues.map(cue => cue[1]))
    assert.equal(completed, 1)
  }
  for (const scene of ['reunion', 'legend']) {
    const readingClock = createEndingClock(scene)
    for (let ms = 0; ms < 20000; ms += 40) assert.equal(readingClock.step(ms, true).complete, false)
  }
})

test('覚醒中は根を固定して幹をしならせ、封印への切り替えでも姿が跳ねない', () => {
  const start = awakeningMotion(0, 'awakening', false)
  const growing = awakeningMotion(4400, 'awakening', false)
  const end = awakeningMotion(AWAKENING_DURATION, 'awakening', false)
  const seal = awakeningMotion(0, 'seal', false)
  assert.equal(start.opacity, 0)
  assert.ok(growing.opacity > 0 && growing.grow > 0 && growing.grow < 1)
  assert.ok(Math.abs(dragonSliceOffset(0, 600, growing)) > 50, 'the neck visibly bends as it emerges')
  for (let ms = 0; ms <= AWAKENING_DURATION; ms += 40) {
    assert.equal(Math.abs(dragonSliceOffset(1, 600, awakeningMotion(ms, 'awakening', false))), 0)
  }
  assert.equal(end.opacity, 1)
  assert.equal(end.grow, seal.grow)
  assert.ok(Math.abs(dragonSliceOffset(0, 600, end) - dragonSliceOffset(0, 600, seal)) < 1)
  assert.ok(Math.abs(end.scaleY - seal.scaleY) < .001)
})

test('動きを減らす設定では龍を静止表示し、縦横どちらも見切れない', () => {
  assert.deepEqual(awakeningMotion(0, 'awakening', true), awakeningMotion(8000, 'awakening', true))
  for (const [width, height] of [[1365, 900], [390, 844], [320, 568], [844, 390]]) {
    const layout = endingDragonLayout(width, height)
    const artWidth = Math.min(layout.width, layout.height * 1149 / 1373)
    assert.ok(layout.x - artWidth / 2 >= 0)
    assert.ok(layout.x + artWidth / 2 <= width)
    assert.ok(layout.floor - layout.height >= 64)
  }
})

test('覚醒の寄りで龍が画面を満たし、引きの終点が封印の構図につながる', () => {
  for (const [width, height] of [[1365, 900], [390, 844], [320, 568], [844, 390]]) {
    const close = endingDragonShot(width, height, 8500, false)
    assert.ok(close.height > height, 'the towering tree extends beyond the viewport')
    assert.ok(close.width > width * .65, 'the dragon uses the full composition')
    assert.deepEqual(endingDragonShot(width, height, 0, false), endingDragonLayout(width, height))
    const end = endingDragonShot(width, height, AWAKENING_DURATION, false)
    assert.deepEqual(end, endingDragonLayout(width, height))
    assert.deepEqual(endingDragonShot(width, height, 0, true), endingDragonShot(width, height, 8000, true))
  }
  assert.ok(awakeningAtmosphere(6300, false).impact > .9)
  assert.equal(awakeningAtmosphere(AWAKENING_DURATION, false).wind, 0)
  assert.deepEqual(awakeningAtmosphere(0, true), awakeningAtmosphere(9000, true))
})

test('うつろは覚醒の引きで現れ、場面の境界を同じ姿と枝で通過する', () => {
  assert.equal(sealMotion(sealTime('awakening', 12000), false).actor, 0)
  assert.ok(sealMotion(sealTime('awakening', 15000), false).actor > .6)
  assert.equal(sealTime('warning', 0), null)
  for (const [from, end, to] of [['awakening', AWAKENING_DURATION, 'seal'], ['seal', 9200, 'farewell']]) {
    const a = sealTime(from, end), b = sealTime(to, 0)
    assert.equal(a, b)
    assert.deepEqual(sealMotion(a, false), sealMotion(b, false))
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      assert.deepEqual(sealTreeLayout(w, h, a), sealTreeLayout(w, h, b))
      for (let i = 0; i < 6; i++) assert.deepEqual(sealVine(w, h, a, i, false), sealVine(w, h, b, i, false))
    }
  }
  assert.equal(sealMotion(7000 / 1000, false).actor, 0)
  assert.equal(sealMotion(8, false).seal, 1)
  assert.equal(sealMotion(4.9, true).impact, 0)
  assert.equal(sealMotion(3, true).sway, 0)
})

test('藤は大木から連続して伸び、前後に巻きつき、封印時に内側へ締まる', () => {
  for (const [w, h] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) {
    const layout = sealLayout(w, h)
    assert.ok(layout.x - layout.actorHeight / 3 > 0 && layout.x + layout.actorHeight / 3 < w)
    assert.ok(layout.y - layout.actorHeight / 2 > 60)
    for (let i = 0; i < 6; i++) {
      assert.equal(sealVine(w, h, -1, i, false).length, 0)
      const partial = sealVine(w, h, 1.5, i, false), grown = sealVine(w, h, 4.3, i, false), bound = sealVine(w, h, 6.6, i, false)
      assert.ok(partial.length < grown.length)
      assert.ok(grown.some(p => p.z > 0) && grown.some(p => p.z < 0), 'branches pass both behind and in front')
      assert.ok(grown[0].width > grown.at(-1).width * 5, 'branches taper at the growing tip')
      const distance = p => Math.hypot(p.x - layout.x, p.y - layout.y)
      assert.ok(distance(bound.at(-1)) < distance(grown.at(-1)) * .3)
      for (const p of grown) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && p.width > 0)
    }
  }
})

test('クリア済みのセーブは過去編を再開せず、スタンプと過去の記録を保持する', () => {
  const rooms = [{ id: 'MAGIC', map: 'indoor2', role: 'stage' }, { id: 'A6', map: 'outdoor', role: 'stage' }]
  const save = { cleared: ['A6', 'MAGIC'], stars: { A6: 3, MAGIC: 2 }, endingSeen: true, pastEntry: 'map', pastProgress: { cleared: ['PAST-GATE'], activeMap: 'outdoor', timeHoleStage: 'minigame' } }
  const restored = readProgress(JSON.stringify(save), rooms)
  assert.equal(restored.endingSeen, true)
  assert.equal(restored.pastEntry, undefined)
  assert.deepEqual(restored.stars, save.stars)
  assert.deepEqual(restored.pastProgress.cleared, ['PAST-GATE'])
  const oldSave = readProgress(JSON.stringify({ ...save, endingSeen: undefined }), rooms)
  assert.equal(oldSave.pastEntry, 'map')
  assert.equal(oldSave.endingSeen, undefined)
})
