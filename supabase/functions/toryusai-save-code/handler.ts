// This endpoint only handles immutable game snapshots. It has no user accounts.
export interface SaveStore {
  allow: (actor: string, action: 'create' | 'read') => Promise<boolean>
  create: (code: string, backup: string) => Promise<boolean>
  read: (code: string) => Promise<string | null>
}

export function randomSaveCode(): string {
  const bytes = new Uint32Array(1)
  do { crypto.getRandomValues(bytes) } while (bytes[0] >= 4294000000)
  return (bytes[0] % 1000000).toString().padStart(6, '0')
}

export function validBackup(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 16000) return false
  const match = /^RYU1\.([A-Za-z0-9_-]+)\.([a-f0-9]{8})$/.exec(value)
  if (!match) return false
  let hash = 2166136261
  for (const char of match[1]) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  if ((hash >>> 0).toString(16).padStart(8, '0') !== match[2]) return false
  try {
    const data = JSON.parse(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')))
    return data !== null && Array.isArray(data.cleared) && data.cleared.length <= 150
      && data.cleared.every((id: unknown) => typeof id === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(id))
      && !!data.stars && typeof data.stars === 'object' && !Array.isArray(data.stars)
      && Object.values(data.stars).every(value => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 3)
  } catch { return false }
}

export function createSaveHandler(options: {
  store: SaveStore
  publicKeys: string[]
  actor: (request: Request) => Promise<string>
  generate?: () => string
}) {
  return async (request: Request): Promise<Response> => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
    }
    const reply = (status: number, data: object) => new Response(JSON.stringify(data), { status, headers })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' })
    const key = request.headers.get('apikey')
    // Custom publishable-key validation replaces the legacy JWT gateway check.
    if (!key || !options.publicKeys.includes(key)) return reply(401, { error: 'invalid_api_key' })
    if (!request.headers.get('content-type')?.includes('application/json')) return reply(415, { error: 'json_required' })
    if (Number(request.headers.get('content-length') ?? 0) > 17000) return reply(413, { error: 'too_large' })
    try {
      // Bound streamed requests too; Content-Length may be omitted.
      const reader = request.body?.getReader()
      if (!reader) return reply(400, { error: 'invalid_request' })
      const chunks: Uint8Array[] = []
      let length = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        length += value.byteLength
        if (length > 17000) { await reader.cancel(); return reply(413, { error: 'too_large' }) }
        chunks.push(value)
      }
      const bytes = new Uint8Array(length)
      let offset = 0
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
      let body
      try { body = JSON.parse(new TextDecoder().decode(bytes)) } catch { return reply(400, { error: 'invalid_json' }) }
      if (!body || !['create', 'read'].includes(body.action)) return reply(400, { error: 'invalid_action' })
      if (body.action === 'create' ? !validBackup(body.backup) : typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) {
        return reply(400, { error: 'invalid_code' })
      }
      if (!await options.store.allow(await options.actor(request), body.action)) return reply(429, { error: 'rate_limited' })
      if (body.action === 'read') {
        const backup = await options.store.read(body.code)
        return backup === null ? reply(404, { error: 'not_found' }) : reply(200, { backup })
      }
      // A unique database key arbitrates collisions, including simultaneous writers.
      // Never overwrite or reuse a previously issued code.
      for (let attempt = 0; attempt < 24; attempt++) {
        const code = (options.generate ?? randomSaveCode)()
        if (await options.store.create(code, body.backup)) return reply(201, { code })
      }
      return reply(503, { error: 'try_again' })
    } catch {
      return reply(503, { error: 'storage_unavailable' })
    }
  }
}
