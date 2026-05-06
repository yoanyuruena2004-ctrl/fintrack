import { useEffect, useRef } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { toast } from 'sonner'

/**
 * Maneja el ciclo de vida del Service Worker generado por vite-plugin-pwa.
 *
 * - Cuando hay nueva versión (`onNeedRefresh`) → toast persistente con botón
 *   "Actualizar" que recarga aplicando el SW nuevo
 * - Primera vez que la app queda lista para offline → toast informativo
 *
 * Se monta DENTRO del árbol React (en main.tsx) — necesario para que
 * `toast` de sonner funcione (el Toaster ya está montado).
 */
export function SWUpdateHandler() {
  // Guardamos la función updateSW en un ref para poder llamarla desde
  // el callback del toast (que es un closure sin acceso al return de registerSW).
  const updateRef = useRef<((reload?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    updateRef.current = registerSW({
      immediate: true,
      onNeedRefresh() {
        toast('Nueva versión disponible', {
          description: 'Actualiza para tener las últimas mejoras.',
          duration: Infinity, // se queda hasta que el usuario interactúe
          action: {
            label: 'Actualizar',
            onClick: () => updateRef.current?.(true),
          },
        })
      },
      onOfflineReady() {
        toast.success('Listo para usar offline ✓', {
          description: 'FinTrack funciona aunque pierdas conexión.',
          duration: 4000,
        })
      },
      onRegisteredSW(swUrl) {
        if (import.meta.env.DEV) {
          console.info('[PWA] SW registrado:', swUrl)
        }
      },
      onRegisterError(error) {
        console.error('[PWA] Error registrando SW:', error)
      },
    })
  }, [])

  return null
}
