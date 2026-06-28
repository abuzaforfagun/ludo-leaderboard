import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | undefined

function getClient(): SupabaseClient {
  if (!_client) {
    _client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )
  }
  return _client
}

// Proxy defers createClient() until first property access (inside a request handler)
export const db = new Proxy({} as SupabaseClient, {
  get(_, key: string) {
    return (getClient() as any)[key]
  },
})
