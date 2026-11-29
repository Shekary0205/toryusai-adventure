import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const four = ['出展', '4択の問題', '正解', '誤答1', '誤答2', '誤答3', '4択の解説']
const five = ['出展', '5択の問題', '監督', '学友会長', '書記', '会計監査', '会計', '5択の解説']
const source = readFileSync(new URL('../src/boothQuiz.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText

function quizzes(battles = { MIXED: [four, five] }) {
  const context = {
    exports: {},
    require(name) {
      assert.equal(name, './boothQuizData.json')
      return { default: { battles } }
    },
  }
  runInNewContext(code, context)
  return context.exports
}

test('4択と5択の問題を読み込み、末尾の解説を選択肢に混ぜない', () => {
  const questions = quizzes().getBoothQuizzes('MIXED')
  assert.deepEqual([...questions[0].choices], ['正解', '誤答1', '誤答2', '誤答3'])
  assert.deepEqual([...questions[1].choices], ['監督', '学友会長', '書記', '会計監査', '会計'])
  assert.equal(questions[0].note, '4択の解説')
  assert.equal(questions[1].note, '5択の解説')
  assert.equal(questions[1].answer, '監督')
})

test('山札を繰り返しても、5つの選択肢・正解・解説を保持する', () => {
  const deck = quizzes().createQuizDeck('MIXED', () => 0.37)
  let previous
  for (let cycle = 0; cycle < 3; cycle++) {
    const seen = new Set()
    for (let index = 0; index < 2; index++) {
      const question = deck.next()
      assert.notEqual(question.text, previous)
      previous = question.text
      seen.add(question.text)
      const expected = question.text === '5択の問題' ? five : four
      assert.equal(question.answer, expected[2])
      assert.equal(question.note, expected.at(-1))
      assert.deepEqual([...question.choices].sort(), expected.slice(2, -1).sort())
      assert.equal(new Set(question.choices).size, question.choices.length)
    }
    assert.equal(seen.size, 2)
  }
})

test('未設定のブースでは共通問題に切り替えられる', () => {
  const { getBoothQuizzes, createQuizDeck } = quizzes()
  assert.equal(getBoothQuizzes('UNKNOWN').length, 0)
  assert.equal(createQuizDeck('UNKNOWN'), null)
})

test('医療情報学科の10問だけで山札を繰り返し、正解と解説を保持する', () => {
  const { battles } = JSON.parse(readFileSync(new URL('../src/boothQuizData.json', import.meta.url), 'utf8'))
  const deck = quizzes(battles).createQuizDeck('INFO', () => .37)
  assert.ok(deck)
  let previous
  for (let cycle = 0; cycle < 3; cycle++) {
    const seen = new Set()
    for (let i = 0; i < 10; i++) {
      const question = deck.next()
      const row = battles.INFO.find(row => row[1] === question.text)
      assert.ok(row)
      assert.notEqual(question.text, previous)
      assert.equal(question.answer, row[2])
      assert.equal(question.note, row.at(-1))
      assert.deepEqual([...question.choices].sort(), row.slice(2, -1).sort())
      assert.equal(question.kind, '出展')
      previous = question.text
      seen.add(question.text)
    }
    assert.equal(seen.size, 10)
  }
})
