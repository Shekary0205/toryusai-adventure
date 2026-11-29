import { createRecoveryCode, parseRecoveryCode } from './recoveryCode.ts'
import type { StoryProgress, StoryRoom } from './storyProgress.ts'

export type SaveConnection = { url: string; apiKey: string }

export function normalizeShortCode(input: string): string {
  return input.normalize('NFKC').replace(/[\s-]/g, '')
}

async function requestSave(body: object, connection: SaveConnection, signal?: AbortSignal): Promise<Record<string, unknown>> {
  if (!connection.url || !connection.apiKey) throw new Error('6桁コードの保存先を準備中です。バックアップコードをご利用ください。')
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  if (signal?.aborted) controller.abort()
  const timer = setTimeout(cancel, 15000)
  try {
    const response = await fetch(connection.url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: connection.apiKey },
      body: JSON.stringify(body), signal: controller.signal, cache: 'no-store', credentials: 'omit',
    })
    if (response.status === 404) throw new Error('このコードは見つかりません。6桁の数字を確認してください。')
    if (response.status === 429) throw new Error('操作が続いたため、しばらく待ってからもう一度お試しください。')
    if (!response.ok) throw new Error('保存先に接続できませんでした。少し待ってからお試しください。')
    return await response.json()
  } catch (error) {
    if (signal?.aborted) throw error
    if (controller.signal.aborted || error instanceof TypeError) throw new Error('通信できませんでした。インターネット接続を確認して、もう一度お試しください。')
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

export async function issueShortRecoveryCode(progress: StoryProgress, connection: SaveConnection, signal?: AbortSignal): Promise<string> {
  const result = await requestSave({ action: 'create', backup: createRecoveryCode(progress) }, connection, signal)
  if (typeof result.code !== 'string' || !/^\d{6}$/.test(result.code)) throw new Error('コードを発行できませんでした。もう一度お試しください。')
  return result.code
}

export async function resolveRecoveryCode(input: string, rooms: readonly StoryRoom[], connection: SaveConnection, signal?: AbortSignal): Promise<StoryProgress> {
  // Existing offline codes remain usable without any connection or migration.
  if (input.trimStart().startsWith('RYU1.')) return parseRecoveryCode(input, rooms)
  const code = normalizeShortCode(input)
  if (!/^\d{6}$/.test(code)) throw new Error('6桁の数字、または以前の長いセーブコードを入力してください。')
  const result = await requestSave({ action: 'read', code }, connection, signal)
  if (typeof result.backup !== 'string') throw new Error('保存した記録を読み取れませんでした。もう一度お試しください。')
  return parseRecoveryCode(result.backup, rooms)
}
