import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import secretBossBgm, { SECRET_BOSS_BPM, SECRET_BOSS_CUES } from '../src/secretBossBgm.ts'

test('裏ボス曲は184 BPM・80小節の独立曲として、2種類の電子声と転調したサビを持つ', () => {
  assert.equal(SECRET_BOSS_BPM, 184)
  assert.equal(secretBossBgm.seq.length * 2, 80)
  assert.equal(secretBossBgm.restartOnEntry, true)
  assert.equal(secretBossBgm.replaceBase, true)
  assert.equal(secretBossBgm.mapMelodyGain, 0)
  const modes = new Set()
  for (const index of secretBossBgm.seq) {
    const section = secretBossBgm.sections[index]
    assert.ok(section?.bossSynth)
    for (const voice of ['bass', 'lead', 'leadDurations', 'digital', 'digitalDurations', 'power', 'drums', 'snare', 'arp', 'chipArp', 'pad', 'riff']) {
      if (!section[voice]) continue
      assert.equal(section[voice].length, 32, `${index}: ${voice}`)
      assert.ok(section[voice].every(n => Number.isFinite(n) && n >= 0), `${index}: ${voice}`)
    }
    for (const voice of ['lead', 'digital']) {
      const durations = section[`${voice}Durations`]
      if (durations) section[voice].forEach((n, i) => {
        if (n) assert.ok(durations[i] > 0 && durations[i] <= 32 - i, `${index}: ${voice}: ${i}`)
      })
    }
    if (section.digital?.some(Boolean)) modes.add(section.digitalMode ?? 'talk')
  }
  assert.deepEqual(modes, new Set(['talk', 'stutter']))
  const first = secretBossBgm.sections[SECRET_BOSS_CUES.chorus[0]]
  const final = secretBossBgm.sections[SECRET_BOSS_CUES.final[0]]
  for (const voice of ['lead', 'bass', 'power']) {
    first[voice].forEach((n, i) => assert.ok(Math.abs(final[voice][i] - n * 2 ** (1 / 12)) < .001))
  }
  assert.ok(final.riff.some(Boolean))
  const gap = secretBossBgm.sections[SECRET_BOSS_CUES.glitchBreak[0]]
  assert.ok(gap.digital.some(Boolean) && gap.lead.every(n => !n))
  assert.ok(gap.drums.filter(Boolean).length < first.drums.filter(Boolean).length)
})

test('今ある戦闘のテンポと割り当てを変更せず、電子声は既存のミュート対象バスで再生する', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
  assert.match(app, /const BPM = 140/)
  assert.ok(!app.slice(app.indexOf('const BATTLE_STYLES:'), app.indexOf('interface FestivalAudio')).includes('secretBossBgm'))
  assert.match(app, /createBossSynth\(ctx, battleBus, drumBus\)/)
  assert.match(app, /if \(digital && boss\) boss\.digital\(/)
})
