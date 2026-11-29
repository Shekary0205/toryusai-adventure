import test from 'node:test'
import assert from 'node:assert/strict'
import late, { originalPreBossBattleBgm as original, PRE_BOSS_LATE_CUES as cues } from '../src/preBossBgm.ts'
import { pastMapBgm } from '../src/pastBgm.ts'

test('過去終盤版は原曲の主題を保って半音上げ、56小節の新音源アレンジになる', () => {
  assert.equal(late.seq.length, 28)
  assert.equal(late.seq.length * 8 * 60 / 140, 96)
  assert.equal(original.seq.length, 24)
  original.sections[0].lead.forEach((n, i) => assert.ok(Math.abs(late.sections[0].lead[i] - n * 2 ** (1 / 12)) < .001))
  assert.equal(late.mapMelodyGain, 0)
  assert.equal(late.restartOnEntry, true)
  for (const index of late.seq) {
    const section = late.sections[index]
    assert.equal(section.bossSynth, true)
    for (const voice of ['lead', 'leadDurations', 'bass', 'drums', 'snare', 'power', 'pad', 'arp', 'riff', 'chipArp']) {
      if (!section[voice]) continue
      assert.ok(voice === 'snare' ? [16, 32].includes(section[voice].length) : section[voice].length === 32)
      assert.ok(section[voice].every(n => Number.isFinite(n) && n >= 0))
    }
    section.lead.forEach((n, i) => { if (n) assert.ok(section.leadDurations[i] > 0 && section.leadDurations[i] <= 32 - i) })
  }
})

test('紫祭の旋律が間奏で静かに現れ、最終サビでオクターブ上に広がる', () => {
  for (const [offset, mapIndex] of [[0, 0], [1, 3]]) {
    const quiet = late.sections[cues.memory[0] + offset]
    const full = late.sections[cues.memoryFinal[0] + offset]
    assert.deepEqual(quiet.lead, pastMapBgm.sections[mapIndex].lead)
    assert.deepEqual(full.lead, quiet.lead.map(n => n * 2))
    assert.ok(full.leadVol > quiet.leadVol * 2)
    assert.ok(full.powerVol > quiet.powerVol * 3)
    assert.ok(full.drums.filter(Boolean).length > quiet.drums.filter(Boolean).length)
    assert.ok(full.riff.some(Boolean))
  }
})
