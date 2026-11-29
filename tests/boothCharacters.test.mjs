import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BOOTH_CHARACTERS, BOOTH_CHARACTER_ALIASES } from '../src/boothCharacters.ts'
import { boothDialogueFor, withEllieDialogue } from '../src/boothCharacterLines.ts'
import { lockReasons, NORMAL_UNLOCK_WAVES, readProgress, stampCounts } from '../src/storyProgress.ts'
import { STORY_DIALOGUES } from '../src/storyContent.ts'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const roomBlock = app.split('const ROOMS: Room[] = [')[1].split('\n]\n')[0]
const rooms = [...roomBlock.matchAll(/id:\s*'([^']+)',\s*map:\s*'([^']+)',\s*role:\s*'([^']+)'/g)]
  .map(([, id, map, role]) => ({ id, map, role }))
const extraBlock = app.split('const ADDITIONAL_EXHIBITIONS:')[1].split('\n]\n')[0]
const extra = [...extraBlock.matchAll(/id:\s*'([^']+)'/g)].map(([, id]) => ({ id, role: 'stage', map: 'outdoor', listOnly: true }))
const all = [...rooms, ...extra]

test('全出展の戦闘に実在する専用PNGがあり、共通の絵文字敵を残さない', () => {
  const configured = app.split('const ROOM_ENEMY:')[1].split('\n}\n')[0]
  const builtIn = new Map([...configured.matchAll(/^\s*(?:'([^']+)'|(\w+)):\s*\{[^\n]*?\bimg:\s*(\w+)/gm)]
    .map(([, quotedId, id, image]) => [quotedId ?? id, image]))
  const imports = new Map([...app.matchAll(/import (\w+) from '([^']+\.png)'/g)]
    .map(([, variable, path]) => [variable, path]))
  const stages = all.filter(room => room.role === 'stage')
  assert.equal(stages.length, 52)
  for (const room of stages) {
    const target = BOOTH_CHARACTER_ALIASES[room.id] ?? room.id
    const generated = BOOTH_CHARACTERS[target]
    const file = generated ? `./assets/enemies/${generated.imageFile}` : imports.get(builtIn.get(target))
    assert.ok(file, `${room.id}: 専用画像が未設定`)
    const png = readFileSync(new URL(`../src/${file}`, import.meta.url))
    assert.equal(png.subarray(1, 4).toString(), 'PNG', room.id)
  }
})

test('生成した44種類すべてに出展・実画像・登場会話・勝利会話が対応する', () => {
  assert.equal(Object.keys(BOOTH_CHARACTERS).length, 44)
  for (const [id, character] of Object.entries(BOOTH_CHARACTERS)) {
    assert.ok(all.some(r => r.id === id && r.role === 'stage'), id)
    const png = readFileSync(new URL(`../src/assets/enemies/${character.imageFile}`, import.meta.url))
    assert.equal(png.subarray(1, 4).toString(), 'PNG', id)
    const lines = boothDialogueFor(id)
    assert.equal(lines.intro.length, 3, id)
    assert.equal(lines.victory.length, 2, id)
    assert.ok(lines.intro[0].text.includes(character.name), id)
    assert.ok(lines.victory.some(line => line.text.includes('スタンプ')), id)
    assert.ok([...lines.intro, ...lines.victory].every(line => line.text.length > 0 && line.text.length <= 120), id)
  }
})

test('教習所の2会場は同じキャラ・会話を使い、既存キャラの設定を上書きしない', () => {
  assert.equal(BOOTH_CHARACTER_ALIASES['YANASE-LOBBY'], 'DRIVING')
  assert.deepEqual(boothDialogueFor('YANASE-LOBBY'), boothDialogueFor('DRIVING'))
  for (const id of ['A6', 'A8', 'A10', 'B2', 'C4', 'KPAL-INDOOR']) {
    assert.equal(BOOTH_CHARACTERS[id], undefined, id)
    if (id !== 'A8') assert.equal(boothDialogueFor(id), undefined, id)
  }
})

test('アメリカンボーイはすけっと未加入でも名乗りと挑戦の会話を表示する', () => {
  for (const joined of [false, true]) {
    const dialogue = boothDialogueFor('A8', joined)
    assert.ok(dialogue.intro.length >= 3)
    assert.equal(dialogue.intro[0].speaker, 'enemy')
    assert.match(dialogue.intro[0].text, /アメリカンボーイ/)
    assert.match(dialogue.intro.at(-1).text, /腕だめし/)
    assert.equal(dialogue.intro.some(line => line.speaker === 'suketto'), joined)
    if (!joined) assert.ok(dialogue.intro.every(line => !line.text.includes('すけっと')))
    assert.ok(dialogue.victory.some(line => line.text.includes('スタンプ')))
  }
})

test('一覧限定6企画は学友会の後に解放し、物語の必要スタンプ数を水増ししない', () => {
  assert.equal(extra.length, 6)
  const before = new Set(['A6'])
  const after = new Set(['A6', 'A10', 'C4', 'B2'])
  for (const room of extra) {
    assert.ok(lockReasons(room, all, before).length, room.id)
    assert.deepEqual(lockReasons(room, all, after), [], room.id)
  }
  const counts = stampCounts(all, after)
  extra.forEach(r => after.add(r.id))
  assert.deepEqual(stampCounts(all, after), counts)
  const saved = readProgress(JSON.stringify({ cleared: [...after], stars: { MUSIC: 3 } }), all)
  assert.ok(saved.cleared.includes('MUSIC'))
  assert.equal(saved.stars.MUSIC, 3)
})

test('もりプロ以後の全ブースで、加入したすけっとが登場時と勝利後に話す', () => {
  const laterOutdoor = new Set(['C4', 'B2', ...NORMAL_UNLOCK_WAVES.filter(w => w.counter === 'normal' && w.at > 4).flatMap(w => w.ids)])
  const laterBooths = all.filter(r => r.role === 'stage' && (r.map !== 'outdoor' || r.listOnly || laterOutdoor.has(r.id)))
  for (const room of laterBooths) {
    if (room.id === 'MAGIC' || room.id === 'KPAL-INDOOR') {
      assert.ok(STORY_DIALOGUES[room.id].some(line => line.speaker === 'suketto'), room.id)
      continue
    }
    const dialogue = boothDialogueFor(room.id, true)
    assert.ok(dialogue, room.id)
    for (const scene of ['intro', 'victory']) {
      assert.ok(dialogue[scene].some(line => line.speaker === 'suketto'), `${room.id} ${scene}`)
      assert.ok(dialogue[scene].some(line => line.speaker === (room.id === 'RYU-STORE' ? 'enemy' : 'ryu')), `${room.id} ${scene}`)
      assert.ok(dialogue[scene].every(line => line.text.length > 0 && line.text.length <= 120), room.id)
    }
  }
  assert.deepEqual(boothDialogueFor('YANASE-LOBBY', true), boothDialogueFor('DRIVING', true))
})

test('すけっと未加入では登場せず、序盤のブースともりプロ自身の会話を変えない', () => {
  for (const room of all) {
    const dialogue = boothDialogueFor(room.id, false)
    assert.ok(!dialogue || [...dialogue.intro, ...dialogue.victory].every(line => line.speaker !== 'suketto'), room.id)
  }
  for (const id of ['A2', 'A3', 'A4', 'A6', 'A7', 'A10', 'C1', 'C2', 'C3']) {
    assert.deepEqual(boothDialogueFor(id, true), boothDialogueFor(id, false), id)
  }
})

test('エリーちゃんの神通力の台詞を括弧で区別し、学友会にもすけっとが参加する', () => {
  const ellie = boothDialogueFor('C4', true)
  const lines = [...ellie.intro, ...ellie.victory]
  assert.ok(lines.filter(line => line.speaker === 'ellie').length >= 2)
  assert.ok(lines.every(line => line.speaker !== 'enemy'))
  const scenes = [...Object.values(STORY_DIALOGUES), lines]
  for (const room of all.filter(room => room.role === 'stage')) {
    const base = boothDialogueFor(room.id, true) ?? { victory: [{ speaker: 'enemy', text: 'スタンプをどうぞ。' }] }
    const dialogue = withEllieDialogue(room.id, base, true)
    scenes.push([...(dialogue.intro ?? []), ...dialogue.victory])
  }
  for (const line of scenes.flat().filter(line => line.speaker === 'ellie')) {
    assert.ok(line.text.startsWith('（') && line.text.endsWith('）'), line.text)
    assert.ok(line.text.length <= 120, line.text)
  }
  assert.ok(STORY_DIALOGUES.B2.some(line => line.speaker === 'suketto'))
})


test('ストアではりゅうりゅうくんが敵側で話し、一時離脱と復帰を伝える', () => {
  for (const joined of [false, true]) {
    const dialogue = withEllieDialogue('RYU-STORE', boothDialogueFor('RYU-STORE', joined), joined)
    assert.ok([...dialogue.intro, ...dialogue.victory].every(line => line.speaker !== 'ryu'))
    assert.ok(dialogue.intro.some(line => line.speaker === 'enemy' && line.text.includes('仲間の列を離れて')))
    assert.ok(dialogue.victory.some(line => line.speaker === 'enemy' && line.text.includes('仲間に戻る')))
  }
})
