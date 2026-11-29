import test from 'node:test'
import assert from 'node:assert/strict'
import { retryPastTakoEncounter, createPastTakoEncounter, hitPastTakoEncounter, continuePastTakoEncounter, pastTakoAttack, TAKO_MAX_HP, TAKO_SUMMON_HP, TAKO_BIND_HP, SUMMON_MAX_HP, SUMMON_HIT_DAMAGE } from '../src/pastTakoRules.ts'
import { takoBeatPose, TAKO_ACTION_MS } from '../src/takoMotion.ts'
import { takoDefeatPose, TAKO_DEFEAT_MS } from '../src/takoDefeatMotion.ts'
import { takoArmGeometry } from '../src/takoArmGeometry.ts'

test('HP200に達すると一度召喚し、大ダメージでも過去編の演出を飛ばさない', () => {
  const start = createPastTakoEncounter()
  const before = hitPastTakoEncounter(start, 99)
  assert.equal(before.hp, 201)
  assert.equal(before.state.phase, 'oni')
  const summon = hitPastTakoEncounter(before.state, 1)
  assert.equal(summon.state.phase, 'summon')
  assert.equal(summon.hp, TAKO_SUMMON_HP)
  assert.equal(summon.victory, false)
  const powerful = hitPastTakoEncounter(start, 9999)
  assert.equal(powerful.state.phase, summon.state.phase)
  assert.equal(powerful.state.oniHp, summon.state.oniHp)
  assert.equal(powerful.applied, 100)
  assert.equal(start.oniHp, 300, '入力状態を変更しない')
})

test('召喚中は攻撃を受け付けず、継続を二重に呼んでも犬から鳥へ飛ばない', () => {
  const summon = hitPastTakoEncounter(createPastTakoEncounter(), 100).state
  assert.equal(hitPastTakoEncounter(summon, 90).applied, 0)
  const dog = continuePastTakoEncounter(summon)
  assert.equal(dog.phase, 'dog')
  assert.equal(dog.round, 1)
  assert.strictEqual(continuePastTakoEncounter(dog), dog)
})

test('開発者のタコ登場直前は鬼への次の一撃でタコを召喚する', () => {
  const before = createPastTakoEncounter(300, 'before-tako')
  assert.equal(before.phase, 'oni')
  assert.equal(before.oniHp, 50)
  assert.equal(before.round, 2)
  assert.equal(before.dogHits, 3)
  assert.equal(before.birdHits, 3)
  assert.equal(hitPastTakoEncounter(before, 0).state.phase, 'oni')
  const summon = hitPastTakoEncounter(before, 1).state
  assert.equal(summon.phase, 'summon')
  assert.equal(summon.round, 3)
  const tako = continuePastTakoEncounter(summon)
  assert.equal(tako.phase, 'tako')
  assert.equal(tako.takoHp, TAKO_MAX_HP)
  assert.equal(tako.bindUsed, false)
})

test('犬と鳥はHP90を30ずつ減らして3回で倒れ、鬼との2回の攻撃を挟んで次を召喚する', () => {
  let state = continuePastTakoEncounter(hitPastTakoEncounter(createPastTakoEncounter(), 100).state)
  for (const [index, kind] of ['dog', 'bird'].entries()) {
    assert.equal(state.phase, kind)
    for (const miss of [0, -10, NaN, Infinity]) assert.equal(hitPastTakoEncounter(state, miss).applied, 0)
    for (let hit = 1; hit <= 3; hit++) {
      const result = hitPastTakoEncounter(state, hit === 1 ? 9999 : 1)
      assert.equal(result.hp, SUMMON_MAX_HP - hit * SUMMON_HIT_DAMAGE)
      assert.equal(result.applied, SUMMON_HIT_DAMAGE)
      assert.equal(result.victory, false)
      assert.equal(result.state.phase, hit === 3 ? 'recall' : kind)
      state = result.state
    }
    assert.equal(state.round, index + 1)
    assert.equal(hitPastTakoEncounter(state, 500).applied, 0, '帰還中にダメージを持ち越さない')
    state = continuePastTakoEncounter(state)
    assert.equal(state.phase, 'oni')
    assert.equal(state.oniHitsSinceReturn, 0)
    assert.strictEqual(continuePastTakoEncounter(state), state)
    for (const miss of [0, -1, NaN, Infinity]) {
      assert.equal(hitPastTakoEncounter(state, miss).state.oniHitsSinceReturn, 0)
    }
    state = hitPastTakoEncounter(state, 9999).state
    assert.equal(state.phase, 'oni', '必殺技でも1回の攻撃では召喚しない')
    assert.ok(state.oniHp > 0, '鬼は途中で倒れない')
    state = hitPastTakoEncounter(state, 42).state
    assert.equal(state.phase, 'summon')
    assert.equal(state.round, index + 2)
    state = continuePastTakoEncounter(state)
  }
  assert.equal(state.phase, 'tako')
  assert.equal(state.round, 3)
  assert.equal(state.takoHp, TAKO_MAX_HP)
  assert.equal(state.oniHp, 50)
})

test('タコのHP半分で必ず妨害し、霧散と帰還の後に鬼へ2回攻撃して勝利する', () => {
  const start = createPastTakoEncounter(200, 'tako')
  const aboveHalf = hitPastTakoEncounter(start, TAKO_MAX_HP - TAKO_BIND_HP - 1)
  assert.equal(aboveHalf.hp, TAKO_BIND_HP + 1)
  assert.equal(aboveHalf.state.phase, 'tako')
  const bind = hitPastTakoEncounter(aboveHalf.state, 999)
  assert.equal(bind.hp, TAKO_BIND_HP)
  assert.equal(bind.state.phase, 'bind')
  assert.equal(bind.state.bindUsed, true)
  assert.equal(hitPastTakoEncounter(bind.state, 999).applied, 0)
  const resumed = continuePastTakoEncounter(bind.state)
  assert.equal(resumed.phase, 'tako')
  assert.strictEqual(continuePastTakoEncounter(resumed), resumed)
  const nearEnd = hitPastTakoEncounter(resumed, TAKO_BIND_HP - 1)
  assert.equal(nearEnd.state.phase, 'tako', '再度妨害演出を起動しない')
  const defeated = hitPastTakoEncounter(nearEnd.state, 42)
  assert.equal(defeated.hp, 0)
  assert.equal(defeated.applied, 1)
  assert.equal(defeated.state.phase, 'defeat')
  assert.equal(defeated.victory, false)
  assert.equal(hitPastTakoEncounter(defeated.state, 42).applied, 0)
  const returned = continuePastTakoEncounter(defeated.state)
  assert.equal(returned.phase, 'return', '霧散演出を終えてから鬼が戻る')
  const finalOni = continuePastTakoEncounter(returned)
  assert.equal(finalOni.phase, 'oni')
  assert.equal(finalOni.round, 3)
  assert.equal(finalOni.oniHitsSinceReturn, 0)
  for (const miss of [0, -1, NaN, Infinity]) assert.equal(hitPastTakoEncounter(finalOni, miss).state.oniHitsSinceReturn, 0)
  const first = hitPastTakoEncounter(finalOni, 99999)
  assert.equal(first.state.phase, 'oni', '大ダメージでも最後の二撃を飛ばさない')
  assert.equal(first.hp, 1)
  assert.equal(first.victory, false)
  const last = hitPastTakoEncounter(first.state, 1)
  assert.equal(last.hp, 0)
  assert.equal(last.victory, true)
  assert.equal(last.state.phase, 'victory')
  assert.equal(last.state.round, 3, '四体目を召喚しない')
  assert.strictEqual(continuePastTakoEncounter(last.state), last.state)
  assert.equal(createPastTakoEncounter().bindUsed, false, '再戦では妨害をリセットする')
  assert.equal(createPastTakoEncounter().round, 0)
})

test('足は長さに沿って連続的に伸び、左右からバー全体へ到達する', () => {
  const bar = { x: 30, y: 460, width: 330, height: 40 }
  for (const side of [-1, 1]) {
    let previousReach = 0
    for (const progress of [0, .1, .3, .6, .9, 1]) {
      const geometry = takoArmGeometry({ x: side === -1 ? 140 : 240, y: 280 }, bar, side, progress, 2.25)
      assert.ok(geometry.reach >= previousReach)
      assert.ok(!/NaN|Infinity/.test(geometry.outline))
      previousReach = geometry.reach
      for (const cup of geometry.cups) {
        assert.ok(Object.values(cup).every(Number.isFinite))
        assert.ok(cup.scale > 0 && cup.scale <= 1.15)
      }
      if (progress === 1) {
        assert.ok(geometry.cups.length > 15)
        assert.ok(geometry.outline.endsWith('Z'), '塗りつぶした足でバーを遮る')
        assert.equal(geometry.reach, geometry.length)
      }
    }
  }
})

test('不正なダメージでHPが回復したり非数値になったりしない', () => {
  const initial = createPastTakoEncounter()
  for (const damage of [-100, NaN, Infinity]) {
    const hit = hitPastTakoEncounter(initial, damage)
    assert.equal(hit.hp, 300)
    assert.equal(hit.applied, 0)
  }
})

test('タコは正解にも攻撃し、拍に合わせると被害が減る。誤答の被害は一撃分', () => {
  const state = createPastTakoEncounter(200, 'tako')
  const perfect = pastTakoAttack(state, true, 'perfect')
  const good = pastTakoAttack(state, true, 'good')
  const hit = pastTakoAttack(state, true, 'hit')
  assert.ok(perfect.damage > 0)
  assert.ok(perfect.damage < good.damage && good.damage < hit.damage)
  assert.equal(perfect.guarded, true)
  assert.equal(hit.guarded, false)
  assert.equal(pastTakoAttack(state, false, 'perfect').damage, 18)
  assert.equal(pastTakoAttack(state, false, 'perfect').guarded, false)
  const bind = hitPastTakoEncounter(state, 999).state
  assert.ok(pastTakoAttack(bind, true, 'perfect').damage > perfect.damage)
  assert.equal(pastTakoAttack(bind, true, 'hit').enraged, true)
})

test('召喚前・他の敵・撃破後にはゲソ攻撃しない', () => {
  for (const preview of [undefined, 'dog', 'bird']) {
    assert.equal(pastTakoAttack(createPastTakoEncounter(300, preview), true, 'perfect'), null)
  }
  const bind = hitPastTakoEncounter(createPastTakoEncounter(200, 'tako'), 999).state
  const defeated = hitPastTakoEncounter(continuePastTakoEncounter(bind), 999).state
  for (const state of [defeated, continuePastTakoEncounter(defeated), { ...bind, takoHp: 0 }]) {
    assert.equal(pastTakoAttack(state, false, 'hit'), null)
  }
})

test('正解を重ねてもHPは減るが、PERFECTを続ければ3人で突破できる', () => {
  let state = createPastTakoEncounter(200, 'tako')
  const hp = [50, 36, 32]
  const power = [14, 12, 10]
  let turns = 0
  while (state.phase !== 'defeat' && turns < 30) {
    const acting = turns % 3
    state = hitPastTakoEncounter(state, Math.round(power[acting] * 2.2 * (1 + (turns + 1) * .08))).state
    const attack = pastTakoAttack(state, true, 'perfect')
    if (attack) hp[acting] -= attack.damage
    if (state.phase === 'bind') state = continuePastTakoEncounter(state)
    turns++
  }
  assert.equal(state.phase, 'defeat')
  assert.ok(turns >= 6 && turns <= 10)
  assert.ok(hp.every(value => value > 0))
  assert.ok(hp.reduce((sum, value) => sum + value, 0) < 118)
})

test('基本モーションは共通の拍位置から決まり、2拍ごとに同じ姿勢へ戻る', () => {
  for (const beat of [0, .125, .5, .75, 1, 25.25, 1000]) {
    const pose = takoBeatPose(beat)
    const repeated = takoBeatPose(beat + 2)
    for (const key of Object.keys(pose)) assert.ok(Math.abs(pose[key] - repeated[key]) < 1e-9)
    assert.ok(pose.y >= -7 && pose.y <= 0)
    assert.ok(Math.abs(pose.rotate) <= 2.2)
    assert.ok(pose.scaleX > .97 && pose.scaleY >= .97)
  }
  assert.equal(takoBeatPose(0).y, 0)
  assert.equal(takoBeatPose(.5).y, -7)
  assert.deepEqual(takoBeatPose(NaN), takoBeatPose(0))
  assert.ok(TAKO_ACTION_MS.attack < 1000 && TAKO_ACTION_MS.hurt < 1000, '反応は短く、基本モーションへ戻る')
})


test('胴体の霧散完了後に右目だけが瞬きし、右目と口は別の霧散を経て消える', () => {
  assert.equal(takoDefeatPose(0).body, 1)
  const linger = takoDefeatPose(1800)
  assert.equal(linger.body, 0)
  assert.deepEqual(linger.faceDissolve, [0, 0])
  assert.equal(linger.rightEye, 1)
  const blink = takoDefeatPose(2800)
  assert.ok(blink.rightEye <= .05)
  assert.equal(blink.body, 0)
  assert.deepEqual(blink.faceDissolve, [0, 0])
  assert.equal(takoDefeatPose(3200).rightEye, 1)
  const fading = takoDefeatPose(4000)
  assert.ok(fading.faceDissolve[0] > fading.faceDissolve[1])
  assert.ok(fading.faceDissolve[1] < .1, '右目と口に時間差をつける')
  assert.deepEqual(takoDefeatPose(5000).faceDissolve, [1, 1])
  assert.equal(takoDefeatPose(TAKO_DEFEAT_MS - 1).done, false)
  assert.equal(takoDefeatPose(TAKO_DEFEAT_MS).done, true)
})


test('鬼撃破直前の開発者開始は全召喚済みで、次の有効な一撃だけで勝利する', () => {
  const start = createPastTakoEncounter(300, 'oni-defeat')
  assert.equal(start.phase, 'oni')
  assert.equal(start.round, 3)
  assert.equal(start.oniHp, 1)
  assert.equal(start.takoHp, 0)
  assert.equal(hitPastTakoEncounter(start, 0).victory, false)
  const hit = hitPastTakoEncounter(start, 1)
  assert.equal(hit.victory, true)
  assert.equal(hit.hp, 0)
  assert.equal(hit.state.phase, 'victory')
})


test('敗北後は戦闘中の召喚相手から再開し、撃破済みなら次の相手へ進む', () => {
  assert.deepEqual(retryPastTakoEncounter(hitPastTakoEncounter(createPastTakoEncounter(), 20).state), createPastTakoEncounter())
  let state = hitPastTakoEncounter(createPastTakoEncounter(), 100).state
  for (const kind of ['dog', 'bird', 'tako']) {
    assert.equal(retryPastTakoEncounter(state).phase, kind, '召喚中も同じ相手から')
    state = continuePastTakoEncounter(state)
    state = hitPastTakoEncounter(state, 30).state
    const retry = retryPastTakoEncounter(state)
    assert.equal(retry.phase, kind)
    assert.equal(retry.dogHits, kind === 'dog' ? 0 : 3)
    assert.equal(retry.birdHits, kind === 'tako' ? 3 : 0)
    assert.equal(retry.takoHp, TAKO_MAX_HP)
    assert.equal(retry.bindUsed, false)
    assert.deepEqual(retryPastTakoEncounter(retry), retry, '連敗しても再開位置が変わらない')
    while (state.phase === kind) state = hitPastTakoEncounter(state, 999).state
    if (kind === 'tako') {
      assert.equal(state.phase, 'bind')
      assert.equal(retryPastTakoEncounter(state).phase, 'tako')
      assert.equal(retryPastTakoEncounter(state).bindUsed, false)
      state = hitPastTakoEncounter(continuePastTakoEncounter(state), 999).state
    }
    const nextKind = kind === 'dog' ? 'bird' : kind === 'bird' ? 'tako' : 'oni'
    assert.equal(retryPastTakoEncounter(state).phase, nextKind)
    while (state.phase !== 'oni') state = continuePastTakoEncounter(state)
    assert.equal(retryPastTakoEncounter(state).phase, nextKind, '鬼との合間で敗北しても倒した召喚相手に戻らない')
    state = hitPastTakoEncounter(state, 999).state
    assert.equal(retryPastTakoEncounter(state).phase, nextKind)
    state = hitPastTakoEncounter(state, 999).state
  }
  const finalRetry = retryPastTakoEncounter({ ...state, phase: 'oni' })
  assert.equal(finalRetry.oniHitsSinceReturn, 0)
  assert.equal(finalRetry.takoHp, 0)
  assert.equal(hitPastTakoEncounter(hitPastTakoEncounter(finalRetry, 999).state, 999).victory, true)
})
