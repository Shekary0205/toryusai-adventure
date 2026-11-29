import test from 'node:test'
import assert from 'node:assert/strict'
import { TimeHoleMusic, timeHoleFallMusicGain } from '../src/timeHoleMusic.ts'
import { UTSURO_FALL_IMPACT, SUBSPACE_START } from '../src/subspaceSequence.ts'

function setup() {
  let next = 0
  const frames = new Map()
  globalThis.requestAnimationFrame = fn => { frames.set(++next, fn); return next }
  globalThis.cancelAnimationFrame = id => frames.delete(id)
  const player = () => ({ volume: 1, currentTime: 12, paused: true,
    play() { this.paused = false; return Promise.resolve() }, pause() { this.paused = true } })
  const flight = player(), boss = player(), errors = []
  const music = new TimeHoleMusic(flight, boss, value => errors.push(value))
  const tick = offset => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn(performance.now() + offset)) }
  return { music, flight, boss, errors, tick }
}

test('incoming readiness gates the crossfade; both songs overlap before the flight track stops', async () => {
  const { music, flight, boss, tick } = setup()
  await music.sync(false, true)
  let ready
  boss.play = () => new Promise(resolve => { ready = () => { boss.paused = false; resolve() } })
  const transition = music.sync(true, true)
  assert.equal(flight.paused, false)
  assert.equal(flight.volume, .8)
  ready(); await transition
  tick(600)
  assert.ok(flight.volume > .3 && boss.volume > .3)
  assert.equal(flight.paused, false)
  tick(1300)
  assert.equal(flight.paused, true)
  assert.equal(flight.volume, 0)
  assert.equal(boss.volume, .8)
  music.dispose()
})

test('pausing during a fade preserves positions and volumes; resume finishes it; retry resets only to boss', async () => {
  const { music, flight, boss, tick } = setup()
  await music.sync(false, true); await music.sync(true, true); tick(400)
  const volumes = [flight.volume, boss.volume]
  await music.sync(true, false); tick(1500)
  assert.ok(flight.paused && boss.paused)
  assert.deepEqual([flight.volume, boss.volume], volumes)
  assert.deepEqual([flight.currentTime, boss.currentTime], [12, 12])
  await music.sync(true, true); tick(1300)
  assert.equal(boss.volume, .8)
  music.reset(true)
  assert.equal(boss.currentTime, 0)
  await music.sync(true, true)
  assert.equal(flight.paused, true)
  assert.equal(boss.paused, false)
  music.dispose(); assert.ok(flight.paused && boss.paused)
})

test('a failed load leaves the outgoing music playing; disposal ignores pending completions', async () => {
  const { music, flight, boss, errors, tick } = setup()
  await music.sync(false, true)
  boss.play = () => Promise.reject(new Error('load failure'))
  await music.sync(true, true)
  assert.equal(flight.paused, false)
  assert.equal(flight.volume, .8)
  assert.equal(errors.at(-1), true)
  let ready
  boss.play = () => Promise.resolve().then(() => new Promise(resolve => { ready = resolve }))
  const pending = music.sync(true, true)
  await Promise.resolve()
  music.dispose(); ready(); await pending; tick(2000)
  assert.ok(flight.paused && boss.paused)
  assert.equal(errors.at(-1), true)
})

test('first enabling sound in the boss fight does not start the flight theme', async () => {
  const { music, flight, boss } = setup()
  await music.sync(true, false)
  await music.sync(true, true)
  assert.equal(flight.paused, true)
  assert.equal(boss.paused, false)
  assert.equal(boss.volume, .8)
  music.dispose()
})

test('title music continues into launch and gameplay without resetting its playhead', async () => {
  const { music, flight, boss } = setup()
  await music.sync(false, true)
  assert.equal(flight.paused, false)
  assert.equal(flight.muted, false)
  flight.currentTime = 24
  await music.sync(false, true)
  assert.equal(flight.currentTime, 24)
  assert.equal(flight.paused, false)
  assert.equal(boss.paused, true)
  await music.sync(false, false)
  assert.equal(flight.paused, true)
  music.dispose()
})

test('BGM fades with the impact and fall, resumes at the same gain, and resets for replay', async () => {
  const { music, boss } = setup()
  await music.sync(true, true)
  assert.equal(timeHoleFallMusicGain(null), 1)
  assert.equal(timeHoleFallMusicGain(UTSURO_FALL_IMPACT), 1)
  let previous = 1
  for (let t = UTSURO_FALL_IMPACT; t < SUBSPACE_START; t += .05) {
    const gain = timeHoleFallMusicGain(t)
    assert.ok(gain <= previous && previous - gain < .03)
    music.setGain(gain)
    assert.ok(Math.abs(boss.volume - gain * .8) < 1e-10)
    assert.equal(boss.paused, false)
    assert.equal(boss.currentTime, 12)
    previous = gain
  }
  music.setGain(timeHoleFallMusicGain((UTSURO_FALL_IMPACT + SUBSPACE_START) / 2))
  await music.sync(true, false)
  await music.sync(true, true)
  assert.ok(Math.abs(boss.volume - .4) < 1e-10)
  music.setGain(timeHoleFallMusicGain(SUBSPACE_START))
  assert.equal(boss.volume, 0)
  music.reset(true)
  await music.sync(true, true)
  assert.equal(boss.volume, .8)
  music.dispose()
})
