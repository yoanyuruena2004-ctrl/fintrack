import { Link } from 'react-router-dom'
import { ChevronRight, HandCoins } from 'lucide-react'
import { useDebts } from '@/hooks/useDebts'
import { formatCOP } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Widget compacto en HomePage para deudas.
 *
 * - Si no hay deudas activas → CTA discreto
 * - Si hay → muestra "Me deben: $X" + "Yo debo: $Y" + neto
 */
export function DebtsSummaryCard() {
  const { totalOwedToMeActive, totalIOweActive, netPosition, isLoading } =
    useDebts()

  if (isLoading) return null

  const hasAny = totalOwedToMeActive > 0 || totalIOweActive > 0

  if (!hasAny) {
    return (
      <Link
        to="/debts"
        className={cn(
          'block rounded-2xl border border-dashed border-border/80 bg-card/50',
          'p-4 hover:bg-muted/40 active:bg-muted/60',
          'transition-colors flex items-center gap-3',
        )}
      >
        <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
          <HandCoins className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Lleva control de deudas</p>
          <p className="text-xs text-muted-foreground">
            Lo que te deben y lo que debes
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      </Link>
    )
  }

  return (
    <Link
      to="/debts"
      className={cn(
        'block rounded-2xl border bg-card p-4 space-y-3',
        'transition-colors hover:bg-muted/30 active:bg-muted/50',
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold flex items-center gap-1">
          Deudas
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        </p>
        <p
          className={cn(
            'text-xs font-bold tabular-nums',
            netPosition >= 0 ? 'text-income' : 'text-expense',
          )}
        >
          Neto: {netPosition >= 0 ? '+' : '−'}
          {formatCOP(Math.abs(netPosition))}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-baseline justify-between">
          <p className="text-xs text-muted-foreground">Me deben</p>
          <p className="text-sm font-semibold text-income tabular-nums truncate ml-2">
            {formatCOP(totalOwedToMeActive)}
          </p>
        </div>
        <div className="flex items-baseline justify-between">
          <p className="text-xs text-muted-foreground">Yo debo</p>
          <p className="text-sm font-semibold text-expense tabular-nums truncate ml-2">
            {formatCOP(totalIOweActive)}
          </p>
        </div>
      </div>
    </Link>
  )
}
