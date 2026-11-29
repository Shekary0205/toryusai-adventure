import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PRESENT_MEMORY, UTSURO_BGM_VERSIONS } from '../src/utsuroBgm.ts'

test('ウツロ3案は異なる主題・曲構成と、専用シンセの有効なループ譜面を持つ', () => {
  assert.equal(UTSURO_BGM_VERSIONS.length, 3)
  assert.equal(new Set(UTSURO_BGM_VERSIONS.map(v => JSON.stringify(v.style.sections[2].lead))).size, 3)
  assert.equal(new Set(UTSURO_BGM_VERSIONS.map(v => v.style.seq.length)).size, 3)
  for (const { style, chorus, quiet, final, memory } of UTSURO_BGM_VERSIONS) {
    assert.equal(style.restartOnEntry, true)
    assert.equal(style.replaceBase, true)
    assert.equal(style.mapMelodyGain, 0)
    for (const span of [chorus, quiet, final, memory]) {
      assert.ok(span[0] >= 0 && span[0] < span[1] && span[1] <= style.seq.length)
    }
    for (const index of style.seq) {
      const section = style.sections[index]
      assert.ok(section && section.bossSynth)
      for (const voice of ['lead', 'leadDurations', 'bass', 'drums', 'snare', 'power', 'arp', 'pad', 'riff', 'chipArp']) {
        if (!section[voice]) continue
        assert.equal(section[voice].length, 32, `${style.name}: ${index}: ${voice}`)
        assert.ok(section[voice].every(n => Number.isFinite(n) && n >= 0))
      }
      section.lead.forEach((n, i) => {
        if (n) assert.ok(section.leadDurations[i] > 0 && section.leadDurations[i] <= 32 - i)
      })
    }
    const climax = style.sections[style.seq[final[0]]], hush = style.sections[style.seq[quiet[0]]]
    assert.ok(climax.leadVol > hush.leadVol * 2)
    assert.ok(climax.powerVol > hush.powerVol * 3)
    assert.ok(climax.drums.filter(Boolean).length > hush.drums.filter(Boolean).length)
    assert.ok(climax.riff.some(Boolean))
  }
})

test('3案とも現代の実際の基本BGMを、その音程とリズムを保って引用する', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
  const source = app.match(/const LEAD_PATTERN = (\[[\s\S]*?\n\])/)[1]
  const original = JSON.parse(source.replace(/,\s*\]/, ']'))
  assert.deepEqual(PRESENT_MEMORY, original)
  const notes = original.filter(Boolean)
  for (const { style, memory: [start, end] } of UTSURO_BGM_VERSIONS) {
    const sections = style.seq.slice(start, end).map(i => style.sections[i])
    const heard = sections.flatMap(s => s.lead.filter(Boolean)).slice(0, notes.length)
    assert.deepEqual(heard, notes.map(n => n * 2), style.name)
    assert.ok(sections.every(s => s.leadVol >= .26), 'The reprise must be a foreground chorus')
  }
})
