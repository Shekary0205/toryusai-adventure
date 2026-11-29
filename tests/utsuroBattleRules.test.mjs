import test from 'node:test'
import assert from 'node:assert/strict'
import { createUtsuroQuizDeck, UTSURO_QUESTIONS, utsuroPressure, utsuroResult } from '../src/utsuroBattleRules.ts'

test('決戦の問題は一巡するまで重複せず、答えは四択の中に一つだけある', () => {
  const deck = createUtsuroQuizDeck(() => .25)
  const round = UTSURO_QUESTIONS.map(() => deck.next())
  assert.equal(new Set(round.map(q => q.text)).size, UTSURO_QUESTIONS.length)
  for (const q of round) {
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.equal(q.choices.filter(c => c === q.answer).length, 1)
    assert.ok(q.note)
  }
  assert.equal(deck.next().text, round[0].text)
})

test('残りHPで舞台を変化させ、勝利した場合だけ封印と帰還のエンディングへ進む', () => {
  assert.equal(utsuroPressure(480), 'calm')
  assert.equal(utsuroPressure(240), 'rising')
  assert.equal(utsuroPressure(120), 'critical')
  assert.equal(utsuroPressure(0), 'broken')
  assert.equal(utsuroResult(false), 'retry')
  assert.equal(utsuroResult(true), 'ending')
})

