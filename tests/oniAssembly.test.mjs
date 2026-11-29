import test from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY_ONI_EFFECTS, ONI_MOTIONS, createOniAssemblySchedule, nextOniAssembly, oniMotionEffect, passOniMotion, resolveOniAnswer } from '../src/oniAssemblyRules.ts'

test('200・100以下で順に一度ずつ総会を開き、撃破時には開かない', () => {
  assert.equal(nextOniAssembly(201, 0), null)
  assert.equal(nextOniAssembly(200, 0), 1)
  assert.equal(nextOniAssembly(199, 1), null)
  assert.equal(nextOniAssembly(101, 1), null)
  assert.equal(nextOniAssembly(100, 1), 2)
  assert.equal(nextOniAssembly(1, 2), null)
  assert.equal(nextOniAssembly(0, 0), null)
  assert.equal(nextOniAssembly(0, 1), null)
  assert.equal(nextOniAssembly(90, 0), 1)
  assert.equal(nextOniAssembly(90, 1), 2)
})

test('議題と問題は総会ごとに固定し、各4議案と回答の並びを抽選する', () => {
  const topics = new Set(), questions = new Set(), orders = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    let state = Math.imul(seed, 0x9e3779b9) >>> 0
    const sessions = createOniAssemblySchedule(() => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 2 ** 32
    })
    assert.equal(sessions.length, 2)
    assert.equal(sessions[0].agenda.title, '誰もが参加しやすい会場づくり')
    assert.equal(sessions[1].agenda.title, '室内の出展へ、気持ちよく出発')
    assert.deepEqual([...sessions[0].motions].sort(), ['ventilation', 'cheer', 'rest', 'committee'].sort())
    assert.deepEqual([...sessions[1].motions].sort(), ['signage', 'exhibition', 'departure', 'indoorCommittee'].sort())
    assert.notEqual(sessions[0].agenda.title, sessions[1].agenda.title)
    assert.match(sessions[0].quiz.text, /出席者は12名/ )
    assert.equal(sessions[0].quiz.answer, '可決')
    assert.equal(sessions[1].quiz.text, '本学の建学の精神を答えよ。')
    assert.equal(sessions[1].quiz.answer, '自利利他')
    for (const session of sessions) {
      assert.deepEqual([...session.motions].sort(), Object.keys(session.agenda.motions).sort())
      assert.equal(new Set(session.quiz.choices).size, 4)
      assert.equal(session.quiz.choices.filter(c => c === session.quiz.answer).length, 1)
      session.motions.forEach(id => assert.ok(session.agenda.motions[id]))
      topics.add(session.agenda.title); questions.add(session.quiz.text); orders.add(session.motions.join(','))
    }
  }
  assert.equal(topics.size, 2)
  assert.equal(questions.size, 2)
  assert.ok(orders.size > 4)
})

test('換気は3問、応援は2問で終了。誤答でも問数を消費し、効果は共存する', () => {
  let effects = passOniMotion(EMPTY_ONI_EFFECTS, [], 'ventilation').effects
  effects = passOniMotion(effects, [], 'cheer').effects
  let answer = resolveOniAnswer(effects, true)
  assert.equal(answer.multiplier, 1.5)
  assert.deepEqual(answer.effects, { ventilation: 2, cheer: 1, committees: 0 })
  answer = resolveOniAnswer(answer.effects, false)
  assert.equal(answer.multiplier, 1)
  assert.deepEqual(answer.effects, { ventilation: 1, cheer: 0, committees: 0 })
  answer = resolveOniAnswer(answer.effects, true)
  assert.equal(answer.multiplier, 1)
  assert.deepEqual(answer.effects, EMPTY_ONI_EFFECTS)
  assert.deepEqual(resolveOniAnswer(answer.effects, true).effects, EMPTY_ONI_EFFECTS)
})

test('休憩は生存者だけ10回復し、最大HPを超えず、元のパーティを変更しない', () => {
  const party = [{ name: '龍', hp: 24, maxHp: 40 }, { name: '猫', hp: 33, maxHp: 36 }, { name: 'エリー', hp: 0, maxHp: 32 }]
  const result = passOniMotion(EMPTY_ONI_EFFECTS, party, 'rest')
  assert.deepEqual(result.allies.map(a => a.hp), [34, 36, 0])
  assert.equal(result.healed, 13)
  assert.deepEqual(party.map(a => a.hp), [24, 33, 0])
})

test('委員会は毎回答3ダメージ、2つで6。正誤に関係なく持続し、設立時には発動しない', () => {
  let effects = passOniMotion(EMPTY_ONI_EFFECTS, [], 'committee').effects
  for (const correct of [true, false, true, false]) {
    const result = resolveOniAnswer(effects, correct)
    assert.equal(result.committeeDamage, 3)
    assert.equal(result.effects.committees, 1)
  }
  effects = passOniMotion(effects, [], 'committee').effects
  assert.equal(resolveOniAnswer(effects, true).committeeDamage, 6)
  assert.equal(passOniMotion(effects, [], 'committee').effects.committees, 2)
  assert.ok(oniMotionEffect('committee', { ...effects, committees: 1 }).includes('6ダメージ'))
  assert.deepEqual(EMPTY_ONI_EFFECTS, { ventilation: 0, cheer: 0, committees: 0 })
})

test('換気・応援の再可決は残り問数を更新し、委員会を取り消さない', () => {
  const current = { ventilation: 1, cheer: 1, committees: 1 }
  assert.deepEqual(passOniMotion(current, [], 'ventilation').effects, { ...current, ventilation: 3 })
  assert.deepEqual(passOniMotion(current, [], 'cheer').effects, { ...current, cheer: 2 })
  assert.deepEqual(current, { ventilation: 1, cheer: 1, committees: 1 })
})


test('室内の議案は専用の効果を適用し、既存の効果と共存する', () => {
  const signage = passOniMotion(EMPTY_ONI_EFFECTS, [], 'signage').effects
  assert.deepEqual(signage, { ventilation: 2, cheer: 1, committees: 0 })
  assert.equal(resolveOniAnswer(signage, true).multiplier, 1.5)
  assert.deepEqual(resolveOniAnswer(signage, true).effects, { ventilation: 1, cheer: 0, committees: 0 })
  const exhibition = passOniMotion(signage, [], 'exhibition').effects
  assert.equal(exhibition.cheer, 3)
  const committee = passOniMotion({ ...exhibition, committees: 1 }, [], 'indoorCommittee').effects
  assert.deepEqual(committee, { ventilation: 2, cheer: 3, committees: 2 })
  assert.equal(resolveOniAnswer(committee, false).committeeDamage, 6)
  assert.ok(oniMotionEffect('indoorCommittee', { ...EMPTY_ONI_EFFECTS, committees: 1 }).includes('6ダメージ'))
  const party = [{ hp: 10, maxHp: 40 }, { hp: 30, maxHp: 40 }, { hp: 0, maxHp: 40 }]
  const recovery = passOniMotion(committee, party, 'departure')
  assert.deepEqual(recovery.allies.map(a => a.hp), [25, 40, 0])
  assert.deepEqual(recovery.effects, committee)
  assert.deepEqual(party.map(a => a.hp), [10, 30, 0])
})
