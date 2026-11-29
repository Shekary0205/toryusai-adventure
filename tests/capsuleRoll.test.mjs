import test from 'node:test'
import assert from 'node:assert/strict'
import { COURSE_END, TOTAL_STARS, ROLL_BASE_SPEED, ROLL_BOOST_SPEED, ROLL_MAX_SPEED, ROLL_MAX_BOOST_SPEED, rollTargetSpeed, rollItemX, crankDelta, createCourse, createRollState, stepRoll, trackCenter, trackHalfWidth, rollMedal } from '../src/capsuleRollRules.ts'
import { CAPSULE_LAUNCH_DURATION, capsuleLaunchFrame } from '../src/capsuleLaunch.ts'
import { rollPartyLineAt, PARTY_LINE_SECONDS, PARTY_DIALOGUE_DELAY, ROLL_PARTY_LINES } from '../src/capsulePartyDialogue.ts'

test('選ばれたカプセルが出口を通り、ゲーム開始位置と大きさに一致して着地する', () => {
  for (const height of [390, 720, 844]) {
    const geometry = {
      source: { x: 190, y: height * .45, radius: 24 },
      outlet: { x: 210, y: height * .65, radius: 24 },
      target: { x: 220, y: height * .23, radius: 16 },
      width: 600, height, zoom: 2.5, rotation: 1.5,
    }
    const initial = capsuleLaunchFrame(0, geometry)
    assert.equal(initial.x, geometry.source.x)
    assert.equal(initial.y, geometry.source.y)
    assert.equal(initial.courseOpacity, 0)
    const closeUp = capsuleLaunchFrame(1, geometry)
    assert.equal(closeUp.sceneScale, geometry.zoom)
    assert.equal(closeUp.radius, geometry.source.radius * geometry.zoom)
    const atOutlet = capsuleLaunchFrame(2.55, geometry)
    assert.ok(Math.abs(atOutlet.x - (geometry.outlet.x * atOutlet.sceneScale + atOutlet.sceneX)) < 1e-8)
    assert.ok(Math.abs(atOutlet.y - (geometry.outlet.y * atOutlet.sceneScale + atOutlet.sceneY)) < 1e-8)
    assert.ok(atOutlet.sceneY < closeUp.sceneY, 'カメラが落下を追って下へ進む')
    for (const boundary of [1, 1.65, 2.55, 2.9, 3.8, 3.95, 4.85]) {
      const before = capsuleLaunchFrame(boundary - .00001, geometry)
      const after = capsuleLaunchFrame(boundary + .00001, geometry)
      assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < .1, `${boundary}秒で位置が飛ばない`)
      assert.ok(Math.abs(before.radius - after.radius) < .01)
    }
    for (const reduced of [false, true]) {
      const final = capsuleLaunchFrame(CAPSULE_LAUNCH_DURATION, geometry, reduced)
      assert.equal(final.x, geometry.target.x)
      assert.ok(Math.abs(final.y - geometry.target.y) < 1e-8)
      assert.equal(final.radius, geometry.target.radius)
      assert.ok(Math.abs(final.cameraY - final.y) < 1e-8)
      assert.equal(final.courseOpacity, 1)
      assert.equal(final.finished, true)
      if (reduced) {
        assert.equal(final.sceneScale, 1)
        assert.equal(final.sceneX, 0)
        assert.equal(final.sceneY, 0)
      }
      assert.equal(capsuleLaunchFrame(CAPSULE_LAUNCH_DURATION - .01, geometry, reduced).finished, false)
    }
  }
})

test('ガチャハンドルの回転は±πの境目で逆向きや一回転の飛びにならない', () => {
  const d = Math.PI / 180
  assert.ok(Math.abs(crankDelta(179 * d, -179 * d) - 2 * d) < 1e-10)
  assert.ok(Math.abs(crankDelta(-179 * d, 179 * d) + 2 * d) < 1e-10)
  assert.equal(crankDelta(1, 1), 0)
})
test('84個の星・花・加速床をコースの内側に配置する', () => {
  const course = createCourse()
  assert.equal(course.filter(x => x.kind === 'star').length, TOTAL_STARS)
  assert.equal(new Set(course.map(x => x.id)).size, course.length)
  for (const item of course) {
    assert.ok(item.y > 100 && item.y < COURSE_END)
    assert.ok(Math.abs(item.x - trackCenter(item.y)) < trackHalfWidth(item.y) - 45)
  }
})
test('星は一度だけ獲得し、花でコンボが途切れ、加速床で速度が上がる', () => {
  const s = createRollState()
  const item = kind => ({ id: 1, x: s.x, y: s.y + 1, kind })
  const star = item('star')
  assert.equal(stepRoll(s, 0, 1 / 120, [star])[0].kind, 'star')
  stepRoll(s, 0, 1 / 120, [star])
  assert.equal(s.stars, 1); assert.equal(s.combo, 1)
  stepRoll(s, 0, 1 / 120, [{ ...item('flower'), id: 2 }])
  assert.equal(s.combo, 0); assert.equal(s.bestCombo, 1); assert.equal(s.bumps, 1)
  stepRoll(s, 0, 1 / 120, [{ ...item('boost'), id: 3 }])
  assert.ok(s.boost > 0)
  for (let i = 0; i < 120; i++) stepRoll(s, 0, 1 / 120, [])
  assert.ok(s.speed > ROLL_BOOST_SPEED * .94)
})
test('左右の慣性・壁の反発があり、極端な操作でもコースから抜けずゴールできる', () => {
  for (const input of [-1, 0, 1]) {
    const s = createRollState(), course = createCourse()
    let goals = 0
    for (let frame = 0; frame < 120 * 60 && !s.finished; frame++) {
      const events = stepRoll(s, input, 1 / 120, course)
      goals += events.filter(e => e.kind === 'goal').length
      assert.ok(Math.abs(s.x - trackCenter(s.y)) <= trackHalfWidth(s.y) - 20 + 1e-8)
    }
    assert.equal(s.finished, true); assert.equal(goals, 1)
    assert.ok(s.time < 40, `完走に${s.time}秒`)
    const end = structuredClone(s)
    assert.deepEqual(stepRoll(s, 1, 1 / 60, course), [])
    assert.deepEqual(s, end, 'ゴール後は報酬も位置も再計算しない')
  }
})
test('コース上の星を追えば操作で高評価を狙える', () => {
  const s = createRollState(), items = createCourse()
  while (!s.finished && s.time < 45) {
    const target = items.find(x => x.kind === 'star' && x.y > s.y - 20 && !s.collected.has(x.id))
    stepRoll(s, target ? Math.max(-1, Math.min(1, (target.x - s.x) / 45)) : 0, 1 / 120, items)
  }
  assert.ok(s.stars >= 58, `${s.stars}個獲得`)
  assert.equal(rollMedal(s.stars).rank, 'S')
  assert.equal(rollMedal(25).rank, 'B')
})
test('不正な時間差で進行せず、長い停止から復帰しても瞬間移動しない', () => {
  const s = createRollState(), initial = structuredClone(s)
  for (const dt of [0, -1, NaN, Infinity]) stepRoll(s, 0, dt, [])
  assert.deepEqual(s, initial)
  stepRoll(s, 0, 100, [])
  assert.ok(s.y - initial.y < 25)
})


test('通常走行は従来の約3倍、終盤とブーストでさらに加速する', () => {
  const s = createRollState()
  assert.ok(s.speed >= 195 * 2.7)
  for (let i = 0; i < 120; i++) stepRoll(s, 0, 1 / 120, [])
  assert.ok(s.y > 80 + ROLL_BASE_SPEED * .99)
  s.y = COURSE_END * .7
  for (let i = 0; i < 120; i++) stepRoll(s, 0, 1 / 120, [])
  assert.ok(s.speed > ROLL_BASE_SPEED + 110)
})

test('最高速度でも1フレームで星や障害物をすり抜けず、重複取得しない', () => {
  for (const kind of ['star', 'flower', 'boost', 'bumper', 'barrier', 'sweeper']) {
    const s = createRollState()
    s.y = COURSE_END * .9; s.x = trackCenter(s.y)
    s.speed = ROLL_MAX_BOOST_SPEED; s.boost = 3
    const target = { id: 1, kind, x: s.x - (kind === 'sweeper' ? Math.sin(2.4) * 86 : 0), y: s.y + 90 }
    let hits = 0
    for (let frame = 0; frame < 20; frame++) hits += stepRoll(s, 0, 1 / 30, [target]).filter(e => e.kind === kind || e.obstacle === kind).length
    assert.equal(hits, 1, kind)
  }
})

test('速度は区間内でも連続して上昇し、終盤もブーストが通常速度を上回る', () => {
  for (let y = 0; y < COURSE_END; y += 100) {
    assert.ok(rollTargetSpeed(y + 100) > rollTargetSpeed(y))
    assert.ok(rollTargetSpeed(y, true) > rollTargetSpeed(y))
  }
  assert.equal(rollTargetSpeed(COURSE_END), ROLL_MAX_SPEED)
  assert.equal(rollTargetSpeed(COURSE_END, true), ROLL_MAX_BOOST_SPEED)
})

test('4種類の障害物を少数ずつ配置し、間隔と回避できる幅を残す', () => {
  const obstacles = createCourse().filter(item => !['star', 'boost'].includes(item.kind))
  assert.equal(obstacles.length, 16)
  assert.deepEqual([...new Set(obstacles.map(item => item.kind))].sort(), ['barrier', 'bumper', 'flower', 'sweeper'])
  for (let index = 1; index < obstacles.length; index++) assert.ok(obstacles[index].y - obstacles[index - 1].y >= 1300)
  for (const item of obstacles) for (let time = 0; time < 40; time += .25) {
    const halfWidth = item.kind === 'barrier' ? 51 : 33
    const x = rollItemX(item, time)
    assert.ok(Math.abs(x - trackCenter(item.y)) + halfWidth < trackHalfWidth(item.y))
    assert.ok(halfWidth * 2 + 46 < trackHalfWidth(item.y) * 2, 'カプセルが通れる隙間がある')
  }
})

test('横長ハードルは端にも衝突判定があり、すぐ外側は通り抜けられる', () => {
  for (const [offset, expected] of [[65, true], [76, false]]) {
    const state = createRollState()
    const barrier = { id: 0, kind: 'barrier', x: state.x + offset, y: state.y + 5 }
    assert.equal(stepRoll(state, 0, 1 / 120, [barrier]).some(e => e.obstacle === 'barrier'), expected)
  }
})

test('仲間の会話はプレイ時間だけで順に進み、停止・リプレイで読み飛ばさない', () => {
  assert.equal(rollPartyLineAt(0), null)
  for (let index = 0; index < ROLL_PARTY_LINES.length; index++) {
    const elapsed = PARTY_DIALOGUE_DELAY + index * PARTY_LINE_SECONDS + .1
    const current = rollPartyLineAt(elapsed)
    assert.equal(current.index, index)
    assert.equal(current.speaker, ROLL_PARTY_LINES[index].speaker)
    assert.deepEqual(rollPartyLineAt(elapsed), current, '停止中は同じ会話を保持する')
  }
  assert.equal(rollPartyLineAt(PARTY_DIALOGUE_DELAY + ROLL_PARTY_LINES.length * PARTY_LINE_SECONDS + 1), null)
  assert.equal(rollPartyLineAt(PARTY_DIALOGUE_DELAY + .1).index, 0)
})

// Geometry is independent of forward progress: loops must remain continuous and playable.
const { coursePoint, courseCamera, projectCoursePoint, COURSE_LOOPS } = await import('../src/capsuleCoursePath.ts')
const { tapRhythm, ROLL_BPM, RHYTHM_JUMP_SECONDS } = await import('../src/capsuleRollRules.ts')
test('左右のカーブと逆向きの360度ループがあり、位置・向きがつながる', () => {
  assert.equal(COURSE_LOOPS.length, 2)
  assert.ok(COURSE_LOOPS[0].bend * COURSE_LOOPS[1].bend < 0)
  for (const loop of COURSE_LOOPS) {
    const start = coursePoint(loop.start), end = coursePoint(loop.end)
    assert.ok(Math.hypot(start.x - end.x, start.y - end.y) < 1e-6)
    assert.ok(Math.abs(Math.abs(end.heading - start.heading) - Math.PI * 2) < 1e-8)
    const opposite = coursePoint((loop.start + loop.end) / 2)
    assert.ok(Math.hypot(opposite.x - start.x, opposite.y - start.y) > 800)
  }
  for (let distance = 0; distance < COURSE_END; distance += 2) {
    const a = coursePoint(distance), b = coursePoint(distance + 2)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= 2.001)
    assert.ok(Math.abs(a.heading - b.heading) < .005)
  }
})
test('ループではカメラが引いて実際の円形コースを見渡せる', () => {
  for (const loop of COURSE_LOOPS) for (let d = loop.start; d <= loop.end; d += 25) {
    const camera = courseCamera(d, 600, 1000), player = projectCoursePoint(coursePoint(d), camera)
    assert.ok(player.x >= 60 && player.x <= 540)
    assert.ok(player.y > 100 && player.y < 800)
    assert.equal(camera.heading, loop.heading)
  }
})
test('拍に合わせた入力でジャンプし、連打・長押しの同一拍は加算しない', () => {
  const s = createRollState(), beat = 60 / ROLL_BPM
  assert.equal(tapRhythm(s, beat * 10 + .07), 'jump')
  assert.equal(s.rhythmHits, 1)
  assert.equal(tapRhythm(s, beat * 10 + .08), 'repeat')
  assert.equal(tapRhythm(s, beat * 11.5), 'miss')
  assert.equal(s.rhythmHits, 1)
  assert.equal(tapRhythm(s, beat * 13), 'jump')
  assert.equal(s.rhythmHits, 2)
  assert.ok(s.boost > 0)
  s.finished = true
  assert.equal(tapRhythm(s, beat * 14), 'repeat')
})
test('ジャンプ中だけ障害物を飛び越え、星はそのまま集められる', () => {
  const s = createRollState()
  tapRhythm(s, 0)
  const items = [{ id: 1, kind: 'barrier', x: s.x, y: s.y + 5 }, { id: 2, kind: 'star', x: s.x, y: s.y + 5 }]
  stepRoll(s, 0, 1 / 120, items)
  assert.equal(s.bumps, 0); assert.equal(s.stars, 1)
  for (let i = 0; i < Math.ceil(RHYTHM_JUMP_SECONDS * 120); i++) stepRoll(s, 0, 1 / 120, [])
  assert.equal(s.jump, 0)
  stepRoll(s, 0, 1 / 120, [{ id: 3, kind: 'barrier', x: s.x, y: s.y + 5 }])
  assert.equal(s.bumps, 1)
})


const { REQUIRED_STARS, rollOutcome } = await import('../src/capsuleRollRules.ts')
test('ゴール時に星25個が必要で、24個以下は失敗、25個ちょうどから成功', () => {
  assert.equal(REQUIRED_STARS, 25)
  for (const stars of [0, 1, 24]) assert.equal(rollOutcome({ finished: true, stars }), 'failed')
  for (const stars of [25, 26, 84]) assert.equal(rollOutcome({ finished: true, stars }), 'clear')
  assert.equal(rollOutcome({ finished: false, stars: 25 }), 'rolling', '25個集めてもゴールまでは走る')
  const state = createRollState()
  state.stars = 24; state.y = COURSE_END - 1
  stepRoll(state, 0, 1 / 120, [{ id: 999, kind: 'star', x: state.x, y: COURSE_END }])
  assert.equal(rollOutcome(state), 'clear', 'ゴールと同時に取った25個目も数える')
  assert.equal(rollOutcome(createRollState()), 'rolling', '再挑戦は失敗を引き継がない')
})
