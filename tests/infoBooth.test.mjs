import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { BOOTH_CHARACTERS } from '../src/boothCharacters.ts'
import { boothDialogueFor, boothRecruitmentLines, withEllieDialogue } from '../src/boothCharacterLines.ts'
import { lockReasons, readProgress, recordClear, stampCounts, storyRoster } from '../src/storyProgress.ts'
import { battleFormation } from '../src/partyRules.ts'
import { rollBoothRecruitment } from '../src/boothRecruitmentRules.ts'
import { COMPANION_SPECIALS } from '../src/companionSpecials.ts'

const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const ast = ts.createSourceFile('App.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const initializers = new Map()
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.initializer) initializers.set(node.name.getText(ast), node.initializer.getText(ast))
  ts.forEachChild(node, visit)
}
visit(ast)
const context = {}
for (const key of ['ROOMS', 'MAPS', 'ADDITIONAL_EXHIBITIONS', 'ADDITIONAL_STAGES', 'ALL_ROOMS', 'allStages', 'stampMaps', 'stampStages']) {
  context[key] = runInNewContext(initializers.get(key), context)
}
const rooms = context.ALL_ROOMS
const info = rooms.find(r => r.id === 'INFO')
const smash = rooms.find(r => r.id === 'SMASH')
const prior = ['A6', 'A10', 'C4', 'B2', 'CAT', 'CRAFT', 'LOCOMO', 'MENARD', 'CHILDCARE']

test('211教室の2ブースを個別に選べて、情報サークルは一覧に重複しない', () => {
  assert.equal(rooms.filter(r => r.id === 'INFO').length, 1)
  assert.equal(info.map, 'indoor2')
  assert.equal(info.code, '211')
  assert.equal(info.listOnly, undefined)
  assert.equal(info.map, smash.map)
  assert.equal(info.code, smash.code)
  assert.ok(smash.y + smash.h <= info.y)
  assert.equal(info.x, smash.x)
  assert.equal(info.w, smash.w)
  assert.equal(info.notice, undefined)
  assert.equal(smash.notice, undefined)
  assert.equal(context.ADDITIONAL_EXHIBITIONS.some(r => r.id === 'INFO'), false)
})

test('室内6スタンプでスマブラと一緒に解放し、勝利は室内の進行に数える', () => {
  assert.ok(lockReasons(info, rooms, new Set(['A6'])).length)
  assert.ok(lockReasons(info, rooms, new Set(prior)).length)
  const ready = new Set([...prior, 'AROMA'])
  assert.equal(lockReasons(info, rooms, ready).length, 0)
  assert.equal(lockReasons(smash, rooms, ready).length, 0)
  const before = stampCounts(rooms, ready)
  const after = stampCounts(rooms, recordClear(rooms, ready, 'INFO'))
  assert.equal(after.indoorBattles, before.indoorBattles + 1)
  assert.equal(after.normal, before.normal)
  const afterGacha = recordClear(rooms, new Set([...ready, 'KPAL-INDOOR']), 'INFO')
  assert.equal(stampCounts(rooms, afterGacha).postKpalBattles, 1)
})

test('移動した情報サークルはスタンプ帳に含め、削除済みの会場と一覧企画は戻さない', () => {
  assert.equal(context.stampStages.filter(r => r.id === 'INFO').length, 1)
  assert.ok(context.stampStages.every(r => !r.listOnly && !['indoor', 'building8', 'building10'].includes(r.map)))
  assert.ok(context.stampMaps.every(m => !['indoor', 'building8', 'building10', 'additional'].includes(m.id)))
})

test('旧INFOのスタンプ・加入・編成を維持し、再戦では本人を出撃させない', () => {
  const restored = readProgress(JSON.stringify({
    cleared: ['A6', 'A10', 'C4', 'B2', 'INFO'], stars: { INFO: 3 },
    recruited: ['INFO'], formation: ['INFO', 'ryu', 'A10'], formationTutorialSeen: true,
  }), rooms)
  assert.ok(restored.cleared.includes('INFO'))
  assert.equal(restored.stars.INFO, 3)
  assert.deepEqual(restored.recruited, ['INFO'])
  assert.deepEqual(restored.formation, ['INFO', 'ryu', 'A10'])
  assert.equal(lockReasons(info, rooms, new Set(restored.cleared)).length, 0)
  assert.deepEqual(battleFormation(storyRoster(restored), restored.formation, 'INFO'), ['ryu', 'A10', 'C4'])
  assert.equal(rollBoothRecruitment('INFO', true, [], () => .1), 'INFO')
  assert.equal(rollBoothRecruitment('INFO', true, ['INFO'], () => .1), undefined)
})

test('ラズパイドラゴンの立ち絵と専用会話・加入時の技説明がつながる', () => {
  const character = BOOTH_CHARACTERS.INFO
  assert.equal(character.name, 'ラズパイドラゴン')
  const png = readFileSync(new URL(`../src/assets/enemies/${character.imageFile}`, import.meta.url))
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  const dialogue = withEllieDialogue('INFO', boothDialogueFor('INFO', true), true)
  assert.ok(dialogue.intro.some(line => line.text.includes('211教室')))
  assert.ok(dialogue.intro.some(line => line.speaker === 'suketto'))
  assert.ok(dialogue.intro.some(line => line.speaker === 'ellie'))
  const joined = boothRecruitmentLines('INFO', character.name)
  assert.ok(joined.some(line => line.text.includes(COMPANION_SPECIALS.INFO.name)))
  assert.equal(joined.at(-1).text, 'ラズパイドラゴンが仲間になった！')
  for (const line of [...dialogue.intro, ...dialogue.victory, ...joined]) {
    assert.ok(line.text.length <= 120)
    assert.ok(!line.text.includes('びっと端末'))
  }
})

test('情報サークルは医療情報学科についての4択10問を出題する', () => {
  const data = JSON.parse(readFileSync(new URL('../src/boothQuizData.json', import.meta.url), 'utf8'))
  const questions = data.battles.INFO
  assert.equal(questions.length, 10)
  assert.equal(new Set(questions.map(q => q[1])).size, 10)
  for (const row of questions) {
    assert.equal(row[0], '出展')
    assert.ok(row[1].includes('医療情報学科'))
    assert.ok(row[1].length <= 48)
    assert.equal(row.length, 7)
    assert.equal(new Set(row.slice(2, -1)).size, 4)
    assert.ok(row.slice(2, -1).every(choice => choice.length <= 18))
    assert.ok(row.at(-1).length)
  }
})
