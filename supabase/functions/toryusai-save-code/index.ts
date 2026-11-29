import { createSaveHandler } from './handler.ts'

const url = Deno.env.get('SUPABASE_URL')!
const secret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
  ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const publicKeys: string[] = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'))
const legacyKey = Deno.env.get('SUPABASE_ANON_KEY')
if (legacyKey) publicKeys.push(legacyKey)

async function rpc<T>(name: string, body: object): Promise<T> {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST', headers: {
      apikey: secret, 'Content-Type': 'application/json',
      ...(secret.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${secret}` }),
    },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Storage request failed')
  return response.json()
}

const actorKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
Deno.serve(createSaveHandler({
  publicKeys,
  actor: async request => {
    const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const hash = await crypto.subtle.sign('HMAC', actorKey, new TextEncoder().encode(`toryusai:${ip}`))
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
  },
  store: {
    allow: (actor, action) => rpc<boolean>('toryusai_save_allow', { p_actor: actor, p_action: action }),
    create: (code, backup) => rpc<boolean>('toryusai_save_create', { p_code: code, p_backup: backup }),
    read: code => rpc<string | null>('toryusai_save_read', { p_code: code }),
  },
}))
