import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'

/**
 * Estado de auth global de FinTrack.
 *
 * Se popula desde `useAuthInit` en el arranque de la app y se mantiene
 * sincronizado con `supabase.auth.onAuthStateChange()`.
 *
 * Cualquier componente puede consumirlo:
 *   const user = useAuthStore((s) => s.user)
 *   const profile = useAuthStore((s) => s.profile)
 *   const isAuthenticated = useAuthStore((s) => s.user !== null)
 */
type AuthState = {
  /** Sesión completa de Supabase (incluye access_token, refresh_token, expires_at...) */
  session: Session | null
  /** Usuario de auth.users */
  user: User | null
  /** Perfil público de public.profiles (puede ser null mientras carga) */
  profile: Profile | null
  /** true durante la carga inicial; false una vez que sabemos si hay sesión o no */
  isLoading: boolean
  /** Si hubo error al cargar el profile (NO de auth) */
  profileError: string | null

  /* ---- actions ---- */
  setSession: (session: Session | null) => void
  setProfile: (profile: Profile | null) => void
  setProfileError: (msg: string | null) => void
  setLoading: (loading: boolean) => void
  /** Limpia todo (cerrar sesión local) */
  clear: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: true,
  profileError: null,

  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
    }),

  setProfile: (profile) => set({ profile }),
  setProfileError: (msg) => set({ profileError: msg }),
  setLoading: (loading) => set({ isLoading: loading }),

  clear: () =>
    set({
      session: null,
      user: null,
      profile: null,
      profileError: null,
    }),
}))

/* ============================================================
 *  Selectores comunes — para evitar re-renders innecesarios
 * ============================================================ */
export const selectIsAuthenticated = (s: AuthState): boolean => s.user !== null
export const selectUserId = (s: AuthState): string | null => s.user?.id ?? null
export const selectDisplayName = (s: AuthState): string =>
  s.profile?.name ?? s.user?.email?.split('@')[0] ?? 'Usuario'
