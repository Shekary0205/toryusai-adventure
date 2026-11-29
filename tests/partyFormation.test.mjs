import test from 'node:test'
import assert from 'node:assert/strict'
import { PARTY_IDS, battleFormation, formationUnlocked, normalizeFormation, swapPartyMember } from '../src/partyRules.ts'
import { clearPastStop, completeOniRecruitment, pastRoster, readPastProgress, savePastFormation } from '../src/pastStoryProgress.ts'

const before = { cleared: ['PAST-GATE', 'PAST-HQ', 'PAST-ENTRANCE'], activeMap: 'indoor', entranceSeen: true }
const won = () => clearPastStop(before, 'PAST-ONI')
const joined = () => completeOniRecruitment(won())

test('鬼の初勝利はマップ会話を保存し、読了後にはじめて4人と編成が解放される', () => {
  assert.equal(formationUnlocked(pastRoster(before)), false)
  const pending = won()
  assert.equal(pending.oniRecruitment, 'conversation')
  assert.deepEqual(readPastProgress(pending), pending)
  assert.deepEqual(pastRoster(pending), ['ryu', 'A10', 'C4'])
  assert.equal(formationUnlocked(pastRoster(pending)), false)
  assert.strictEqual(savePastFormation(pending, PARTY_IDS), pending)
  const completed = completeOniRecruitment(pending)
  assert.equal(completed.oniRecruitment, 'joined')
  assert.equal(formationUnlocked(pastRoster(completed)), true)
  assert.equal(completed.formationTutorialSeen, undefined)
  assert.deepEqual(readPastProgress(completed), completed)
  assert.strictEqual(clearPastStop(completed, 'PAST-ONI'), completed, '再戦で会話や加入を繰り返さない')
  assert.strictEqual(completeOniRecruitment(completed), completed, '連打で重複加入しない')
})

test('4人の全編成・全順序を保存復元し、実際の出撃順に反映する', () => {
  for (const a of PARTY_IDS) for (const b of PARTY_IDS) for (const c of PARTY_IDS) {
    if (new Set([a, b, c]).size !== 3) continue
    const order = [a, b, c]
    const saved = savePastFormation(joined(), order)
    assert.equal(saved.formationTutorialSeen, true)
    assert.deepEqual(readPastProgress(JSON.parse(JSON.stringify(saved))).formation, order)
    assert.deepEqual(battleFormation(PARTY_IDS, saved.formation, 'PAST-PUBLICITY'), order)
    assert.strictEqual(clearPastStop(saved, 'PAST-ONI'), saved)
  }
})

test('未知ID・未加入・重複・空配列は安全に補完し、常に最大3人', () => {
  for (const bad of [null, {}, false, ['unknown'], ['PAST-ONI', 'PAST-ONI', 'ryu', 'A10', 'C4'], []]) {
    const result = normalizeFormation(bad, PARTY_IDS)
    assert.equal(result.length, 3)
    assert.equal(new Set(result).size, 3)
    assert.ok(result.every(id => PARTY_IDS.includes(id)))
  }
  assert.deepEqual(normalizeFormation(['PAST-ONI', 'C4', 'ryu'], ['ryu', 'A10']), ['ryu', 'A10'])
  assert.equal(formationUnlocked(['ryu', 'A10', 'C4', 'C4']), false)
  assert.deepEqual(battleFormation(['ryu'], undefined, 'A6'), ['ryu'])
})

test('控えとの交代・出撃順の交換は元の編成を変更しない', () => {
  const original = ['ryu', 'A10', 'C4']
  assert.deepEqual(swapPartyMember(original, 'PAST-ONI', 2, PARTY_IDS), ['ryu', 'A10', 'PAST-ONI'])
  assert.deepEqual(swapPartyMember(original, 'C4', 0, PARTY_IDS), ['C4', 'A10', 'ryu'])
  assert.deepEqual(original, ['ryu', 'A10', 'C4'])
  for (const slot of [-1, 3, 1.5, NaN]) assert.deepEqual(swapPartyMember(original, 'PAST-ONI', slot, PARTY_IDS), original)
  assert.deepEqual(swapPartyMember(original, 'unknown', 0, PARTY_IDS), original)
})

test('鬼との再戦では本人を外し、控えで3人を補完するが保存編成は保持する', () => {
  const formation = ['PAST-ONI', 'C4', 'A10']
  assert.deepEqual(battleFormation(PARTY_IDS, formation, 'PAST-ONI'), ['C4', 'A10', 'ryu'])
  assert.deepEqual(formation, ['PAST-ONI', 'C4', 'A10'])
  assert.deepEqual(battleFormation(['ryu', 'A10', 'C4'], undefined, 'C4'), ['ryu', 'A10'])
  assert.deepEqual(battleFormation(['ryu', 'A10', 'C4'], undefined, 'KPAL-INDOOR'), ['ryu', 'A10'])
})

test('旧セーブの鬼は加入済みとして移行し、新しいチュートリアルだけを一度案内する', () => {
  const legacy = readPastProgress({ ...before, cleared: [...before.cleared, 'PAST-ONI'] })
  assert.equal(pastRoster(legacy).length, 4)
  assert.equal(legacy.oniRecruitment, undefined)
  assert.equal(legacy.formationTutorialSeen, undefined)
  const saved = savePastFormation(legacy, ['ryu', 'PAST-ONI', 'A10'])
  assert.equal(readPastProgress(saved).formationTutorialSeen, true)
  const premature = readPastProgress({ ...before, formation: PARTY_IDS, oniRecruitment: 'joined', formationTutorialSeen: true })
  assert.deepEqual(premature, before)
})


test('ストア戦だけりゅうりゅうくんを外し、終了後の通常編成に復帰する', () => {
  const roster = ['ryu', 'A10', 'C4']
  const selected = ['C4', 'ryu', 'A10']
  assert.deepEqual(battleFormation(roster, selected, 'RYU-STORE'), ['C4', 'A10'])
  assert.deepEqual(battleFormation(roster, selected, 'MAGIC'), selected)
  assert.deepEqual(roster, ['ryu', 'A10', 'C4'])
  assert.deepEqual(selected, ['C4', 'ryu', 'A10'])
  assert.deepEqual(battleFormation(roster, undefined, 'RYU-STORE'), ['A10', 'C4'])
  assert.deepEqual(battleFormation(roster), roster)
})
