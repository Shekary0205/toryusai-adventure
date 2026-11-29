import test from 'node:test'
import assert from 'node:assert/strict'
import EndingCinematicMusic, { cinematicMusicPosition } from '../src/endingCinematicMusic.ts'
import { ENDING_TIMING } from '../src/festivalEndingSequence.ts'

function setup(load) {
  const sources = []
  const context = { currentTime: 0, state: 'running',
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} } },
    createBufferSource() {
      const source = { loop: true, connect() {}, disconnect() {}, start(at, offset) { this.at = at; this.offset = offset }, stop() { this.stopped = true; this.onended?.() } }
      sources.push(source); return source
    },
  }
  const bus = { context, output: {} }
  const music = new EndingCinematicMusic('score.m4a', () => bus, load ?? (() => Promise.resolve({ duration: 24.8 })))
  return { music, context, sources }
}
const flush = async () => { await Promise.resolve(); await Promise.resolve() }

test('score owns awakening and sealing effects, with no old chimes layered over it', () => {
  assert.deepEqual(ENDING_TIMING.awakening.cues, [])
  assert.deepEqual(ENDING_TIMING.seal.cues, [])
  assert.equal(cinematicMusicPosition('awakening', 6200), 6.2)
  assert.equal(cinematicMusicPosition('seal', 4700), 20.3)
  assert.equal(cinematicMusicPosition('return', 0), null)
})

test('late decoding joins visible time and does not replay the beginning', async () => {
  let ready
  const { music, sources } = setup(() => new Promise(resolve => { ready = resolve }))
  music.sync('awakening', 0, true)
  music.sync('awakening', 2200, true)
  assert.equal(sources.length, 0)
  ready({ duration: 24.8 }); await flush()
  music.sync('awakening', 2400, true)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].offset, 2.4)
  assert.equal(sources[0].loop, false)
  music.dispose()
})

test('music and wind stop on pause/mute, resume at the current frame and stay continuous across scenes', async () => {
  const { music, context, sources } = setup()
  music.sync('warning', 0, false); await flush()
  music.sync('awakening', 0, true)
  context.currentTime = 5; music.sync('awakening', 5000, true)
  assert.equal(sources.length, 1)
  music.sync('awakening', 5000, false)
  assert.equal(sources[0].stopped, true)
  context.currentTime = 15; music.sync('awakening', 5000, true)
  assert.equal(sources[1].offset, 5)
  context.currentTime = 25.6; music.sync('seal', 0, true)
  assert.equal(sources.length, 2, 'natural scene transition does not restart the track')
  music.sync('seal', 0, false)
  context.currentTime = 27; music.sync('seal', 1400, true)
  assert.equal(sources[2].offset, 17)
  music.sync('farewell', 0, true)
  assert.equal(sources[2].stopped, true)
  music.dispose()
})

test('skipping seeks to the seal; a stalled frame is corrected instead of drifting', async () => {
  const { music, context, sources } = setup()
  music.sync('awakening', 0, true); await flush(); music.sync('awakening', 0, true)
  context.currentTime = 2; music.sync('seal', 0, true)
  assert.equal(sources[0].stopped, true)
  assert.equal(sources[1].offset, 15.6)
  context.currentTime = 4; music.sync('seal', 500, true)
  assert.equal(sources[2].offset, 16.1)
  music.dispose()
})

test('pending decode cannot start playback after hiding or disposal', async () => {
  let ready
  const { music, sources } = setup(() => new Promise(resolve => { ready = resolve }))
  music.sync('awakening', 0, true)
  music.sync('awakening', 100, false)
  ready({ duration: 24.8 }); await flush()
  music.sync('awakening', 100, false)
  assert.equal(sources.length, 0)
  music.dispose(); music.sync('awakening', 100, true)
  assert.equal(sources.length, 0)
})
