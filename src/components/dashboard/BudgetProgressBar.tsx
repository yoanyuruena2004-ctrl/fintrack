import { Link } from 'react-router-dom'
import { AlertTriangle, ChevronRight, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCOP, formatPercent, clamp } from '@/lib/format'

/**
 * Barra de progreso del presupuesto total del mes.
 *
 *   <70%  → verde (income)
 *   70-90 → ámbar
 *   >90%  → rojo (expense)
 *
 * Si no hay presupuesto activo, muestra CTA para crear uno.
 */
export function BudgetProgressBar({
  limit,
  spent,
}: {
  limit: number
  spent: number
}) {
  // Sin presupuesto → CTA
  if (limit <= 0) {
    return (
      <Link
        to="/budgets"
        className={cn(
          'block rounded-2xl border border-dashed border-border/80 bg-card/50',
          'p-4 hover:bg-muted/40 active:bg-muted/60',
          'transition-colors flex items-center gap-3',
        )}
      >
        <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
          <Wallet className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Crea tu primer presupuesto</p>
          <p className="text-xs text-muted-foreground">
            Define un límite mensual por categoría
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      </Link>
    )
  }

  const ratio = clamp(spent / limit, 0, 1.5) // permite >100% para feedback visual
  const visualWidth = Math.min(ratio * 100, 100)

  let barColor = 'bg-income'
  let bgColor = 'bg-income/15'
  if (ratio > 0.9) {
    barColor = 'bg-expense'
    bgColor = 'bg-expense/15'
  } else if (ratio > 0.7) {
    barColor = 'bg-amber-500'
    bgColor = 'bg-amber-500/15'
  }

  return (
    <Link
      to="/budgets"
      className={cn(
        'block rounded-2xl border bg-card p-4 space-y-2.5',
        'transition-colors hover:bg-muted/30 active:bg-muted/50',
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold flex items-center gap-1">
          Presupuesto del mes
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatCOP(spent)} / <span className="font-medium">{formatCOP(limit)}</span>
        </p>
      </div>

      <div className={cn('h-2 rounded-full overflow-hidden', bgColor)}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            barColor,
          )}
          style={{ width: `${visualWidth}%` }}
        />
      </div>

      {ratio > 0.8 && (
        <p
          className={cn(
            'flex items-center gap-1.5 text-xs',
            ratio > 1 ? 'text-expense' : 'text-amber-500',
          )}
        >
          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
          {ratio > 1
            ? `Pasaste el presupuesto en ${formatCOP(spent - limit)}`
            : `Vas al ${formatPercent(ratio)} del presupuesto`}
        </p>
      )}
    </Link>
  )
}
