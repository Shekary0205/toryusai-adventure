import test from 'node:test'
import assert from 'node:assert/strict'
import { createSubspaceDialogueDirector } from '../src/subspaceDialogueDirector.ts'
import { SUBSPACE_LINES, SUBSPACE_DURATION, SUBSPACE_COMMITTEE_ENTRANCES } from '../src/subspaceSequence.ts'

const run = (director, seconds, playing = true) => {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) director.step(1 / 60, playing)
  return director.current
}

test('automatic playback reaches battle after the single memory checkpoint is tapped', () => {
  const director = createSubspaceDialogueDirector(), durations = SUBSPACE_LINES.map(() => 0)
  let waitingFrames = 0
  for (let frame = 0; frame < 105 * 60 && !director.current.ended; frame++) {
    const before = director.current.time
    const state = director.step(1 / 60)
    assert.ok(state.time >= before - 1e-10 && state.time - before <= 1 / 60 + 1e-10)
    durations[state.line] += 1 / 60
    if (state.awaitingInput && ++waitingFrames >= 180) director.next()
  }
  assert.equal(director.current.ended, true)
  assert.equal(director.current.time, SUBSPACE_DURATION)
  assert.ok(Math.abs(director.current.ambient - 101) < .03)
  durations.forEach((duration, index) => {
    const expected = (SUBSPACE_LINES[index + 1]?.at ?? SUBSPACE_DURATION) - SUBSPACE_LINES[index].at
    assert.ok(duration >= expected - .04, `line ${index} must have its full reading time`)
  })
})

test('the letter waits four seconds in the darkness while atmosphere continues', () => {
  const director = createSubspaceDialogueDirector()
  run(director, 22.1)
  const before = director.current
  run(director, 3.8)
  assert.ok(Math.abs(director.current.time - 22) < 1e-9)
  assert.equal(director.current.line, 5)
  assert.ok(director.current.ambient > before.ambient + 3.7)
  run(director, 1.2)
  assert.equal(director.current.line, 6)
})

test('only the memory checkpoint waits for a tap, with no jump when released', () => {
  const director = createSubspaceDialogueDirector()
  run(director, 51.1)
  assert.ok(Math.abs(director.current.time - 44) < 1e-9)
  assert.equal(director.current.line, 11)
  assert.equal(director.current.awaitingInput, true)
  const ambient = director.current.ambient
  run(director, 60)
  assert.equal(director.current.time, 44)
  assert.ok(director.current.ambient > ambient + 59)
  director.next()
  assert.equal(director.current.time, 44)
  assert.equal(director.current.awaitingInput, false)
  run(director, .5)
  assert.ok(director.current.time > 44 && director.current.time < 45)
  director.next() // Further taps must not skip anything.
  run(director, .6)
  assert.equal(director.current.line, 12)
  run(director, 60)
  assert.equal(director.current.ended, true)
})

test('pause freezes both clocks, resuming does not jump, and replay resets all delays', () => {
  const director = createSubspaceDialogueDirector()
  run(director, 24)
  const paused = director.current
  run(director, 60, false)
  assert.deepEqual(director.current, paused)
  run(director, 1)
  assert.equal(director.current.time, 22)
  director.finish()
  assert.equal(director.current.ended, true)
  director.reset()
  assert.deepEqual(director.current, { time: 0, ambient: 0, line: 0, awaitingInput: false, ended: false })
  run(director, 24)
  assert.equal(director.current.time, 22)
})

test('the opened letter stays for three seconds before members arrive with their own lines', () => {
  const director = createSubspaceDialogueDirector()
  run(director, 35.1)
  assert.ok(Math.abs(director.current.time - 31) < 1e-9)
  assert.equal(director.current.line, 7)
  run(director, 2.8)
  assert.ok(Math.abs(director.current.time - 31) < 1e-9)
  for (let i = 0; i < SUBSPACE_COMMITTEE_ENTRANCES.length; i++) {
    const entrance = SUBSPACE_COMMITTEE_ENTRANCES[i]
    assert.equal(SUBSPACE_LINES[8 + i].at, entrance)
    if (i) assert.ok(entrance - SUBSPACE_COMMITTEE_ENTRANCES[i - 1] >= 2.99)
    while (director.current.time < entrance) director.step(1 / 60)
    assert.equal(director.current.line, 8 + i)
  }
})
