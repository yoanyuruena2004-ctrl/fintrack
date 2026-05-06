import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Inicializa el estado de auth en el arranque de la app y se suscribe a cambios.
 *
 * Debe llamarse UNA SOLA VEZ en el componente más alto (App.tsx o el RouterProvider).
 *
 * Flujo:
 *   1. Lee la sesión persistida en localStorage (o callback OAuth en URL)
 *   2. Si hay user → fetch al profile
 *   3. Suscribe al cambio de sesión (login, logout, refresh, OAuth callback)
 *   4. Cleanup desuscribe
 */
export function useAuthInit(): void {
  const setSession = useAuthStore((s) => s.setSession)
  const setProfile = useAuthStore((s) => s.setProfile)
  const setProfileError = useAuthStore((s) => s.setProfileError)
  const setLoading = useAuthStore((s) => s.setLoading)
  const clear = useAuthStore((s) => s.clear)

  useEffect(() => {
    let cancelled = false

    async function loadProfile(userId: string) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        console.error('[FinTrack] Error cargando profile:', error)
        setProfileError(error.message)
        setProfile(null)
      } else if (!data) {
        // Caso raro: hay user pero el trigger handle_new_user no creó el profile.
        // No es fatal — el usuario puede operar y reintentar después.
        console.warn('[FinTrack] User autenticado sin profile en public.profiles')
        setProfileError('Perfil no encontrado')
        setProfile(null)
      } else {
        setProfileError(null)
        setProfile(data)
      }
    }

    // 1. Carga inicial
    supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return
      if (error) {
        console.error('[FinTrack] Error obteniendo sesión:', error)
        setLoading(false)
        return
      }
      setSession(data.session)
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => {
          if (!cancelled) setLoading(false)
        })
      } else {
        setLoading(false)
      }
    })

    // 2. Suscripción a cambios (login, logout, token refresh, OAuth callback)
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return

      if (event === 'SIGNED_OUT' || !session) {
        clear()
        setLoading(false)
        return
      }

      setSession(session)
      // Solo recargar profile si cambió el user (no en cada token refresh)
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION') {
        loadProfile(session.user.id).finally(() => {
          if (!cancelled) setLoading(false)
        })
      }
    })

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
