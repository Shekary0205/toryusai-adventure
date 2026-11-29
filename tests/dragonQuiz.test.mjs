import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PAST_BATTLES, createPastQuizDeck } from '../src/pastStoryContent.ts'

const data = JSON.parse(readFileSync(new URL('../src/boothQuizData.json', import.meta.url), 'utf8')).battles
const modern = Object.entries(data)
  .filter(([id]) => !id.startsWith('STORY-') && !id.startsWith('PAST-'))
  .flatMap(([, rows]) => rows.map(row => row[1]))
const expected = new Set([...modern, ...Object.values(PAST_BATTLES).flatMap(b => b.questions.map(q => q.text))])

test('ドラゴンは専用8問の後に現代・過去の全登録問題へ移り、一巡ごとにシャッフルする', () => {
  let seed = 42
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
  const deck = createPastQuizDeck('PAST-DRAGON', random)
  const first = Array.from({ length: 8 }, () => deck.next())
  assert.deepEqual(new Set(first.map(q => q.text)), new Set(PAST_BATTLES['PAST-DRAGON'].questions.map(q => q.text)))
  let last = first.at(-1).text
  let previousOrder
  for (let cycle = 0; cycle < 3; cycle++) {
    const round = []
    for (let i = 0; i < expected.size; i++) {
      const q = deck.next()
      assert.notEqual(q.text, last, '一巡の境界でも直前の問題を繰り返さない')
      assert.equal(q.choices.filter(c => c === q.answer).length, 1)
      assert.ok(q.note)
      assert.ok([4, 5].includes(q.choices.length))
      round.push(q.text)
      last = q.text
    }
    assert.deepEqual(new Set(round), expected)
    if (previousOrder) assert.notDeepEqual(round, previousOrder)
    previousOrder = round
  }
})

test('ドラゴン以外の過去戦は二巡目以降も各戦闘の専用問題を使う', () => {
  for (const [id, battle] of Object.entries(PAST_BATTLES)) {
    if (id === 'PAST-DRAGON') continue
    const deck = createPastQuizDeck(id, () => 0.42)
    for (let cycle = 0; cycle < 3; cycle++) {
      const round = Array.from({ length: battle.questions.length }, () => deck.next().text)
      assert.deepEqual(new Set(round), new Set(battle.questions.map(q => q.text)))
    }
  }
})
