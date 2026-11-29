import test from 'node:test'
import assert from 'node:assert/strict'
import { COMPANION_SPECIALS, resolveCompanionSpecial, specialSummary } from '../src/companionSpecials.ts'
import { PARTY_IDS } from '../src/partyRules.ts'
import { NORMAL_COMPANION_IDS } from '../src/boothRecruitmentRules.ts'
import { ELLIE_SPECIAL_DESCRIPTION } from '../src/ellieSpecialRules.ts'

const ally = (hp, maxHp = 50, extra = {}) => ({ hp, maxHp, ...extra })

test('全加入キャラに重複しない技名と専用説明があり、効果数値が有効', () => {
  const ids = [...PARTY_IDS, ...NORMAL_COMPANION_IDS]
  assert.deepEqual(Object.keys(COMPANION_SPECIALS).sort(), [...ids].sort())
  const specials = Object.values(COMPANION_SPECIALS)
  assert.equal(new Set(specials.map(s => s.name)).size, ids.length)
  assert.equal(new Set(specials.map(s => s.description)).size, ids.length)
  for (const special of specials) {
    assert.ok(special.description.length > 0)
    assert.ok(specialSummary(special).length > 0)
    if (special.kind !== 'random') assert.ok(special.power > 0 && Number.isInteger(special.power))
    assert.ok((special.gaugeGain ?? 0) >= 0 && (special.gaugeGain ?? 0) < 100, 'ゲージ補充だけで必殺技を連発できない')
  }
  assert.equal(COMPANION_SPECIALS.C4.kind, 'random')
  assert.equal(specialSummary(COMPANION_SPECIALS.C4), ELLIE_SPECIAL_DESCRIPTION)
})

test('攻撃と自己回復を同時に解決し、別の仲間や元のデータは変更しない', () => {
  const party = [ally(10), ally(15, 40, { shieldTurns: 2 }), ally(1)]
  const before = structuredClone(party)
  const result = resolveCompanionSpecial(party, 1, COMPANION_SPECIALS.A2)
  assert.equal(result.damage, 36)
  assert.deepEqual(result.restored, [0, 20, 0])
  assert.equal(result.party[1].hp, 35)
  assert.equal(result.party[1].shieldTurns, 2)
  assert.deepEqual(party, before)
})

test('集中回復はHPの絶対値ではなく割合で選び、同率なら出撃順を優先', () => {
  const result = resolveCompanionSpecial([ally(15, 30), ally(20, 50), ally(48)], 0, COMPANION_SPECIALS.D4)
  assert.deepEqual(result.restored, [0, 30, 0])
  const tied = resolveCompanionSpecial([ally(10, 20), ally(25, 50)], 1, COMPANION_SPECIALS.CRAFT)
  assert.deepEqual(tied.restored, [10, 0])
})

test('全体回復は最大HPまで、戦闘不能・離脱中の仲間は回復しない', () => {
  const result = resolveCompanionSpecial([ally(2), ally(49), ally(0), ally(1, 50, { abducted: true })], 0, COMPANION_SPECIALS.A10)
  assert.deepEqual(result.restored, [48, 1, 0, 0])
  assert.deepEqual(result.party.map(a => a.hp), [50, 50, 0, 1])
  const concentrated = resolveCompanionSpecial([ally(40), ally(0), ally(1, 50, { abducted: true })], 0, COMPANION_SPECIALS.D4)
  assert.deepEqual(concentrated.restored, [10, 0, 0])
})

test('攻撃と全体回復、集中回復をそれぞれ正しい対象に適用', () => {
  const party = [ally(30), ally(10), ally(48)]
  const group = resolveCompanionSpecial(party, 0, COMPANION_SPECIALS.A9)
  assert.equal(group.damage, 30)
  assert.deepEqual(group.restored, [12, 12, 2])
  const single = resolveCompanionSpecial(party, 0, COMPANION_SPECIALS.A4)
  assert.equal(single.damage, 32)
  assert.deepEqual(single.restored, [0, 24, 0])
})

test('ゲージ補充は攻撃・回復の両方と併用でき、HP満タンでも補充される', () => {
  const attack = resolveCompanionSpecial([ally(50)], 0, COMPANION_SPECIALS.INFO)
  assert.equal(attack.damage, 36)
  assert.equal(attack.gaugeGain, 25)
  const heal = resolveCompanionSpecial([ally(50)], 0, COMPANION_SPECIALS.SPONSOR)
  assert.equal(heal.damage, 0)
  assert.equal(heal.gaugeGain, 35)
  assert.deepEqual(heal.restored, [0])
})

test('戦闘不能・離脱中・存在しない発動者は効果を発生させない', () => {
  const party = [ally(0), ally(5, 50, { abducted: true }), ally(10)]
  for (const caster of [0, 1, -1, 3]) {
    const result = resolveCompanionSpecial(party, caster, COMPANION_SPECIALS.INFO)
    assert.equal(result.damage, 0)
    assert.equal(result.gaugeGain, 0)
    assert.deepEqual(result.party, party)
  }
})

test('全必殺技の回復量が実際のHP増分に一致し、仲間の状態を維持', () => {
  const party = [ally(7, 36, { attackMultiplier: 1.5 }), ally(0), ally(42), ally(1, 30, { abducted: true })]
  for (const special of Object.values(COMPANION_SPECIALS).filter(s => s.kind !== 'random')) {
    const result = resolveCompanionSpecial(party, 0, special)
    result.party.forEach((a, i) => {
      assert.equal(a.hp - party[i].hp, result.restored[i], special.name)
      assert.ok(a.hp >= 0 && a.hp <= a.maxHp, special.name)
      assert.equal(a.attackMultiplier, party[i].attackMultiplier)
      assert.equal(a.abducted, party[i].abducted)
    })
  }
})
