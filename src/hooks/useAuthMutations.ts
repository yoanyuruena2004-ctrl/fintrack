import { useState } from 'react'
import type { AuthError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * Hooks para mutaciones de auth.
 *
 * Patrón: cada hook devuelve `{ run, isLoading, error }`.
 *   - `run(...)` ejecuta la mutación. Retorna { data, error }.
 *   - `isLoading` es true mientras la promise está pendiente.
 *   - `error` es el mensaje del último error (o null).
 *
 * El store de auth (`useAuthStore`) se actualiza solo vía `onAuthStateChange`
 * — no hace falta llamar `setSession` manualmente desde aquí.
 */

/** Convierte errores de Supabase Auth a mensajes amigables en español. */
function friendlyAuthError(err: AuthError | null): string | null {
  if (!err) return null
  const map: Record<string, string> = {
    'Invalid login credentials': 'Email o contraseña incorrectos',
    'Email not confirmed': 'Confirma tu email antes de iniciar sesión',
    'User already registered': 'Ese email ya está registrado',
    'Password should be at least 6 characters': 'La contraseña es muy corta',
    'Email rate limit exceeded':
      'Demasiados intentos. Espera unos minutos e intenta de nuevo',
    'New password should be different from the old password':
      'La nueva contraseña debe ser distinta a la anterior',
  }
  return map[err.message] ?? err.message
}

/* ============================================================
 *  Sign In (email + password)
 * ============================================================ */
export function useSignIn() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(email: string, password: string) {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)
    if (err) {
      const msg = friendlyAuthError(err)
      setError(msg)
      return { data: null, error: msg }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}

/* ============================================================
 *  Sign Up (email + password + nombre)
 *
 *  El trigger handle_new_user() en Supabase usará `full_name`
 *  desde raw_user_meta_data para crear el profile automáticamente.
 * ============================================================ */
export function useSignUp() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(email: string, password: string, name: string) {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    setLoading(false)
    if (err) {
      const msg = friendlyAuthError(err)
      setError(msg)
      return { data: null, error: msg }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}

/* ============================================================
 *  Sign Out
 * ============================================================ */
export function useSignOut() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.auth.signOut()
    setLoading(false)
    if (err) {
      const msg = friendlyAuthError(err)
      setError(msg)
      return { error: msg }
    }
    return { error: null }
  }

  return { run, isLoading, error }
}

/* ============================================================
 *  Request password reset
 *
 *  Manda email con un magic link que apunta a /reset-password
 * ============================================================ */
export function useRequestPasswordReset() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(email: string) {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)
    if (err) {
      const msg = friendlyAuthError(err)
      setError(msg)
      return { error: msg }
    }
    return { error: null }
  }

  return { run, isLoading, error }
}

/* ============================================================
 *  Update password (después del magic link)
 * ============================================================ */
export function useUpdatePassword() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(newPassword: string) {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase.auth.updateUser({
      password: newPassword,
    })
    setLoading(false)
    if (err) {
      const msg = friendlyAuthError(err)
      setError(msg)
      return { data: null, error: msg }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}
