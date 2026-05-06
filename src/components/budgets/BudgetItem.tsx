import { AlertTriangle, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCOP, formatPercent, clamp } from '@/lib/format'
import type { BudgetWithCategory } from '@/types/database'

/**
 * Card de presupuesto individual con barra de progreso color-shifting.
 *
 *   <70%      → verde
 *   70-90%    → ámbar
 *   >90%      → rojo
 *   >100%     → rojo + texto "Pasaste el presupuesto"
 *
 * Tap → abre BudgetSheet en modo edit.
 */
export function BudgetItem({
  budget,
  onClick,
}: {
  budget: BudgetWithCategory
  onClick: () => void
}) {
  const limit = Number(budget.amount_limit)
  const spent = Number(budget.spent)
  const ratio = clamp(spent / limit, 0, 1.5)
  const visualWidth = Math.min(ratio * 100, 100)
  const remaining = limit - spent

  let barColor = 'bg-income'
  let trackColor = 'bg-income/15'
  if (ratio > 0.9) {
    barColor = 'bg-expense'
    trackColor = 'bg-expense/15'
  } else if (ratio > 0.7) {
    barColor = 'bg-amber-500'
    trackColor = 'bg-amber-500/15'
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-2xl border bg-card p-4 space-y-3',
        'transition-all duration-150',
        'hover:bg-muted/30 active:bg-muted/50',
      )}
    >
      {/* Header: emoji + nombre + chevron */}
      <header className="flex items-center gap-3">
        <div
          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xl"
          style={{ backgroundColor: `${budget.category.color}20` }}
        >
          <span aria-hidden>{budget.category.emoji}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{budget.category.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatCOP(spent)} de {formatCOP(limit)}
          </p>
        </div>
        <span className={cn('text-xs font-bold tabular-nums', {
          'text-income': ratio < 0.7,
          'text-amber-500': ratio >= 0.7 && ratio <= 0.9,
          'text-expense': ratio > 0.9,
        })}>
          {formatPercent(ratio)}
        </span>
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </header>

      {/* Barra de progreso */}
      <div className={cn('h-2 rounded-full overflow-hidden', trackColor)}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            barColor,
          )}
          style={{ width: `${visualWidth}%` }}
        />
      </div>

      {/* Estado: queda / pasó */}
      <div className="flex items-center justify-between text-xs">
        {ratio > 1 ? (
          <p className="flex items-center gap-1.5 text-expense font-medium">
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
            Pasaste por {formatCOP(spent - limit)}
          </p>
        ) : ratio > 0.8 ? (
          <p className="flex items-center gap-1.5 text-amber-500 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
            Te quedan {formatCOP(remaining)}
          </p>
        ) : (
          <p className="text-muted-foreground tabular-nums">
            Te quedan{' '}
            <span className="text-foreground font-medium">
              {formatCOP(remaining)}
            </span>
          </p>
        )}
      </div>
    </button>
  )
}
