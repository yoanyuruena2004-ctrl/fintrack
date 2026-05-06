import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

/**
 * Error boundary global — atrapa errores no manejados en el árbol React
 * y muestra una pantalla amigable con botón de reintentar.
 *
 * React aún requiere CLASS COMPONENT para `componentDidCatch`. No hay
 * versión de hooks oficial.
 */
type State = { hasError: boolean; error?: Error }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // En producción podrías mandar a Sentry, etc.
    console.error('[ErrorBoundary] Crash atrapado:', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main
        className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="max-w-sm w-full text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-destructive/15 flex items-center justify-center">
            <AlertTriangle
              className="w-8 h-8 text-destructive"
              strokeWidth={2}
            />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight">
              Algo salió mal
            </h1>
            <p className="text-sm text-muted-foreground">
              FinTrack se encontró con un problema. Recarga la página para volver
              a empezar — tus datos están seguros.
            </p>
          </div>

          {/* Detalles plegables (útil en dev / soporte) */}
          {this.state.error && (
            <details className="text-xs text-left bg-muted/40 rounded-lg p-3">
              <summary className="cursor-pointer font-medium text-muted-foreground select-none">
                Detalles técnicos
              </summary>
              <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] opacity-80">
                {this.state.error.message}
                {this.state.error.stack && `\n\n${this.state.error.stack.split('\n').slice(0, 5).join('\n')}`}
              </pre>
            </details>
          )}

          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all active:scale-95 hover:brightness-110"
          >
            <RefreshCw className="w-4 h-4" />
            Recargar
          </button>
        </div>
      </main>
    )
  }
}
