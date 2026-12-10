import { createClient } from '@supabase/supabase-js'

// Ambos valores son públicos: los datos los protege RLS.
export const supabase = createClient(
  'https://uushkfabztfhxspvigta.supabase.co',
  'sb_publishable_hjqlulI5YZBc9daxIDZK7Q_-th9gfRU',
)

let pending: Promise<void> | null = null

/** Crea la sesión anónima solo cuando hace falta (votar o crear). */
export function ensureSession(): Promise<void> {
  pending ??= (async () => {
    const { data } = await supabase.auth.getSession()
    if (data.session) return
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw error
  })().finally(() => {
    pending = null
  })
  return pending
}
