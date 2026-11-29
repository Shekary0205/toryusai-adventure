import test from 'node:test'
import assert from 'node:assert/strict'
import { departmentFor, departmentPaintMode, INITIAL_DEPARTMENT_STATE, resolveDepartmentAnswer, paintPlacement, paintObscurationPlacement, PAINT_REFLECT_DAMAGE } from '../src/departmentCombatRules.ts'
import { dragonTimingWindows } from '../src/dragonBattleRules.ts'
import { battleTimingQuality } from '../src/battleTiming.ts'

test('特殊戦闘は三部門だけに適用される', () => {
  assert.equal(departmentFor('PAST-PUBLICITY'), 'publicity')
  assert.equal(departmentFor('PAST-INTERNAL'), 'internal')
  assert.equal(departmentFor('PAST-EXTERNAL'), 'external')
  for (const id of ['PAST-GATE', 'PAST-HQ', 'PAST-ONI', 'PAST-DRAGON', 'A10', 'B2']) assert.equal(departmentFor(id), null)
})

test('最初の攻撃は反転、2回目以降は視界妨害に切り替わる', () => {
  let state = INITIAL_DEPARTMENT_STATE
  const attacks = [], layers = [], modes = []
  for (let i = 0; i < 7; i++) {
    const result = resolveDepartmentAnswer(state, true, 'hit')
    attacks.push(result.attack)
    layers.push(result.state.obscured)
    modes.push(departmentPaintMode(result.state))
    state = result.state
  }
  assert.deepEqual(attacks, [true, false, false, true, false, false, true])
  assert.deepEqual(layers, [2, 1, 0, 2, 1, 0, 2])
  assert.deepEqual(modes, ['reflect', 'reflect', 'none', 'obscure', 'obscure', 'none', 'obscure'])
  assert.equal(state.pattern, 3)
  assert.deepEqual(INITIAL_DEPARTMENT_STATE, { answers: 0, obscured: 0, pattern: 0 })
})

test('初回ペンキはGOODだけが反転し、PERFECTは通常通り攻撃・汚れを落とせる', () => {
  const first = resolveDepartmentAnswer(INITIAL_DEPARTMENT_STATE, true, 'perfect')
  assert.equal(first.damage, 0)
  assert.equal(first.guarded, true)
  assert.equal(first.state.obscured, 2)
  const reflected = resolveDepartmentAnswer(first.state, true, 'good')
  assert.equal(reflected.reflected, true)
  assert.equal(reflected.reflectedDamage, PAINT_REFLECT_DAMAGE)
  assert.equal(reflected.state.obscured, 2)
  assert.equal(reflected.guarded, false)
  const perfect = resolveDepartmentAnswer(first.state, true, 'perfect')
  assert.equal(perfect.reflected, false)
  assert.equal(perfect.reflectedDamage, 0)
  assert.equal(perfect.state.obscured, 1)
  assert.equal(resolveDepartmentAnswer(perfect.state, true, 'hit').state.obscured, 0)
})

test('反転は正誤を問わず1回12ダメージ、通常反撃や塗り直しが重ならない', () => {
  let state = { answers: 3, obscured: 2, pattern: 1 }
  for (let i = 0; i < 12; i++) {
    const result = resolveDepartmentAnswer(state, i % 2 === 0, 'good')
    assert.equal(result.reflected, true)
    assert.equal(result.reflectedDamage, 12)
    assert.equal(result.damage, 0)
    assert.equal(result.attack, false)
    assert.equal(result.state.obscured, 2)
    assert.equal(result.state.pattern, 1)
    assert.equal(result.state.answers, state.answers + 1)
    state = result.state
  }
})

test('不正解によるペンキ攻撃も回数に数え、2回目なら視界妨害になる', () => {
  const first = resolveDepartmentAnswer(INITIAL_DEPARTMENT_STATE, true, 'hit')
  const second = resolveDepartmentAnswer(first.state, false, 'hit')
  assert.equal(second.attack, true)
  assert.equal(second.damage, 10)
  assert.equal(second.state.pattern, 2)
  assert.equal(departmentPaintMode(second.state), 'obscure')
  const good = resolveDepartmentAnswer(second.state, true, 'good')
  assert.equal(good.reflected, false)
  assert.equal(good.reflectedDamage, 0)
  assert.equal(good.state.obscured, 1)
})

test('視界妨害では反転せず、不正解への反撃も一撃だけ', () => {
  let state = { answers: 4, obscured: 2, pattern: 2 }
  for (let i = 0; i < 12; i++) {
    const result = resolveDepartmentAnswer(state, false, 'good')
    assert.equal(result.damage, 10)
    assert.equal(result.attack, true)
    assert.equal(result.reflected, false)
    assert.equal(result.reflectedDamage, 0)
    assert.equal(result.state.obscured, 2)
    state = result.state
  }
})

test('反転する表示範囲は両側のGOODに一致し、中央や境界のPERFECTを含まない', () => {
  assert.deepEqual(paintPlacement(), [{ left: 22, width: 13 }, { left: 65, width: 13 }])
  for (const layers of [1, 2]) {
    for (const position of [0, 21.999, 22, 28, 34.999, 35, 50, 65, 65.001, 72, 78, 78.001, 100]) {
      const painted = position >= 22 && position < 35 || position > 65 && position <= 78
      const quality = battleTimingQuality(position, dragonTimingWindows(false)).quality
      const result = resolveDepartmentAnswer({ answers: 1, obscured: layers, pattern: 1 }, true, quality)
      assert.equal(result.reflected, painted, `layers=${layers}, position=${position}`)
      assert.equal(result.reflectedDamage, painted ? 12 : 0)
    }
  }
})

test('2回目以降の視界妨害は部分的にバーを隠し、攻撃ごとに場所が変わる', () => {
  assert.equal(new Set([2, 3, 4].map(pattern => paintObscurationPlacement(pattern).left)).size, 3)
  for (let i = 2; i < 12; i++) {
    const mask = paintObscurationPlacement(i)
    assert.ok(mask.left >= 0 && mask.left + mask.width <= 100)
    assert.ok(mask.width >= 45 && mask.width <= 60)
  }
})
