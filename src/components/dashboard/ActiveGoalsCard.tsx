import { Link } from 'react-router-dom'
import { ChevronRight, Target } from 'lucide-react'
import { useSavingsGoals } from '@/hooks/useSavingsGoals'
import { formatCOP, formatPercent, clamp } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Widget compacto en el dashboard que muestra metas activas.
 *
 * - Si no hay metas → CTA para crear la primera
 * - Si hay 1-3 → mini-card por meta con barra de progreso
 * - Siempre linkea a /goals
 */
export function ActiveGoalsCard() {
  const { activeGoals, isLoading } = useSavingsGoals()

  // Mientras carga no mostramos nada (evita flash)
  if (isLoading) return null

  // CTA si no hay metas
  if (activeGoals.length === 0) {
    return (
      <Link
        to="/goals"
        className={cn(
          'block rounded-2xl border border-dashed border-border/80 bg-card/50',
          'p-4 hover:bg-muted/40 active:bg-muted/60',
          'transition-colors flex items-center gap-3',
        )}
      >
        <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
          <Target className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Crea una meta de ahorro</p>
          <p className="text-xs text-muted-foreground">
            Vacaciones, laptop, lo que quieras
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      </Link>
    )
  }

  // Mostramos hasta 3 metas activas (las más urgentes vienen primero del hook)
  const top = activeGoals.slice(0, 3)
  const more = activeGoals.length - top.length

  return (
    <Link
      to="/goals"
      className={cn(
        'block rounded-2xl border bg-card p-4 space-y-3',
        'transition-colors hover:bg-muted/30 active:bg-muted/50',
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold flex items-center gap-1">
          Metas de ahorro
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        </p>
        {more > 0 && (
          <p className="text-xs text-muted-foreground">+{more} más</p>
        )}
      </div>

      <div className="space-y-2.5">
        {top.map((g) => {
          const ratio = clamp(
            Number(g.target_amount) > 0
              ? Number(g.current_amount) / Number(g.target_amount)
              : 0,
            0,
            1,
          )
          return (
            <div key={g.id} className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span aria-hidden>{g.emoji}</span>
                <span className="flex-1 font-medium truncate">{g.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {formatCOP(Number(g.current_amount))} de{' '}
                  {formatCOP(Number(g.target_amount))}
                </span>
                <span className="text-primary font-bold tabular-nums w-10 text-right">
                  {formatPercent(ratio)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-primary/15 overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${ratio * 100}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </Link>
  )
}
