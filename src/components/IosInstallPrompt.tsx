import { useEffect, useState } from 'react'
import { X, Share, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

const DISMISS_KEY = 'fintrack:ios-install-dismissed-at'
const DISMISS_DAYS = 7 // si lo cierran, no volvemos a molestar por 7 días

/**
 * Banner de instalación PWA para iOS.
 *
 * iOS Safari NO dispara el evento `beforeinstallprompt` ni muestra banner nativo
 * para PWAs. La única forma de instalar es:
 *   Botón Compartir (cuadrado con flecha) → "Agregar a pantalla de inicio"
 *
 * Este componente lo explica visualmente. Solo aparece si:
 *   1. El usuario está en iPhone/iPad
 *   2. Está usando Safari (no Chrome iOS, no in-app browser)
 *   3. La app NO está abierta como standalone (ya instalada)
 *   4. No fue descartada en los últimos 7 días
 */
export function IosInstallPrompt() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const ua = window.navigator.userAgent
    const isIOS = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window)
    if (!isIOS) return

    // Detecta Safari real (no Chrome iOS / Firefox iOS / in-app)
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram/.test(ua)
    if (!isSafari) return

    // Ya está instalada como PWA
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // iOS Safari pre-PWA usa esta API legacy
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    if (isStandalone) return

    // Respetar dismissal reciente
    const dismissedAt = localStorage.getItem(DISMISS_KEY)
    if (dismissedAt) {
      const days = (Date.now() - Number(dismissedAt)) / (1000 * 60 * 60 * 24)
      if (days < DISMISS_DAYS) return
    }

    // Damos un pequeño delay para no abrumar al usuario al cargar
    const t = setTimeout(() => setShow(true), 1500)
    return () => clearTimeout(t)
  }, [])

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setShow(false)
  }

  if (!show) return null

  return (
    <>
      {/* Backdrop sutil */}
      <div
        aria-hidden
        onClick={dismiss}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-300"
      />

      {/* Banner anclado abajo (estilo iOS sheet) */}
      <div
        role="dialog"
        aria-labelledby="ios-install-title"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md p-4 animate-in slide-in-from-bottom duration-400"
      >
        <div className="rounded-3xl bg-card border border-border shadow-2xl shadow-black/40 overflow-hidden">
          {/* Header */}
          <div className="flex items-start justify-between p-5 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-extrabold shadow-md shadow-primary/30">
                $
              </div>
              <div>
                <h2 id="ios-install-title" className="font-semibold text-base">
                  Instala FinTrack
                </h2>
                <p className="text-xs text-muted-foreground">
                  Acceso rápido y uso offline
                </p>
              </div>
            </div>
            <button
              onClick={dismiss}
              aria-label="Cerrar"
              className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pasos */}
          <div className="px-5 pb-2 space-y-3">
            <Step
              n={1}
              icon={<Share className="w-5 h-5 text-primary" strokeWidth={2.5} />}
              text={
                <>
                  Toca el botón <strong>Compartir</strong> en la barra inferior de Safari
                </>
              }
            />
            <Step
              n={2}
              icon={<Plus className="w-5 h-5 text-primary" strokeWidth={2.5} />}
              text={
                <>
                  Selecciona <strong>"Agregar a pantalla de inicio"</strong>
                </>
              }
            />
            <Step
              n={3}
              icon={<span className="text-base">🎉</span>}
              text={
                <>
                  Toca <strong>Agregar</strong> y listo — abre FinTrack desde el ícono
                </>
              }
            />
          </div>

          {/* Footer */}
          <div className="p-4 pt-2">
            <Button onClick={dismiss} variant="ghost" className="w-full">
              Más tarde
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

function Step({ n, icon, text }: { n: number; icon: React.ReactNode; text: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
        {n}
      </div>
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
        {icon}
      </div>
      <p className="text-foreground/90 leading-snug">{text}</p>
    </div>
  )
}
