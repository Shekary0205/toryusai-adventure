import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRecoveryCode, parseRecoveryCode } from '../src/recoveryCode.ts'
import { readProgress } from '../src/storyProgress.ts'
import { developerProgress } from '../src/developerProgress.ts'
const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const rooms = [...source.matchAll(/id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'([^']+)'/g)]
  .map(([, id, map, role]) => ({ id, map, role }))

test('空・屋外・室内・過去編・エンディングを別ブラウザへ持ち運べる', () => {
  const samples = [{ cleared: [], stars: {} }, ...['A10', 'KPAL-INDOOR', 'MAGIC', 'past-entry', 'PAST-DRAGON'].map(developerProgress)]
  samples.push({ ...developerProgress('PAST-DRAGON'), endingSeen: true })
  for (const sample of samples) {
    const expected = readProgress(JSON.stringify(sample), rooms)
    assert.deepEqual(parseRecoveryCode(createRecoveryCode(expected), rooms), expected)
  }
})
test('コピー時の改行・空白を許容し、クリア順序・星を維持する', () => {
  const progress = { cleared: ['A6', 'A10', 'C4', 'B2', 'CAT', 'KPAL-INDOOR', 'POLA'], stars: { A6: 3, CAT: 2 } }
  const code = createRecoveryCode(progress)
  assert.deepEqual(parseRecoveryCode(' \n' + code.match(/.{1,40}/g).join('\n') + ' ', rooms), progress)
})
test('欠落・書き換え・別バージョン・巨大入力・未知の出展を拒否する', () => {
  const code = createRecoveryCode({ cleared: ['A6'], stars: { A6: 3 } })
  for (const broken of ['', code.slice(0, -1), code.replace('RYU1', 'RYU2'), code.replace('.', '.A'), 'x'.repeat(32001), createRecoveryCode({ cleared: ['unknown'], stars: {} })]) {
    assert.throws(() => parseRecoveryCode(broken, rooms))
  }
})

test('表示中の会場・仲間・編成をコードから引き継ぐ', () => {
  const progress = readProgress(JSON.stringify({
    ...developerProgress('KPAL-INDOOR'), activeMap: 'indoor2',
    recruited: ['A2'], formation: ['ryu', 'A2', 'C4'], formationTutorialSeen: true,
  }), rooms)
  const restored = parseRecoveryCode(createRecoveryCode(progress), rooms)
  assert.deepEqual(restored, progress)
  assert.equal(restored.activeMap, 'indoor2')
  assert.deepEqual(restored.recruited, ['A2'])
  assert.deepEqual(restored.formation, ['ryu', 'A2', 'C4'])
})

test('未解放・未知の会場は復元せず、古いコードも読み込める', () => {
  for (const activeMap of ['indoor2', 'unknown']) {
    const restored = parseRecoveryCode(createRecoveryCode({ cleared: ['A6'], stars: { A6: 3 }, activeMap }), rooms)
    assert.equal(restored.activeMap, undefined)
    assert.deepEqual(restored.cleared, ['A6'])
  }
  const legacy = { cleared: ['A6'], stars: { A6: 3 } }
  assert.deepEqual(parseRecoveryCode(createRecoveryCode(legacy), rooms), legacy)
})
