import test from 'node:test'
import assert from 'node:assert/strict'
import { createRecoveryCode } from '../src/recoveryCode.ts'
import { issueShortRecoveryCode, resolveRecoveryCode, normalizeShortCode } from '../src/shortRecoveryCode.ts'
import { createSaveHandler, randomSaveCode, validBackup } from '../supabase/functions/toryusai-save-code/handler.ts'
const progress = { cleared: ['A6'], stars: { A6: 3 }, activeMap: 'outdoor' }
const rooms = [{ id: 'A6', map: 'outdoor', role: 'stage' }]
const backup = createRecoveryCode(progress)
const connection = { url: 'https://save.example.test', apiKey: 'public-test-key' }
const store = () => {
  const data = new Map()
  return { data, allow: async () => true, read: async code => data.get(code) ?? null,
    create: async (code, value) => { if (data.has(code)) return false; data.set(code, value); return true } }
}
const request = (body, key = connection.apiKey) => new Request(connection.url, {
  method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: JSON.stringify(body),
})
const handler = (saved, generate) => createSaveHandler({store: saved, publicKeys: [connection.apiKey], actor: async () => 'test', generate})

test('6桁の発行・別端末からの復元・先頭ゼロ・全角入力', async t => {
  const saved = store(), handle = handler(saved, () => '001234')
  t.mock.method(globalThis, 'fetch', async (url, options) => handle(new Request(url, options)))
  const code = await issueShortRecoveryCode(progress, connection)
  assert.equal(code, '001234')
  assert.deepEqual(await resolveRecoveryCode('００１-２３４', rooms, connection), progress)
  assert.equal(normalizeShortCode(' ００１ ２３４\n'), '001234')
})

test('古い長いコードは通信なしでも復元する', async t => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('must not fetch') })
  assert.deepEqual(await resolveRecoveryCode(backup, rooms, {url:'',apiKey:''}), progress)
})

test('番号が衝突しても過去のセーブを上書きしない', async () => {
  const saved = store()
  saved.data.set('123456', 'old backup')
  const codes = ['123456', '654321']
  const response = await handler(saved, () => codes.shift())(request({action:'create',backup}))
  assert.equal(response.status, 201)
  assert.equal((await response.json()).code, '654321')
  assert.equal(saved.data.get('123456'), 'old backup')
})

test('同時発行でも異なる番号になる', async () => {
  const saved = store(), codes = ['111111','111111','222222']
  const handle = handler(saved, () => codes.shift())
  const responses = await Promise.all([handle(request({action:'create',backup})),handle(request({action:'create',backup}))])
  assert.ok(responses.every(r => r.status === 201))
  const codesOut = await Promise.all(responses.map(r => r.json().then(data => data.code)))
  assert.equal(new Set(codesOut).size,2)
})

test('存在しない番号・不正データ・未認証・連続アクセスを拒否する', async () => {
  const saved = store(), handle = handler(saved)
  assert.equal((await handle(request({action:'read',code:'999999'}))).status,404)
  assert.equal((await handle(request({action:'create',backup:backup+'bad'}))).status,400)
  assert.equal((await handle(request({action:'read',code:'123456'},'wrong-key'))).status,401)
  saved.allow = async () => false
  assert.equal((await handle(request({action:'create',backup}))).status,429)
  assert.equal(saved.data.size,0)
})

test('通信失敗・未発行コード・壊れた応答を成功として扱わない', async t => {
  const network=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('offline')})
  await assert.rejects(issueShortRecoveryCode(progress,connection),/通信できません/)
  network.mock.mockImplementation(async()=>new Response('{}',{status:404}))
  await assert.rejects(resolveRecoveryCode('123456',rooms,connection),/見つかりません/)
  network.mock.mockImplementation(async()=>Response.json({code:'wrong'}))
  await assert.rejects(issueShortRecoveryCode(progress,connection),/発行できません/)
  network.mock.mockImplementation(async()=>Response.json({backup:'broken'}))
  await assert.rejects(resolveRecoveryCode('123456',rooms,connection),/正しくありません/)
})

test('入力検証・コードの形式・未接続の案内', async () => {
  for(let i=0;i<50;i++) assert.match(randomSaveCode(),/^\d{6}$/)
  assert.ok(validBackup(backup))
  assert.equal(validBackup(createRecoveryCode({cleared:[{bad:true}],stars:{}})),false)
  assert.equal(validBackup('x'.repeat(17000)),false)
  await assert.rejects(issueShortRecoveryCode(progress,{url:'',apiKey:''}),/保存先を準備中/)
  await assert.rejects(resolveRecoveryCode('12345',rooms,connection),/6桁の数字/)
})
