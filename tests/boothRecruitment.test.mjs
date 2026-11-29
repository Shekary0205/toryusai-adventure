import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BOOTH_RECRUITMENT_CHANCE, NORMAL_COMPANION_IDS, boothCompanionId, readRecruited, rollBoothRecruitment } from '../src/boothRecruitmentRules.ts'
import { readProgress, storyRoster } from '../src/storyProgress.ts'
import { battleFormation, formationUnlocked, normalizeFormation } from '../src/partyRules.ts'
import { developerProgress } from '../src/developerProgress.ts'

const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const roomBlock = source.split('const ROOMS: Room[] = [')[1].split('\n]\n')[0]
const rooms = [...roomBlock.matchAll(/id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'([^']+)'/g)]
  .map(([, id, map, role]) => ({ id, map, role }))
const extras = source.split('const ADDITIONAL_EXHIBITIONS:')[1].split('\n]')[0]
for (const [, id] of extras.matchAll(/id: '([^']+)'/g)) rooms.push({ id, map: 'outdoor', role: 'stage', listOnly: true })
const fixed = ['A6', 'A10', 'C4', 'B2', 'KPAL-INDOOR', 'MAGIC', 'RYU-STORE']

test('主要ブースと主人公自身を除く全ブースに加入対象があり、施設は対象外', () => {
  for (const room of rooms) {
    assert.equal(!!boothCompanionId(room.id), room.role === 'stage' && !fixed.includes(room.id), room.id)
  }
  const expected = new Set(rooms.map(room => boothCompanionId(room.id)).filter(Boolean))
  assert.deepEqual(new Set(NORMAL_COMPANION_IDS), expected)
})

test('クリアごとに25%で抽選し、境界・敗北・主要戦闘・加入済みを正しく扱う', () => {
  assert.equal(BOOTH_RECRUITMENT_CHANCE, .25)
  for (const id of NORMAL_COMPANION_IDS) {
    assert.equal(rollBoothRecruitment(id, true, [], () => 0), id)
    assert.equal(rollBoothRecruitment(id, true, [], () => .249999), id)
    assert.equal(rollBoothRecruitment(id, true, [], () => .25), undefined)
    assert.equal(rollBoothRecruitment(id, true, [], () => .9999), undefined)
    const noRoll = () => assert.fail('対象外では乱数を消費しない')
    assert.equal(rollBoothRecruitment(id, false, [], noRoll), undefined)
    assert.equal(rollBoothRecruitment(id, true, [id], noRoll), undefined)
    assert.equal(rollBoothRecruitment(id, true, [], () => .1), id, '未加入なら再戦でも加入できる')
  }
  for (const id of [...fixed, 'PAST-ONI', 'PAST-DRAGON', 'PAST-EXTERNAL', 'UTSURO', 'D1', 'unknown']) {
    assert.equal(rollBoothRecruitment(id, true, [], () => assert.fail(id)), undefined)
  }
  assert.equal(Array.from({ length: 400 }, (_, i) => rollBoothRecruitment('A2', true, [], () => i / 400)).filter(Boolean).length, 100)
})

test('同じ教習所キャラの別会場で重複加入・自己対戦しない', () => {
  assert.equal(rollBoothRecruitment('YANASE-LOBBY', true, [], () => 0), 'DRIVING')
  assert.equal(rollBoothRecruitment('YANASE-LOBBY', true, ['DRIVING'], () => 0), undefined)
  assert.deepEqual(readRecruited(['DRIVING', 'YANASE-LOBBY', 'MAGIC', 'unknown', 1]), ['DRIVING'])
  assert.deepEqual(battleFormation(['ryu', 'A10', 'DRIVING', 'A2'], ['DRIVING', 'A2', 'ryu'], 'YANASE-LOBBY'), ['A2', 'ryu', 'A10'])
})

test('マップ加入会話の途中を保存し、読了後の4人目で編成を解放する', () => {
  const before = { cleared: ['A6', 'A2', 'A4', 'A7'], stars: {}, recruited: ['A2', 'A4'], pendingRecruitment: { boothId: 'A7', companionId: 'A7', nextId: 'A10' } }
  const pending = readProgress(JSON.stringify(before), rooms)
  assert.deepEqual(pending, before)
  assert.equal(formationUnlocked(storyRoster(pending)), false)
  const joined = { ...pending, pendingRecruitment: undefined, recruited: [...pending.recruited, 'A7'] }
  const roster = storyRoster(joined)
  assert.equal(formationUnlocked(roster), true)
  assert.deepEqual(roster, ['ryu', 'A2', 'A4', 'A7'])
  const saved = readProgress(JSON.stringify({ ...joined, formation: ['A7', 'A2', 'ryu'], formationTutorialSeen: true }), rooms)
  assert.equal(saved.pendingRecruitment, undefined)
  assert.equal(saved.formationTutorialSeen, true)
  assert.deepEqual(battleFormation(storyRoster(saved), saved.formation, 'A4'), ['A7', 'A2', 'ryu'])
  assert.equal(readProgress(JSON.stringify(saved), rooms).formationTutorialSeen, true)
})

test('加入済み・主要ブースの会話や不正な編成は保存から復活させない', () => {
  const base = { cleared: ['A6', 'A2'], stars: {}, recruited: ['A2', 'A2', 'A4', 'MAGIC', 'B2', 'unknown'], formation: ['unknown'], formationTutorialSeen: true }
  for (const boothId of ['A2', 'A4', 'A6', 'MAGIC', 'B2', 'unknown']) {
    const saved = readProgress(JSON.stringify({ ...base, pendingRecruitment: { boothId, companionId: 'A2' } }), rooms)
    assert.deepEqual(saved.recruited, ['A2'])
    assert.equal(saved.pendingRecruitment, undefined)
    assert.equal(saved.formation, undefined)
    assert.equal(saved.formationTutorialSeen, undefined)
  }
})

test('現代で編成した通常キャラとチュートリアル既読を過去編でも保持する', () => {
  const progress = { ...developerProgress('PAST-INTERNAL'), recruited: ['A2', 'A4'], formation: ['A4', 'A2', 'ryu'], formationTutorialSeen: true }
  const restored = readProgress(JSON.stringify(progress), rooms)
  const roster = storyRoster(restored)
  assert.ok(roster.includes('PAST-ONI'))
  assert.ok(roster.includes('A2'))
  assert.deepEqual(normalizeFormation(restored.formation, roster), ['A4', 'A2', 'ryu'])
  assert.equal(restored.formationTutorialSeen, true)
})
