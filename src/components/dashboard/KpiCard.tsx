import { cn } from '@/lib/utils'
import { formatCOP } from '@/lib/format'

/**
 * Tarjeta de KPI compacta — usada en el Dashboard para Hoy / Semana / Mes.
 */
export function KpiCard({
  label,
  amount,
  variant = 'expense',
}: {
  label: string
  amount: number
  variant?: 'income' | 'expense' | 'neutral'
}) {
  const colorClass =
    variant === 'income'
      ? 'text-income'
      : variant === 'expense'
        ? 'text-expense'
        : 'text-foreground'

  return (
    <div className="rounded-xl border bg-card p-3 space-y-1">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
        {label}
      </p>
      <p
        className={cn(
          'text-sm font-bold tabular-nums leading-tight truncate',
          colorClass,
        )}
        title={formatCOP(amount)}
      >
        {formatCOP(amount)}
      </p>
    </div>
  )
}
