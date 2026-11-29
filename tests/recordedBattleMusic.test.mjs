import test from 'node:test'
import assert from 'node:assert/strict'
import createRecordedBattleMusic from '../src/recordedBattleMusic.ts'

function fixture() {
  const sources = []
  let resolveDecode
  const ctx = {
    currentTime: 10, state: 'running',
    decodeAudioData: () => new Promise(resolve => { resolveDecode = resolve }),
    createBufferSource: () => {
      const source = { connect() {}, disconnect() {}, start(t) { this.started = t }, stop() { this.stopped = true } }
      sources.push(source)
      return source
    },
  }
  return { ctx, sources, decode: () => resolveDecode({ duration: 106.6666667 }), player: createRecordedBattleMusic(ctx, {}) }
}
const tick = () => new Promise(resolve => setImmediate(resolve))

test('recording loops at original length, uses its own tempo, and is not restarted by mute/resume sync', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }))
  const f = fixture()
  f.player.setTrack('second.m4a', 180)
  await tick(); f.decode(); await tick()
  assert.equal(f.sources.length, 1)
  assert.equal(f.sources[0].loop, true)
  assert.equal(f.sources[0].loopEnd, 106.6666667)
  f.ctx.currentTime = 12.03
  assert.ok(Math.abs(f.player.beat() - 6) < 1e-8)
  f.player.setTrack('second.m4a', 180)
  assert.equal(f.sources.length, 1)
  f.player.setTrack(undefined)
  assert.equal(f.sources[0].stopped, true)
  assert.equal(f.player.beat(), null)
  f.player.setTrack('second.m4a', 180)
  await tick()
  assert.equal(f.sources.length, 2)
  assert.ok(Math.abs(f.player.beat()) < 1e-8)
})

test('leaving the battle while audio decodes cannot start stale music', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }))
  const f = fixture()
  f.player.setTrack('second.m4a', 180)
  await tick()
  f.player.stop()
  f.decode(); await tick()
  assert.equal(f.sources.length, 0)
  assert.equal(f.player.beat(), null)
})
