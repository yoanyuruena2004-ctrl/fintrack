import type { ReactNode } from 'react'

/**
 * Layout compartido para todas las pantallas de auth (login, register, etc.).
 *
 * - Logo morado arriba
 * - Card centrada con form (max-w-sm)
 * - Background con gradiente sutil hacia el morado primario
 * - Mobile-first, optimizado para iPhone
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 50% at 50% -10%, hsl(244 60% 25%), transparent), var(--background)',
      }}
    >
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-3xl font-extrabold shadow-xl shadow-primary/40">
          $
        </div>
        <p className="text-sm font-semibold tracking-wide text-muted-foreground">
          FinTrack
        </p>
      </div>

      {/* Card del form */}
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card/95 backdrop-blur p-6 shadow-2xl shadow-black/30">
        <header className="space-y-1 mb-6">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </header>
        {children}
      </div>

      {footer && (
        <div className="mt-6 text-sm text-muted-foreground text-center">
          {footer}
        </div>
      )}
    </main>
  )
}
