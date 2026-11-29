import { readProgress, type StoryProgress, type StoryRoom } from './storyProgress.ts'

// Versioned, self-contained backup. Checksum detects accidental edits, not forgery.
function checksum(value: string): string {
  let hash = 2166136261
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return (hash >>> 0).toString(16).padStart(8, '0')
}
export function createRecoveryCode(progress: StoryProgress): string {
  const bytes = new TextEncoder().encode(JSON.stringify(progress))
  const payload = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `RYU1.${payload}.${checksum(payload)}`
}
export function parseRecoveryCode(input: string, rooms: readonly StoryRoom[]): StoryProgress {
  if (input.length > 32000) throw new Error('セーブコードが長すぎます。発行したコードだけを貼り付けてください。')
  const code = input.replace(/\s/g, '')
  const match = /^RYU1\.([A-Za-z0-9_-]+)\.([a-f0-9]{8})$/.exec(code)
  if (!match || checksum(match[1]) !== match[2]) throw new Error('セーブコードが正しくありません。先頭から末尾までコピーし直してください。')
  try {
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0)))
    const data = JSON.parse(raw)
    if (!data || !Array.isArray(data.cleared) || !data.stars || typeof data.stars !== 'object' || Array.isArray(data.stars)) throw new Error()
    const progress = readProgress(raw, rooms)
    if (progress.cleared.length !== data.cleared.length) throw new Error()
    return progress
  } catch {
    throw new Error('このコードの進行を読み取れません。対応するサイトのセーブコードを入力してください。')
  }
}
