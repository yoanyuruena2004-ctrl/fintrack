import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuthStore } from '@/stores/auth'

/**
 * Spinner full-screen que se muestra mientras se determina si hay sesión.
 * Evita el "parpadeo" entre login y home en el primer load.
 */
function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Loader2 className="w-7 h-7 animate-spin text-primary" />
    </div>
  )
}

/**
 * Solo deja pasar si hay sesión activa.
 * Si no, redirige a /login y guarda la ruta intentada en `state.from`
 * para volver allá después del login.
 */
export function ProtectedRoute() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (isLoading) return <FullScreenLoader />
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return <Outlet />
}

/**
 * Solo deja pasar si NO hay sesión.
 * Útil para /login, /register, /forgot-password — si ya estás logueado,
 * te manda al home (o a la ruta `from` que tenías intentando ir antes).
 */
export function PublicOnlyRoute() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (isLoading) return <FullScreenLoader />
  if (user) {
    type LocationState = { from?: { pathname?: string } } | null
    const state = location.state as LocationState
    const to = state?.from?.pathname ?? '/'
    return <Navigate to={to} replace />
  }
  return <Outlet />
}
