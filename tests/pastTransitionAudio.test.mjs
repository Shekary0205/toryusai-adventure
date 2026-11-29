import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { pastMapBgm, pastBattleBgm } from '../src/pastBgm.ts'
import { INDOOR_BGM } from '../src/indoorBgm.ts'
import kpalBattleBgm from '../src/kpalBgm.ts'
import oniBattleBgm from '../src/oniBgm.ts'
import preBossBattleBgm from '../src/preBossBgm.ts'
import magicBattleBgm from '../src/magicBgm.ts'
import councilChaseBgm from '../src/councilChaseBgm.ts'
import dragonBattleBgm from '../src/dragonBgm.ts'
import createPastCorruptionAudio from '../src/pastCorruptionAudio.ts'
import createBossSynth from '../src/bossSynth.ts'
import { PAST_DEPARTMENTS, pastCorruptionLevel } from '../src/pastStoryProgress.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const engine = stripTypeScriptTypes(app.slice(app.indexOf('const BPM ='), app.indexOf('function hashId(')))

function audioHarness(initialTheme = 'present', savedLevel = 0) {
  const nodes = []
  const ctx = { currentTime: 10, sampleRate: 8000, state: 'running', destination: {} }
  const param = () => ({
    value: 1, events: [],
    cancelScheduledValues(time) { this.events = this.events.filter(event => event.time < time) },
    setValueAtTime(value, time) { this.events.push({ type: 'set', value, time }) },
    linearRampToValueAtTime(value, time) { this.events.push({ type: 'linear', value, time }) },
    exponentialRampToValueAtTime() {},
    setTargetAtTime(value, time, constant) { this.events.push({ type: 'target', value, time, constant }) },
  })
  const node = (kind) => {
    const n = { kind, connections: [], gain: param(), frequency: param(), playbackRate: param(), Q: param(), detune: param(), pan: param(), delayTime: param(),
      connect(to) { this.connections.push(to) }, disconnect() { this.connections = [] }, start(t) { this.started = true; this.startTime = t }, stop() {}, setPeriodicWave() {} }
    nodes.push(n)
    return n
  }
  Object.assign(ctx, {
    createGain: () => node('gain'), createWaveShaper: () => node('shaper'),
    createOscillator: () => node('oscillator'), createBufferSource: () => node('buffer'),
    createBiquadFilter: () => node('filter'), createPeriodicWave: () => ({}),
    createStereoPanner: () => node('panner'), createDelay: () => node('delay'),
    createBuffer: (_, length, rate) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) }),
  })
  let tick
  const audio = runInNewContext(engine + '\n;setPastMusicCorruption(savedLevel);startFestivalAudio(initialTheme)', {
    initialTheme, savedLevel, createPastCorruptionAudio, createBossSynth,
    pastMapBgm, pastBattleBgm, INDOOR_BGM, kpalBattleBgm, oniBattleBgm, preBossBattleBgm, magicBattleBgm, councilChaseBgm, dragonBattleBgm,
    window: { AudioContext: function () { return ctx }, setInterval(fn) { tick = fn } },
    fetch: () => Promise.reject(new Error('Samples unavailable in unit test')),
    taikoDonHardUrl: '', taikoDonSoftUrl: '', taikoKaUrl: '',
  })
  const master = nodes.find(n => n.connections.includes(ctx.destination))
  const music = nodes.find(n => n.kind === 'shaper').connections[0]
  const leadBus = nodes.filter(n => n.kind === 'gain')[3]
  return { audio, ctx, nodes, master, music, leadBus, tick: () => tick() }
}

test('年号の巻き戻しに合わせ、開始を待ってから無音までフェードする', () => {
  const { audio, music } = audioHarness()
  audio.fadeBgm(0, 3700, 500)
  assert.deepEqual(music.gain.events, [
    { type: 'set', value: 1, time: 10 },
    { type: 'set', value: 1, time: 10.5 },
    { type: 'linear', value: 0, time: 14.2 },
  ])
})

test('過去マップのフェードインでミュート設定や音量を上書きしない', () => {
  const { audio, ctx, music, master } = audioHarness()
  audio.setMuted(true)
  music.gain.value = 0
  ctx.currentTime = 16.7
  audio.setMapTheme('past')
  audio.setIntensity('map')
  audio.fadeBgm(1, 2400)
  assert.equal(audio.isMuted(), true)
  assert.equal(master.gain.value, 0)
  assert.equal(music.gain.events[0].value, 0)
  assert.equal(music.gain.events.at(-1).value, 1)
  assert.ok(Math.abs(music.gain.events.at(-1).time - 19.1) < 1e-9)
  audio.setMuted(false)
  assert.equal(master.gain.value, 0.4)
})

test('フェードを途中で切り替えても現在の音量から連続する', () => {
  const { audio, ctx, music } = audioHarness()
  audio.fadeBgm(0, 3700, 500)
  ctx.currentTime = 12.35
  music.gain.value = 0.5 // The Web Audio value halfway through the first ramp.
  audio.fadeBgm(1, 2400)
  assert.ok(!music.gain.events.some(event => event.type === 'linear' && event.value === 0))
  assert.equal(music.gain.events.find(event => event.time === 12.35).value, 0.5)
})

test('刻み音・太鼓を含む全BGMはフェード対象、効果音は独立している', () => {
  const { audio, ctx, nodes, music, tick } = audioHarness()
  ctx.currentTime += 1
  tick()
  const reaches = (node, target) => node === target || node.connections?.some(next => reaches(next, target))
  const musicSources = nodes.filter(node => node.started)
  assert.ok(musicSources.length > 0)
  assert.ok(musicSources.every(node => reaches(node, music)))
  const count = nodes.length
  audio.sfx('recruit')
  const effects = nodes.slice(count).filter(node => node.started)
  assert.ok(effects.length > 0)
  assert.ok(effects.every(node => !reaches(node, music)))
})

test('暗さの段階は3部門の初回クリア数のみ。順序・再戦・他ボスで増えない', () => {
  for (const order of [PAST_DEPARTMENTS, [...PAST_DEPARTMENTS].reverse(), [PAST_DEPARTMENTS[1], PAST_DEPARTMENTS[0], PAST_DEPARTMENTS[2]]]) {
    const cleared = ['PAST-GATE', 'PAST-HQ', 'PAST-ONI']
    assert.equal(pastCorruptionLevel({ cleared }), 0)
    order.forEach((id, index) => {
      cleared.push(id)
      assert.equal(pastCorruptionLevel({ cleared }), index + 1)
      assert.equal(pastCorruptionLevel({ cleared: [...cleared, id] }), index + 1)
    })
    assert.equal(pastCorruptionLevel({ cleared: [...cleared, 'PAST-DRAGON'] }), 3)
  }
})

test('保存段階を音声開始前から保持し、1音源ずつ1.8秒で増やす', () => {
  const fresh = audioHarness('past')
  assert.equal(fresh.nodes.filter(n => n.connections.includes(fresh.leadBus)).length, 0)
  for (const stage of [1, 2, 3]) {
    const h = audioHarness('past', stage)
    const output = h.nodes.find(n => n.connections.includes(h.leadBus))
    assert.ok(output)
    const stems = h.nodes.filter(n => n.connections.includes(output))
    assert.equal(stems.length, 3)
    assert.deepEqual(stems.map(n => n.gain.events.at(-1).value), [1, stage >= 2 ? 1 : 0, stage >= 3 ? 1 : 0])
    assert.ok(stems.every(n => n.gain.events.at(-1).constant === .45))
    h.audio.setPastCorruption(stage)
    assert.ok(stems.every(n => n.gain.events.length === 2), 'same-stage updates must not restart the fade')
  }
})

test('段階が増えても基本旋律の拍・位置を変えず、音源が累積する', () => {
  const normal = audioHarness('past'), dark = audioHarness('past')
  for (const h of [normal, dark]) { h.ctx.currentTime = 11.3; h.tick() }
  for (const stage of [1, 2, 3]) {
    dark.audio.setPastCorruption(stage)
    for (const h of [normal, dark]) { h.ctx.currentTime += 2; h.tick() }
  }
  const mapNotes = h => h.nodes.filter(n => n.kind === 'oscillator' && n.connections[0]?.frequency?.value === 1750)
    .map(n => [n.frequency.value, n.startTime])
  assert.deepEqual(mapNotes(dark), mapNotes(normal))
  assert.ok(dark.nodes.filter(n => n.kind === 'panner').length > 0, 'final stage adds the dragon’s stereo instrument')
  const output = dark.nodes.find(n => n.connections.includes(dark.leadBus)
    && dark.nodes.filter(source => source.connections.includes(n)).length === 3)
  const stems = dark.nodes.filter(n => n.connections.includes(output))
  assert.deepEqual(stems.map(n => n.gain.events.at(-1).value), [1, 1, 1])
})

test('通常戦闘は侵食音を保ち、ドラゴン・試聴・現代では退き、帰還で同じ段階へ戻る', () => {
  const h = audioHarness('past', 3)
  const output = h.nodes.find(n => n.connections.includes(h.leadBus))
  const active = () => output.gain.events.at(-1).value
  h.audio.setBattleStyle(37); h.audio.setIntensity('battle') // pastBattleBgm
  assert.equal(active(), 1)
  h.audio.setMuted(true)
  h.audio.setBattleStyle(39); h.audio.setIntensity('battle') // dragonBattleBgm
  assert.equal(active(), 0)
  assert.equal(output.gain.events.at(-1).constant, .045)
  h.audio.setIntensity('map')
  assert.equal(active(), 1)
  assert.equal(h.audio.isMuted(), true)
  h.audio.setMapTheme('present')
  assert.equal(active(), 0)
  h.audio.setMapTheme('past')
  assert.equal(active(), 1)
  h.audio.setPastCorruption(0)
  assert.ok(h.nodes.filter(n => n.connections.includes(output)).every(n => n.gain.events.at(-1).value === 0))
})
