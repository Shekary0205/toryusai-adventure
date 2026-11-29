import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CAFETERIA_BOOTHS, isMapUnlocked, lockReasons, nextDestination, readProgress, recordClear } from '../src/storyProgress.ts'
import { developerProgress } from '../src/developerProgress.ts'
import { createRecoveryCode, parseRecoveryCode } from '../src/recoveryCode.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const block = app.split('const ROOMS: Room[] = [')[1].split('\n]\n')[0]
const rooms = [...block.matchAll(/id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'([^']+)'/g)]
  .map(([, id, map, role]) => ({ id, map, role }))
const booths = rooms.filter(room => room.role === 'stage' && room.map === 'cafeteria')

test('2号館2階はスタンプ数や過去の先行クリアでは開かず、エンディング完了で開く', () => {
  assert.deepEqual(booths.map(room => room.id), [...CAFETERIA_BOOTHS])
  for (const ids of [[], ['A6', 'B2'], developerProgress('PAST-DRAGON').cleared, rooms.map(room => room.id)]) {
    const cleared = new Set(ids)
    assert.equal(isMapUnlocked('cafeteria', cleared), false)
    for (const booth of booths) assert.match(lockReasons(booth, rooms, cleared).join(''), /ウツロ.*ストーリー.*クリア/)
    assert.ok(!CAFETERIA_BOOTHS.includes(nextDestination(rooms, cleared)))
  }
  const cleared = new Set(['A6', 'B2', 'MAGIC'])
  assert.equal(isMapUnlocked('cafeteria', cleared, true), true)
  for (const booth of booths) assert.deepEqual(lockReasons(booth, rooms, cleared, true), [])
  for (const map of ['indoor', 'building8', 'building10', 'unknown']) assert.equal(isMapUnlocked(map, cleared, true), false)
})

test('クリア後は追加スタンプ不要で3戦を案内し、保存復元後も再戦できる', () => {
  let cleared = new Set(['A6', 'B2', 'MAGIC'])
  for (const id of CAFETERIA_BOOTHS) {
    assert.equal(nextDestination(rooms, cleared, true), id)
    cleared = recordClear(rooms, cleared, id)
  }
  assert.ok(!CAFETERIA_BOOTHS.includes(nextDestination(rooms, cleared, true)))
  const progress = readProgress(JSON.stringify({ cleared: [...cleared], stars: { ATARIBA: 3, VSC: 2, 'CONCEPT-CAFE': 1 }, endingSeen: true, activeMap: 'cafeteria' }), rooms)
  assert.equal(progress.activeMap, 'cafeteria')
  assert.equal(progress.pastEntry, undefined)
  for (const booth of booths) assert.deepEqual(lockReasons(booth, rooms, new Set(progress.cleared), progress.endingSeen), [])
  assert.deepEqual(parseRecoveryCode(createRecoveryCode(progress), rooms), progress)
})

test('既存のクリア済みセーブも開放し、未クリアセーブの食堂への復帰は拒否する', () => {
  const save = { ...developerProgress('PAST-DRAGON'), activeMap: 'cafeteria', pastEntry: 'map' }
  for (const endingSeen of [undefined, false, 'true', true]) {
    const restored = readProgress(JSON.stringify({ ...save, endingSeen }), rooms)
    assert.equal(restored.activeMap, endingSeen === true ? 'cafeteria' : undefined)
    assert.equal(isMapUnlocked('cafeteria', new Set(restored.cleared), restored.endingSeen), endingSeen === true)
  }
  const invalid = readProgress(JSON.stringify({ cleared: ['A6'], stars: {}, endingSeen: true, activeMap: 'cafeteria' }), rooms)
  assert.equal(invalid.endingSeen, undefined)
  assert.equal(invalid.activeMap, undefined)
})
