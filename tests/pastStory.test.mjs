import test from 'node:test'
import assert from 'node:assert/strict'
import { PAST_STOPS, PAST_DEPARTMENTS, emptyPastProgress, clearPastStop, movePastMap, nextPastStop, pastLockReason, pastMapUnlocked, pastStopVisible, readPastProgress, needsPastOutdoorGuide, needsPastEntranceGuide, completePastEntranceGuide, clearPastSmoke } from '../src/pastStoryProgress.ts'
import { PAST_BATTLES, createPastQuizDeck } from '../src/pastStoryContent.ts'
import { readProgress } from '../src/storyProgress.ts'
import { developerProgress } from '../src/developerProgress.ts'

const purify = progress => ['wind', 'pulse', 'memory'].reduce(clearPastSmoke, progress)
const win = (progress, id) => clearPastStop(movePastMap(id === 'PAST-GATE' ? purify(progress) : progress, PAST_STOPS.find(stop => stop.id === id).map), id)
const visible = progress => PAST_STOPS.filter(stop => pastStopVisible(stop.id, progress)).map(stop => stop.id)

test('過去編の開発者スキップは対象戦を未クリアのまま挑戦可能にする', () => {
  for (const stop of PAST_STOPS) {
    const saved = developerProgress(stop.id)
    assert.equal(saved.pastEntry, 'map')
    assert.equal(saved.pastProgress.activeMap, stop.map)
    assert.equal(saved.pastProgress.cleared.includes(stop.id), false)
    assert.equal(pastStopVisible(stop.id, saved.pastProgress), true)
    assert.equal(pastLockReason(stop.id, saved.pastProgress), null)
    assert.deepEqual(readPastProgress(saved.pastProgress), saved.pastProgress)
  }
})

test('黒煙浄化→入口→本部の順。最初は入口も黒煙で閉ざされている', () => {
  const start = emptyPastProgress()
  assert.deepEqual(visible(start), ['PAST-GATE', 'PAST-HQ'])
  assert.equal(nextPastStop(start), undefined)
  assert.ok(pastLockReason('PAST-GATE', start))
  assert.strictEqual(clearPastStop(start, 'PAST-GATE'), start)
  assert.equal(nextPastStop(purify(start)).id, 'PAST-GATE')
  assert.equal(pastMapUnlocked('indoor', start), false)
  assert.strictEqual(clearPastStop(start, 'PAST-HQ'), start)
  assert.strictEqual(movePastMap(start, 'indoor'), start)
  const gate = win(start, 'PAST-GATE')
  assert.equal(nextPastStop(gate).id, 'PAST-HQ')
  assert.equal(pastMapUnlocked('indoor', gate), false)
  assert.deepEqual(visible(gate), ['PAST-GATE', 'PAST-HQ'])
})

test('本部勝利で室内だけを開放し、学友会勝利までは全部門と大行列ドラゴンを隠す', () => {
  const hq = win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ')
  assert.equal(pastMapUnlocked('indoor', hq), true)
  assert.equal(nextPastStop(hq).id, 'PAST-ENTRANCE')
  assert.deepEqual(visible(hq), ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI'])
  assert.strictEqual(clearPastStop(hq, 'PAST-ONI'), hq, '屋外から室内戦の勝利を記録できない')
  for (const id of [...PAST_DEPARTMENTS, 'PAST-DRAGON']) assert.ok(pastLockReason(id, hq))
  const indoor = movePastMap(hq, 'indoor')
  assert.ok(pastLockReason('PAST-ONI', indoor))
  assert.strictEqual(clearPastStop(indoor, 'PAST-ONI'), indoor, '案内担当を飛ばして学友会をクリアできない')
  const entrance = win(indoor, 'PAST-ENTRANCE')
  assert.equal(nextPastStop(entrance).id, 'PAST-ONI')
  assert.equal(pastLockReason('PAST-ONI', entrance), null)
  const oni = win(entrance, 'PAST-ONI')
  for (const id of PAST_DEPARTMENTS) {
    assert.equal(pastStopVisible(id, oni), true)
    assert.equal(pastLockReason(id, oni), null)
  }
  assert.equal(pastStopVisible('PAST-DRAGON', oni), false)
})

test('エントランス案内は入場時に始まり、未読で再開すれば再表示し、読了後の再訪では繰り返さない', () => {
  const outdoor = win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ')
  assert.equal(needsPastEntranceGuide(outdoor), false)
  assert.strictEqual(completePastEntranceGuide(outdoor), outdoor)
  const indoor = movePastMap(outdoor, 'indoor')
  assert.equal(needsPastEntranceGuide(indoor), true)
  assert.equal(needsPastEntranceGuide(readPastProgress(JSON.parse(JSON.stringify(indoor)))), true)
  const introduced = completePastEntranceGuide(indoor)
  assert.equal(needsPastEntranceGuide(readPastProgress(introduced)), false)
  assert.deepEqual(introduced.cleared, ['PAST-GATE', 'PAST-HQ'], '案内だけで学友会をクリアしない')
  assert.equal(needsPastEntranceGuide(movePastMap(movePastMap(introduced, 'outdoor'), 'indoor')), false)
  assert.equal(readPastProgress({ ...emptyPastProgress(), entranceSeen: true }).entranceSeen, undefined)
  assert.equal(needsPastEntranceGuide(win(win(indoor, 'PAST-ENTRANCE'), 'PAST-ONI')), false, '加入後の旧セーブでは初訪問の案内を出さない')
})

test('全部門をどの順で回っても、3部門クリア後だけエントランスの龍に挑戦できる', () => {
  const before = win(win(win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ'), 'PAST-ENTRANCE'), 'PAST-ONI')
  const permutations = xs => xs.length ? xs.flatMap((x, i) => permutations(xs.filter((_, j) => i !== j)).map(tail => [x, ...tail])) : [[]]
  for (const order of permutations(PAST_DEPARTMENTS)) {
    let progress = before
    for (const id of order) {
      assert.equal(pastStopVisible('PAST-DRAGON', progress), false)
      progress = win(progress, id)
      assert.deepEqual(readPastProgress(JSON.parse(JSON.stringify(progress))), readPastProgress(progress))
    }
    assert.equal(nextPastStop(progress).id, 'PAST-DRAGON')
    assert.equal(nextPastStop(progress).map, 'indoor')
    assert.equal(pastLockReason('PAST-DRAGON', progress), null)
    assert.equal(pastStopVisible('PAST-DRAGON', progress), true)
    const final = win(progress, 'PAST-DRAGON')
    assert.equal(final.cleared.length, 8)
    assert.equal(nextPastStop(final).id, 'PAST-GATE')
    assert.equal(final.dragonGateReturn, 'warning')
    const returning = readPastProgress({ ...final, dragonGateReturn: 'gate' })
    assert.equal(returning.dragonGateReturn, 'gate')
    assert.equal(nextPastStop(returning).id, 'PAST-GATE')
    assert.equal(nextPastStop(readPastProgress({ ...returning, dragonGateReturn: 'arrived' })), undefined)
    assert.strictEqual(clearPastStop(final, 'PAST-DRAGON'), final, '再戦で重複加算しない')
  }
})

test('保存復元で順序飛ばし・未知ID・不正な会場を除外。現代の進行と混ぜない', () => {
  assert.deepEqual(readPastProgress(null), emptyPastProgress())
  assert.deepEqual(readPastProgress({ activeMap: 'indoor', cleared: ['PAST-HQ', 'PAST-ONI', 'PAST-DRAGON', 'B2'] }), emptyPastProgress())
  assert.deepEqual(readPastProgress({ activeMap: 'indoor', cleared: ['PAST-GATE', 'PAST-GATE', 'PAST-PUBLICITY', 'bogus'] }), { activeMap: 'outdoor', cleared: ['PAST-GATE'] })
  const partial = win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ')
  const rooms = [{ id: 'MAGIC', role: 'stage', map: 'indoor2' }]
  const raw = { cleared: ['MAGIC'], stars: {}, pastEntry: 'map', pastProgress: { ...partial, activeMap: 'indoor' } }
  assert.deepEqual(readProgress(JSON.stringify(raw), rooms), raw)
  assert.equal(readProgress(JSON.stringify({ ...raw, cleared: [] }), rooms).pastProgress, undefined)
  assert.equal(readProgress(JSON.stringify({ cleared: ['MAGIC'] }), rooms).pastProgress, undefined, '旧セーブに過去のクリアを付与しない')
})

test('過去への到着会話の途中で再開しても黒煙浄化を飛ばさず、完了後はマップへ戻る', () => {
  const rooms = [{ id: 'MAGIC', role: 'stage', map: 'indoor2' }]
  const arrival = { cleared: ['MAGIC'], stars: {}, pastEntry: 'arrival', pastProgress: emptyPastProgress() }
  const restored = readProgress(JSON.stringify(arrival), rooms)
  assert.equal(restored.pastEntry, 'arrival')
  assert.equal(nextPastStop(restored.pastProgress), undefined)
  assert.ok(pastLockReason('PAST-GATE', restored.pastProgress))
  assert.equal(readProgress(JSON.stringify({ ...arrival, pastEntry: 'map' }), rooms).pastEntry, 'map')
  assert.equal(readProgress(JSON.stringify({ ...arrival, cleared: [] }), rooms).pastEntry, undefined)
})

test('過去の各戦闘は最初の一巡で専用問題を重複せず出題する', () => {
  for (const stop of PAST_STOPS) {
    const content = PAST_BATTLES[stop.id]
    assert.ok(content.intro.length && content.victory.length)
    assert.ok(content.hp > 0 && content.questions.length >= 5)
    const deck = createPastQuizDeck(stop.id, () => .42)
    const seen = new Set()
    for (let i = 0; i < content.questions.length; i++) {
      const q = deck.next()
      assert.equal(seen.has(q.text), false)
      seen.add(q.text)
      assert.equal(new Set(q.choices).size, 4)
      assert.equal(q.choices.filter(choice => choice === q.answer).length, 1)
      assert.ok(q.note)
    }
  }
})


test('広報を先に倒したら屋外移動を案内し、移動後・再読込後は繰り返さない', () => {
  const oni = win(win(win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ'), 'PAST-ENTRANCE'), 'PAST-ONI')
  assert.equal(needsPastOutdoorGuide(oni), false)
  const publicity = win(oni, 'PAST-PUBLICITY')
  assert.equal(needsPastOutdoorGuide(publicity), true)
  assert.equal(needsPastOutdoorGuide(readPastProgress(publicity)), true)
  const visited = movePastMap(publicity, 'outdoor')
  assert.equal(visited.outdoorAfterOniSeen, true)
  assert.equal(needsPastOutdoorGuide(movePastMap(readPastProgress(visited), 'indoor')), false)
  const outdoorFirst = movePastMap(movePastMap(oni, 'outdoor'), 'indoor')
  assert.equal(needsPastOutdoorGuide(win(readPastProgress(outdoorFirst), 'PAST-PUBLICITY')), false)
  for (const id of ['PAST-INTERNAL', 'PAST-EXTERNAL']) {
    const legacy = { ...win(win(oni, id), 'PAST-PUBLICITY'), outdoorAfterOniSeen: undefined }
    assert.equal(needsPastOutdoorGuide(readPastProgress(legacy)), false)
  }
  assert.equal(readPastProgress({ ...emptyPastProgress(), outdoorAfterOniSeen: true }).outdoorAfterOniSeen, undefined)
})

test('タイムホールの見送り・入場待ち・ミニゲーム移動先を保存復元する', () => {
  let progress = emptyPastProgress()
  for (const stop of PAST_STOPS) progress = win(progress, stop.id)
  for (const timeHoleStage of ['farewell', 'ready', 'minigame']) {
    const restored = readPastProgress({ ...progress, dragonGateReturn: 'arrived', timeHoleStage })
    assert.equal(restored.timeHoleStage, timeHoleStage)
    assert.equal(restored.dragonGateReturn, 'arrived')
  }
  assert.equal(readPastProgress({ ...progress, dragonGateReturn: 'gate', timeHoleStage: 'minigame' }).timeHoleStage, undefined)
  assert.equal(readPastProgress({ ...progress, dragonGateReturn: 'arrived', timeHoleStage: 'unknown' }).timeHoleStage, 'ready')
})

test('developer shortcut after the dragon starts the return-to-gate conversation', () => {
  const saved = developerProgress('past-dragon-after')
  assert.equal(saved.pastEntry, 'map')
  assert.equal(saved.pastProgress.activeMap, 'indoor')
  assert.equal(saved.pastProgress.dragonGateReturn, 'warning')
  assert.ok(saved.pastProgress.cleared.includes('PAST-DRAGON'))
  assert.equal(saved.pastProgress.oniRecruitment, 'joined')
  assert.equal(saved.pastProgress.timeHoleStage, undefined)
})


test('新設戦闘の再開・再挑戦と旧セーブの進行維持', () => {
  const before = completePastEntranceGuide(movePastMap(win(win(emptyPastProgress(), 'PAST-GATE'), 'PAST-HQ'), 'indoor'))
  const resumed = readPastProgress(JSON.parse(JSON.stringify(before)))
  assert.equal(nextPastStop(resumed).id, 'PAST-ENTRANCE')
  assert.equal(pastLockReason('PAST-ENTRANCE', resumed), null)
  assert.ok(pastLockReason('PAST-ONI', resumed))
  const won = win(resumed, 'PAST-ENTRANCE')
  assert.equal(pastLockReason('PAST-ONI', readPastProgress(won)), null)
  assert.strictEqual(clearPastStop(won, 'PAST-ENTRANCE'), won)
  const legacy = readPastProgress({ ...before, cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ONI', 'PAST-PUBLICITY'] })
  assert.deepEqual(legacy.cleared, ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE', 'PAST-ONI', 'PAST-PUBLICITY'])
  assert.deepEqual(readPastProgress(legacy), legacy)
})


test('鬼撃破直前のスキップ後も、初勝利の加入会話・編成チュートリアルを残す', () => {
  const saved = developerProgress('past-oni-last-hit')
  assert.equal(saved.pastEntry, 'map')
  assert.equal(saved.pastProgress.activeMap, 'indoor')
  assert.equal(saved.pastProgress.cleared.includes('PAST-ONI'), false)
  assert.equal(pastLockReason('PAST-ONI', saved.pastProgress), null)
  const won = clearPastStop(saved.pastProgress, 'PAST-ONI')
  assert.equal(won.oniRecruitment, 'conversation')
  assert.equal(won.formationTutorialSeen, undefined)
})
