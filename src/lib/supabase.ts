import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    '[FinTrack] Faltan variables de entorno VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. ' +
      'Copia `.env.example` a `.env.local` y completa con tus keys.',
  )
}

/**
 * Cliente Supabase tipado con el schema completo.
 *
 * Características activas:
 *   - Persistencia de sesión en localStorage (default)
 *   - Auto-refresh del token JWT antes de expirar
 *   - PKCE flow → necesario para OAuth en PWA / iOS
 *   - detectSessionInUrl: lee el ?code=... del callback de Google OAuth
 */
export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'fintrack-auth',
  },
  global: {
    headers: {
      'x-app': 'fintrack-web',
    },
  },
})

/** Re-exporto el tipo del cliente por si lo necesitas en hooks */
export type SupabaseClient = typeof supabase
