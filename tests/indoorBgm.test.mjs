import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { INDOOR_BGM, INDOOR_SCORES } from '../src/indoorBgm.ts'
import kpalBattleBgm from '../src/kpalBgm.ts'
import oniBattleBgm from '../src/oniBgm.ts'
import preBossBattleBgm from '../src/preBossBgm.ts'
import magicBattleBgm from '../src/magicBgm.ts'
import { pastBattleBgm } from '../src/pastBgm.ts'
import councilChaseBgm from '../src/councilChaseBgm.ts'
import dragonBattleBgm from '../src/dragonBgm.ts'
import pastSmokeBgm from '../src/pastSmokeBgm.ts'
import utsuroBattleBgm from '../src/utsuroBgm.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const rooms = [...app.matchAll(/\{ id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'stage'/g)]
  .map(([, id, map]) => ({ id, map }))
const source = app.slice(app.indexOf('const BPM ='), app.indexOf('interface FestivalAudio'))
const { styles, pools, overrides } = runInNewContext(stripTypeScriptTypes(source) + '\n;({ styles: BATTLE_STYLES, pools: BATTLE_STYLE_POOLS, overrides: ROOM_BGM })', {
  INDOOR_BGM, kpalBattleBgm, oniBattleBgm, preBossBattleBgm, magicBattleBgm, pastBattleBgm, councilChaseBgm, dragonBattleBgm,
  pastSmokeBgm, utsuroBattleBgm, utsuroSecondMusicUrl: '/assets/utsuro-second-overload.m4a',
})
const hashId = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) }
const indexFor = room => overrides[room.id] ?? pools[room.map][hashId(room.id) % pools[room.map].length]

test('室内25戦闘の実際の割り当てに漏れ・曲の重複がない', () => {
  const indoor = rooms.filter(r => r.map !== 'outdoor' && !['MAGIC', 'KPAL-INDOOR'].includes(r.id))
  assert.equal(indoor.length, 25)
  assert.deepEqual(INDOOR_BGM.map(e => e.roomId).sort(), indoor.map(r => r.id).sort())
  const songs = indoor.map(r => styles[indexFor(r)])
  assert.ok(songs.every(Boolean))
  assert.equal(new Set(songs).size, 25)
  assert.equal(new Set(songs.map(s => s.name)).size, 25)
  assert.equal(new Set(songs.map(s => JSON.stringify([s.sections, s.seq]))).size, 25)
  assert.notEqual(overrides.DRIVING, overrides['YANASE-LOBBY'])
  INDOOR_BGM.forEach((entry, i) => assert.equal(overrides[entry.roomId], 12 + i, entry.roomId))
})

test('屋外・一覧限定企画・イベント・既存の専用曲は従来の割り当てを保つ', () => {
  const previous = { B2: 10, C4: 9, A10: 7, A4: 3, A6: 3, A9: 2 }
  const extra = app.split('const ADDITIONAL_EXHIBITIONS:')[1].split('\n]\n')[0]
  const outdoor = [...rooms.filter(r => r.map === 'outdoor'), ...[...extra.matchAll(/id:\s*'([^']+)'/g)].map(([, id]) => ({ id, map: 'outdoor' }))]
  for (const room of outdoor) {
    assert.equal(indexFor(room), previous[room.id] ?? hashId(room.id) % 4, room.id)
  }
  assert.equal(styles[9], kpalBattleBgm)
  assert.equal(styles[10], oniBattleBgm)
  assert.equal(styles[11], preBossBattleBgm)
  assert.equal(styles[7].name, 'モンスターバトル')
  assert.equal(styles[overrides.MAGIC], magicBattleBgm)
  assert.equal(overrides['KPAL-INDOOR'], undefined)
})

test('魔法学園を含む26曲は専用曲で、魔法学園は導入からサビ・間奏・最終サビへ72秒でループする', () => {
  const allIndoor = rooms.filter(r => r.map !== 'outdoor' && r.id !== 'KPAL-INDOOR')
  assert.equal(allIndoor.length, 26)
  assert.equal(new Set(allIndoor.map(r => styles[indexFor(r)])).size, 26)
  assert.equal(magicBattleBgm.name, '星降る魔法劇場')
  assert.equal(magicBattleBgm.seq.length * 8 * 60 / 140, 72)
  assert.equal(magicBattleBgm.restartOnEntry, true)
  assert.equal(magicBattleBgm.mapMelodyGain, 0)
  assert.ok(magicBattleBgm.seq.every(i => magicBattleBgm.sections[i]))
  assert.equal(magicBattleBgm.seq[7], 6) // main chorus at 24 seconds
  assert.equal(magicBattleBgm.seq[14], 13) // final chorus at 48 seconds
  for (const section of magicBattleBgm.sections) {
    for (const field of ['bass', 'lead', 'leadDurations', 'drums', 'pad', 'arp', 'riff', 'chipArp']) {
      if (!section[field]) continue
      assert.equal(section[field].length, 32, field)
      assert.ok(section[field].every(n => Number.isFinite(n) && n >= 0), field)
    }
    assert.ok([16, 32].includes(section.snare.length))
    section.lead.forEach((note, i) => {
      if (note) assert.ok(section.leadDurations[i] > 0 && section.leadDurations[i] <= 32 - i)
    })
  }
})

test('全室内曲に独自の主題・サビがあり、再生可能な譜面とループを持つ', () => {
  assert.equal(new Set(INDOOR_SCORES.map(s => s.verse.join('|'))).size, 25)
  assert.equal(new Set(INDOOR_SCORES.map(s => s.chorus.join('|'))).size, 25)
  for (const { roomId, style } of INDOOR_BGM) {
    assert.equal(style.restartOnEntry, true, roomId)
    assert.equal(style.mapMelodyGain, 0, roomId)
    assert.ok(style.seq.length >= 15 && style.seq.every(i => style.sections[i]), roomId)
    for (const section of style.sections) {
      for (const field of ['bass', 'lead', 'leadDurations', 'drums', 'snare', 'pad', 'arp', 'riff', 'taiko', 'chipArp']) {
        if (!section[field]) continue
        assert.equal(section[field].length, 32, roomId)
        assert.ok(section[field].every(n => Number.isFinite(n) && n >= 0), roomId)
      }
      assert.ok(section.drums.every(n => [0, 1, 2].includes(n)), roomId)
    }
  }
})
