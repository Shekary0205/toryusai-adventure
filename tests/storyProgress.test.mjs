import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lockReasons, recordClear, stampCounts, nextDestination, readProgress, NORMAL_UNLOCK_WAVES, isMapUnlocked } from '../src/storyProgress.ts'
import { developerProgress } from '../src/developerProgress.ts'

// 実際のマップから対象IDを読み、出展の増減に対して到達可能性も確認する。
const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const roomBlock = source.split('const ROOMS: Room[] = [')[1].split('\n]\n')[0]
const rooms = [...roomBlock.matchAll(/id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'([^']+)'/g)]
  .map(([, id, map, role]) => ({ id, map, role }))
const room = id => rooms.find(r => r.id === id)
const reachable = rooms.filter(r => r.role === 'stage' && isMapUnlocked(r.map, new Set(['B2'])))
const locked = (id, cleared) => lockReasons(room(id), rooms, cleared).length > 0
const normal = rooms.filter(r => r.role === 'stage' && r.map === 'outdoor' && !['A10', 'C4', 'B2', 'A6'].includes(r.id)).map(r => r.id)
const atCount = n => new Set(['A6', ...normal.slice(0, n - 1)])

test('開発用スキップは通常の到達条件を満たし、対象は未クリアのままにする', () => {
  for (const [destination, expectedCount] of [['A10', 4], ['C4', 6], ['B2', 8]]) {
    const progress = developerProgress(destination)
    const cleared = new Set()
    for (const id of progress.cleared) {
      assert.equal(locked(id, cleared), false, `${id}に通常の順番で到達できる`)
      cleared.add(id)
    }
    assert.equal(cleared.has(destination), false)
    assert.equal(locked(destination, cleared), false)
    assert.equal(nextDestination(rooms, cleared), destination)
    assert.equal(stampCounts(rooms, cleared).normal, expectedCount)
    assert.equal(cleared.has('A10'), destination !== 'A10')
    assert.equal(cleared.has('C4'), destination === 'B2')
    assert.deepEqual(readProgress(JSON.stringify(progress), rooms), progress)
  }
})

test('初戦勝利まではA6のみ。施設案内にはロックをかけない', () => {
  assert.ok(rooms.length > 50)
  const empty = new Set()
  assert.equal(locked('A6', empty), false)
  for (const r of rooms.filter(r => r.role === 'stage' && r.id !== 'A6')) assert.equal(locked(r.id, empty), true)
  assert.equal(locked('D1', empty), false)
  assert.equal(nextDestination(rooms, empty), 'A6')
})

test('4・6・8の境界と前提イベント。仲間スタンプは通常数から除く', () => {
  assert.equal(locked('A10', atCount(3)), true)
  assert.equal(locked('A10', atCount(4)), false)
  const six = atCount(6)
  assert.equal(locked('C4', six), true)
  six.add('A10')
  assert.equal(locked('C4', six), false)
  assert.equal(stampCounts(rooms, six).normal, 6)
  const five = atCount(5); five.add('A10')
  assert.equal(locked('C4', five), true)
  const eight = atCount(8); eight.add('A10')
  assert.equal(locked('B2', eight), true)
  eight.add('C4')
  assert.equal(locked('B2', eight), false)
  const seven = atCount(7); seven.add('A10'); seven.add('C4')
  assert.equal(locked('B2', seven), true)
  eight.add('B2')
  assert.equal(stampCounts(rooms, eight).normal, 8)
  assert.equal(locked('CAT', eight), false)
  eight.add('A6')
  assert.equal(stampCounts(rooms, eight).normal, 8)
})

test('KPAL終了後の新規2ブースで魔法学園を解放し、再戦と保存復元も正しく扱う', () => {
  const c = new Set([...developerProgress('KPAL-INDOOR').cleared, 'POLICE', 'KPAL-INDOOR'])
  assert.equal(stampCounts(rooms, c).postKpalBattles, 0)
  c.add('CAT'); c.add('KPAL-INDOOR')
  assert.equal(stampCounts(rooms, c).postKpalBattles, 0)
  for (const [i, id] of ['AROMA', 'PHOTO'].entries()) {
    assert.equal(locked('MAGIC', c), true)
    assert.equal(stampCounts(rooms, c).postKpalBattles, i)
    c.add(id)
  }
  assert.equal(locked('MAGIC', c), false)
  assert.equal(nextDestination(rooms, c), 'MAGIC')
  const restored = new Set(readProgress(JSON.stringify({ cleared: [...c], stars: {} }), rooms).cleared)
  assert.equal(stampCounts(rooms, restored).postKpalBattles, 2)
  assert.equal(locked('MAGIC', restored), false)
  restored.delete('KPAL-INDOOR')
  assert.equal(locked('MAGIC', restored), true)
})

test('通常ブース先回りでも詰まらず、現在公開中の出展を解放できる', () => {
  const c = atCount(normal.length + 1)
  for (const id of ['A10', 'C4', 'B2', 'CAT', 'CRAFT', 'LOCOMO', 'KPAL-INDOOR']) {
    assert.equal(locked(id, c), false); c.add(id)
  }
  let changed = true
  while (changed) {
    changed = false
    for (const r of rooms.filter(r => r.role === 'stage')) {
      if (!c.has(r.id) && !locked(r.id, c)) { c.add(r.id); changed = true }
    }
  }
  assert.equal(c.size, reachable.length)
})

test('保存の読み込みは不正JSON・未知ID・重複・星の範囲外に対応する', () => {
  assert.deepEqual(readProgress('{broken', rooms), { cleared: [], stars: {} })
  assert.deepEqual(readProgress(JSON.stringify({ cleared: ['A6', 'A6', 'no-such-id', 'D1'], stars: { A6: 4 } }), rooms), { cleared: ['A6'], stars: {} })
  assert.deepEqual(readProgress(JSON.stringify({ cleared: ['A6'], stars: { A6: 3 } }), rooms), { cleared: ['A6'], stars: { A6: 3 } })
})

test('室内導入の途中状態を復元し、無効な状態や猫部クリア済みの案内は復元しない', () => {
  const progress = { ...developerProgress('indoor-entry'), cleared: [...developerProgress('indoor-entry').cleared, 'B2'], indoorEntry: 'chapter' }
  for (const indoorEntry of ['chapter', 'arrival', 'tutorial', 'guide']) {
    const saved = { ...progress, indoorEntry }
    assert.deepEqual(readProgress(JSON.stringify(saved), rooms), saved)
  }
  for (const indoorEntry of ['unknown', {}, null]) {
    assert.equal(readProgress(JSON.stringify({ ...progress, indoorEntry }), rooms).indoorEntry, undefined)
  }
  assert.equal(readProgress(JSON.stringify({ ...progress, cleared: ['A6'] }), rooms).indoorEntry, undefined)
  assert.equal(readProgress(JSON.stringify({ ...progress, cleared: [...progress.cleared, 'CAT'] }), rooms).indoorEntry, undefined)
})

test('過去編は公演クリア後だけ復元し、扉と到着後を保存する', () => {
  const progress = developerProgress('past-entry')
  for (const pastEntry of ['chapter', 'map']) {
    const saved = { ...progress, pastEntry }
    assert.deepEqual(readProgress(JSON.stringify(saved), rooms), saved)
  }
  const beforeMagic = developerProgress('MAGIC')
  assert.equal(readProgress(JSON.stringify({ ...beforeMagic, pastEntry: 'map' }), rooms).pastEntry, undefined)
  for (const pastEntry of [undefined, 'unknown', {}, null]) {
    assert.equal(readProgress(JSON.stringify({ ...progress, pastEntry }), rooms).pastEntry, 'chapter')
  }
  const staleIndoor = { ...progress, cleared: ['A6', 'B2', 'MAGIC'], indoorEntry: 'chapter', pastEntry: 'map' }
  assert.equal(readProgress(JSON.stringify(staleIndoor), rooms).indoorEntry, undefined)
  assert.equal(readProgress(JSON.stringify(staleIndoor), rooms).pastEntry, 'map')
})

test('鬼の後は猫部へ案内し、室内バトル3つでKPAL、リボン後はさらに2ブースで魔法学園へ', () => {
  const progress = { ...developerProgress('indoor-entry'), cleared: [...developerProgress('indoor-entry').cleared, 'B2'], indoorEntry: 'chapter' }
  const cleared = new Set(progress.cleared)
  assert.equal(progress.indoorEntry, 'chapter')
  assert.equal(nextDestination(rooms, cleared), 'CAT')
  for (const [i, id] of ['CAT', 'CRAFT', 'LOCOMO'].entries()) {
    assert.equal(stampCounts(rooms, cleared).indoorBattles, i)
    assert.equal(locked('KPAL-INDOOR', cleared), true)
    assert.ok(lockReasons(room('KPAL-INDOOR'), rooms, cleared).some(s => s.includes(`あと${3 - i}つ`)))
    assert.equal(locked(id, cleared), false)
    cleared.add(id)
  }
  assert.equal(stampCounts(rooms, cleared).indoorBattles, 3)
  assert.equal(nextDestination(rooms, cleared), 'KPAL-INDOOR')
  assert.equal(locked('KPAL-INDOOR', cleared), false)
  cleared.add('KPAL-INDOOR')
  assert.equal(stampCounts(rooms, cleared).indoor, 4)
  assert.equal(stampCounts(rooms, cleared).indoorBattles, 3)
  assert.notEqual(nextDestination(rooms, cleared), 'MAGIC')
  for (const id of ['AROMA', 'PHOTO']) cleared.add(id)
  assert.equal(nextDestination(rooms, cleared), 'MAGIC')
})

test('猫部未クリアでも3つ勝てばKPALを優先し、旧セーブのガチャも再要求しない', () => {
  const cleared = new Set([...developerProgress('indoor-entry').cleared, 'B2', 'CRAFT', 'LOCOMO', 'MENARD'])
  assert.equal(nextDestination(rooms, cleared), 'KPAL-INDOOR')
  const legacy = new Set([...developerProgress('indoor-entry').cleared, 'B2', 'KPAL-INDOOR'])
  assert.equal(locked('KPAL-INDOOR', legacy), false)
  assert.notEqual(nextDestination(rooms, legacy), 'KPAL-INDOOR')
})

test('バトル数は別々の出展だけ。イベント、一覧、施設、再戦を数えない', () => {
  const extraRooms = [...rooms, { id: 'LIST', map: 'indoor2', role: 'stage', listOnly: true }]
  const cleared = new Set(['CAT', 'CAT', 'A6', 'KPAL-INDOOR', 'MAGIC', 'LIST', 'D1'])
  assert.equal(stampCounts(extraRooms, cleared).indoorBattles, 1)
})

test('室内3戦目・ガチャの開発用スキップも通常ルートで到達できる', () => {
  for (const [destination, wins, target] of [['indoor-third-battle', 2, 'LOCOMO'], ['KPAL-INDOOR', 3, 'KPAL-INDOOR']]) {
    const cleared = new Set()
    for (const id of developerProgress(destination).cleared) {
      assert.equal(locked(id, cleared), false, id)
      cleared.add(id)
    }
    assert.equal(stampCounts(rooms, cleared).indoorBattles, wins)
    assert.equal(nextDestination(rooms, cleared), target)
  }
})


test('通常出展を漏れなく一度だけ段階に割り当てる', () => {
  const ids = NORMAL_UNLOCK_WAVES.flatMap(w => w.ids)
  assert.equal(ids.length, new Set(ids).size)
  const ordinary = rooms.filter(r => r.role === 'stage' && !['A6', 'A10', 'C4', 'B2', 'KPAL-INDOOR', 'MAGIC'].includes(r.id))
  assert.deepEqual([...ids].sort(), ordinary.map(r => r.id).sort())
})

test('初戦後は通常4ブース。各段階の直前はロック、到達時に解放', () => {
  const initial = new Set(['A6'])
  assert.deepEqual(rooms.filter(r => r.role === 'stage' && !initial.has(r.id) && !locked(r.id, initial)).map(r => r.id).sort(), ['A2', 'A4', 'A7', 'C1'].sort())
  for (const wave of NORMAL_UNLOCK_WAVES) {
    for (const id of wave.ids) {
      if (!isMapUnlocked(room(id).map, new Set(['B2']))) {
        assert.equal(locked(id, new Set(rooms.map(r => r.id))), true, '未公開の会場は段階到達後も閉じている')
        continue
      }
      const c = new Set(['A6', 'A10', 'C4', 'B2'])
      const candidates = rooms.filter(r => r.role === 'stage' && r.id !== id &&
        (wave.counter === 'normal' ? r.map === 'outdoor' && !['A6', 'A10', 'C4', 'B2'].includes(r.id) : r.map !== 'outdoor' && r.id !== 'MAGIC'))
      const initialCount = stampCounts(rooms, c)[wave.counter]
      for (const r of candidates.slice(0, Math.max(0, wave.at - 1 - initialCount))) c.add(r.id)
      if (wave.at > initialCount) {
        assert.equal(locked(id, c), true, `${id}: threshold - 1`)
        c.add(candidates.find(r => !c.has(r.id)).id)
      }
      assert.equal(locked(id, c), false, `${id}: threshold`)
    }
  }
})

test('初期状態から異なる順で巡っても公開中の全出展へ到達し、途中で選択肢が尽きない', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let random = seed
    const c = new Set()
    const stages = reachable
    while (c.size < stages.length) {
      const available = stages.filter(r => !c.has(r.id) && !locked(r.id, c))
      if (!available.length) {
        const retry = nextDestination(rooms, c)
        assert.ok(retry, `seed ${seed}, ${c.size} cleared: deadlock`)
        const updated = recordClear(rooms, c, retry)
        assert.ok(stampCounts(rooms, updated).postKpalBattles > stampCounts(rooms, c).postKpalBattles)
        c.clear(); for (const id of updated) c.add(id)
        continue
      }
      if (!c.has('MAGIC')) {
        const next = nextDestination(rooms, c)
        assert.ok(next && !c.has(next) && !locked(next, c), '案内先は未クリアで挑戦可能')
      }
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0
      c.add(available[random % available.length].id)
    }
  }
})

test('旧セーブの通常出展は再ロックしない。再戦は必要数を増やさない', () => {
  const saved = readProgress(JSON.stringify({ cleared: ['A6', 'A8'], stars: { A8: 3 } }), rooms)
  const c = new Set(saved.cleared)
  assert.equal(locked('A8', c), false)
  const before = stampCounts(rooms, c)
  c.add('A8')
  assert.deepEqual(stampCounts(rooms, c), before)
  assert.equal(locked('B1', c), true)
})

test('通常スタンプや旧セーブの先行クリアでは、もりプロを飛ばしてKPAL・学友会に挑戦できない', () => {
  const gates = ['C4', 'B2', 'KPAL-INDOOR']
  for (const earlier of [[], ['C4'], ['C4', 'B2'], gates]) {
    const cleared = atCount(normal.length + 1)
    earlier.forEach(id => cleared.add(id))
    const saved = readProgress(JSON.stringify({ cleared: [...cleared], stars: Object.fromEntries(earlier.map(id => [id, 3])) }), rooms)
    const restored = new Set(saved.cleared)
    for (const id of gates) {
      assert.equal(locked(id, restored), true)
      assert.ok(lockReasons(room(id), rooms, restored).some(reason => reason.includes(id === 'KPAL-INDOOR' && !restored.has('B2') ? '学友会' : 'もりプロ')))
    }
    assert.equal(locked('A10', restored), false)
    restored.add('A10')
    assert.equal(locked('C4', restored), false)
    assert.equal(locked('B2', restored), !restored.has('C4'))
    assert.equal(locked('KPAL-INDOOR', restored), !restored.has('C4') || !restored.has('B2') || !restored.has('KPAL-INDOOR'))
    for (const id of earlier) assert.equal(saved.stars[id], 3, '旧セーブの獲得済みスタンプは維持')
  }
})

test('次のブースは最新の解放段階を優先し、同じ段階の未訪問へ順に進む', () => {
  const c = new Set(['A6', 'A2', 'A4'])
  assert.equal(nextDestination(rooms, c), 'A3')
  c.add('A3')
  assert.equal(nextDestination(rooms, c), 'A10', 'もりプロ解放を通常ブースより優先')
  c.add('A10')
  assert.equal(nextDestination(rooms, c), 'C2')
  c.add('C2')
  assert.equal(nextDestination(rooms, c), 'C3')
  c.add('C3')
  assert.equal(nextDestination(rooms, c), 'C4', 'もりプロ後の2ブースでKPALへ案内')
  c.add('C4')
  assert.equal(nextDestination(rooms, c), 'A8', 'KPALの次はお料理サークルへ案内')
  c.add('A8')
  assert.equal(locked('B2', c), true, 'KPAL後の1ブースでは鬼は未解放')
  assert.equal(nextDestination(rooms, c), 'A5')
  c.add('A5')
  assert.equal(nextDestination(rooms, c), 'B2', 'KPAL後の2ブースで学友会の鬼へ案内')
})

test('次へ進み続けると公開中の全ブースを一度ずつ巡り、全クリア時には行き先がなくなる', () => {
  const c = new Set()
  const stages = reachable
  while (c.size < stages.length) {
    const next = nextDestination(rooms, c)
    assert.ok(next && !c.has(next) && !locked(next, c))
    c.add(next)
  }
  assert.equal(nextDestination(rooms, c), undefined)
})


test('KPAL前に訪問したブースも終了後の再挑戦で1つ分だけ数え、ガチャ再訪でリセットしない', () => {
  let c = new Set([...developerProgress('KPAL-INDOOR').cleared, 'KPAL-INDOOR'])
  c = recordClear(rooms, c, 'CAT')
  c = recordClear(rooms, c, 'CAT')
  c = recordClear(rooms, c, 'KPAL-INDOOR')
  assert.equal(stampCounts(rooms, c).postKpalBattles, 1)
  assert.equal(locked('MAGIC', c), true)
  c = recordClear(rooms, c, 'CRAFT')
  assert.equal(locked('MAGIC', c), false)
  assert.equal(nextDestination(rooms, c), 'MAGIC')
})

test('室内KPALへのお誘いは読了を保存復元し、未読の旧セーブと不正値は未読のままにする', () => {
  const progress = developerProgress('KPAL-INDOOR')
  assert.equal(locked('KPAL-INDOOR', new Set(progress.cleared)), false)
  assert.equal(readProgress(JSON.stringify(progress), rooms).indoorKpalInvitationSeen, undefined)
  const seen = readProgress(JSON.stringify({ ...progress, indoorKpalInvitationSeen: true }), rooms)
  assert.equal(seen.indoorKpalInvitationSeen, true)
  assert.equal(readProgress(JSON.stringify(seen), rooms).indoorKpalInvitationSeen, true)
  for (const invalid of [false, 'true', 1, null]) {
    assert.equal(readProgress(JSON.stringify({ ...progress, indoorKpalInvitationSeen: invalid }), rooms).indoorKpalInvitationSeen, undefined)
  }
})
