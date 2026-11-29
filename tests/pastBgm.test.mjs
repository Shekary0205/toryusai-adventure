import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { pastMapBgm, pastBattleBgm } from '../src/pastBgm.ts'
import pastSmokeBgm from '../src/pastSmokeBgm.ts'
import utsuroBattleBgm from '../src/utsuroBgm.ts'
import { UTSURO_BATTLE_ID } from '../src/utsuroBattleRules.ts'
import { INDOOR_BGM } from '../src/indoorBgm.ts'
import kpalBattleBgm from '../src/kpalBgm.ts'
import oniBattleBgm from '../src/oniBgm.ts'
import preBossBattleBgm from '../src/preBossBgm.ts'
import magicBattleBgm from '../src/magicBgm.ts'
import councilChaseBgm from '../src/councilChaseBgm.ts'
import dragonBattleBgm from '../src/dragonBgm.ts'
import { PAST_STOPS } from '../src/pastStoryProgress.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const definitions = app.slice(app.indexOf('const BPM ='), app.indexOf('interface FestivalAudio'))
const selection = 'const styleIdx = battleStyleFor(room)'
const scope = { pastMapBgm, pastBattleBgm, pastSmokeBgm, INDOOR_BGM, kpalBattleBgm, oniBattleBgm, preBossBattleBgm, magicBattleBgm, councilChaseBgm, dragonBattleBgm, utsuroBattleBgm, UTSURO_BATTLE_ID, utsuroSecondMusicUrl: 'second-form-test.m4a' }

test('過去編の5通常戦闘は探索曲の編曲、鬼と大行列ドラゴンは専用曲を使う', () => {
  for (const room of PAST_STOPS) {
    const selected = runInNewContext(stripTypeScriptTypes(definitions + '\n' + selection + '\n;BATTLE_STYLES[styleIdx]'), {
      ...scope, room, isPastBattle: true, isOni: room.id === 'PAST-ONI', h: 0,
    })
    assert.equal(selected, room.id === 'PAST-ONI' ? oniBattleBgm : room.id === 'PAST-DRAGON' ? dragonBattleBgm : pastBattleBgm, room.id)
  }
  assert.equal(pastBattleBgm.replaceBase, false)
  assert.notEqual(pastBattleBgm.restartOnEntry, true)
  assert.strictEqual(pastBattleBgm.seq, pastMapBgm.seq)
})

test('大行列ドラゴンの専用曲は新しいシンセ音色と、52小節の緩急・転調を持つ', () => {
  const song = dragonBattleBgm
  assert.equal(song.seq.length * 2, 52)
  assert.equal(song.restartOnEntry, true)
  assert.equal(song.replaceBase, true)
  assert.equal(song.mapMelodyGain, 0)
  for (const index of song.seq) {
    const section = song.sections[index]
    assert.ok(section)
    assert.equal(section.bossSynth, true)
    for (const voice of ['bass', 'lead', 'leadDurations', 'arp', 'power', 'riff', 'drums', 'chipArp', 'snare']) {
      if (!section[voice]) continue
      assert.equal(section[voice].length, 32, `${index}: ${voice}`)
      assert.ok(section[voice].every(n => Number.isFinite(n) && n >= 0))
    }
    section.lead.forEach((note, i) => {
      if (note) assert.ok(section.leadDurations[i] > 0 && section.leadDurations[i] <= 32 - i)
    })
  }
  assert.equal(song.sections[12].drums.filter(Boolean).length, 1)
  assert.equal(song.sections[12].snare.filter(Boolean).length, 1)
  assert.ok(song.sections[8].drums.filter(Boolean).length > song.sections[12].drums.filter(Boolean).length)
  const original = song.sections[8], lifted = song.sections[16]
  for (const voice of ['lead', 'bass', 'power', 'arp', 'chipArp']) {
    original[voice].forEach((note, i) => assert.ok(Math.abs(lifted[voice][i] - note * 2 ** (1 / 12)) < .001))
  }
  assert.ok(song.sections[20].riff.some(Boolean))
})

test('24小節の過去テーマと戦闘伴奏の和声・ループが一致する', () => {
  assert.equal(pastMapBgm.seq.length, 12)
  assert.equal(pastMapBgm.sections.length, pastBattleBgm.sections.length)
  for (let i = 0; i < pastMapBgm.sections.length; i++) {
    const base = pastMapBgm.sections[i], battle = pastBattleBgm.sections[i]
    assert.equal(base.bass[0], battle.bass[0])
    assert.equal(base.bass[16], battle.bass[16])
    for (const part of [base, battle]) {
      for (const field of ['bass', 'lead', 'leadDurations', 'pad', 'arp', 'drums', 'riff', 'chipArp']) {
        if (!part[field]) continue
        assert.equal(part[field].length, 32, field)
        assert.ok(part[field].every(n => Number.isFinite(n) && n >= 0), field)
      }
      assert.ok([16, 32].includes(part.snare.length))
    }
    base.lead.forEach((n, step) => {
      if (n) assert.ok(base.leadDurations[step] > 0 && base.leadDurations[step] <= 32 - step)
    })
    assert.ok(battle.riff.some(Boolean))
    assert.ok(battle.drums.some(n => n === 2))
  }
})

test('黒煙の編曲は過去マップの全12区間に同期し、低音と余韻を重ねて出入りできる', () => {
  assert.equal(pastSmokeBgm.syncToMap, true)
  assert.equal(pastBattleBgm.syncToMap, true)
  assert.notEqual(pastSmokeBgm.restartOnEntry, true)
  assert.equal(pastSmokeBgm.replaceBase, false)
  assert.strictEqual(pastSmokeBgm.seq, pastMapBgm.seq)
  assert.ok(pastSmokeBgm.mapMelodyGain > 0 && pastSmokeBgm.mapMelodyGain < 1)
  assert.ok(pastSmokeBgm.fadeSeconds >= .3)
  for (let i = 0; i < 12; i++) {
    const base = pastMapBgm.sections[i], smoke = pastSmokeBgm.sections[i]
    assert.equal(smoke.bass[0], base.bass[0])
    assert.equal(smoke.bass[16], base.bass[16])
    assert.equal(smoke.smokeTexture, true)
    assert.ok(smoke.drums.some(Boolean) && smoke.riff.some(Boolean))
    for (const field of ['bass', 'lead', 'leadDurations', 'arp', 'pad', 'power', 'digital', 'drums', 'snare', 'riff']) {
      assert.equal(smoke[field].length, 32)
      assert.ok(smoke[field].every(n => Number.isFinite(n) && n >= 0))
    }
    smoke.lead.forEach((note, step) => {
      if (note) {
        assert.equal(note * 2, base.lead[step])
        assert.ok(smoke.leadDurations[step] > 0)
      }
    })
  }
  assert.ok(pastSmokeBgm.sections[4].bassVol > pastSmokeBgm.sections[10].bassVol)
})
