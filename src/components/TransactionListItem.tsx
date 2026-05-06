import { ArrowRightLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCOP, formatDateRelative } from '@/lib/format'
import type { TransactionWithCategory } from '@/types/database'

/**
 * Item de transacción reutilizable.
 *
 * - Avatar con emoji de la categoría (o ícono de transferencia)
 * - Descripción + nombre de categoría
 * - Fecha relativa ("Hoy" / "Ayer" / "Hace 3 días")
 * - Monto: verde para income, rojo para expense, neutral para transfer
 *
 * Se usa en el Dashboard (paso 7) y en el módulo Transacciones (paso 9).
 */
export function TransactionListItem({
  transaction,
  onClick,
}: {
  transaction: TransactionWithCategory
  onClick?: (t: TransactionWithCategory) => void
}) {
  const t = transaction
  const isIncome = t.type === 'income'
  const isExpense = t.type === 'expense'
  const isTransfer = t.type === 'transfer'

  const sign = isIncome ? '+' : isExpense ? '−' : ''
  const amountColor = isIncome
    ? 'text-income'
    : isExpense
      ? 'text-expense'
      : 'text-foreground'

  const Wrapper = onClick ? 'button' : 'div'

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick ? () => onClick(t) : undefined}
      className={cn(
        'w-full flex items-center gap-3 py-3 px-3 rounded-xl text-left',
        'transition-colors duration-150',
        onClick && 'hover:bg-muted/40 active:bg-muted/60',
      )}
    >
      {/* Avatar con emoji o ícono */}
      <div
        className="flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-xl"
        style={{
          backgroundColor: t.category
            ? `${t.category.color}20` // 20 = 12% alpha
            : 'oklch(from var(--muted) l c h)',
        }}
      >
        {isTransfer ? (
          <ArrowRightLeft className="w-5 h-5 text-muted-foreground" />
        ) : (
          <span aria-hidden>{t.category?.emoji ?? '💰'}</span>
        )}
      </div>

      {/* Texto */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">
          {t.description?.trim() || t.category?.name || 'Sin descripción'}
        </p>
        <p className="text-xs text-muted-foreground">
          {t.category?.name ?? (isTransfer ? 'Transferencia' : 'Sin categoría')}{' '}
          · {formatDateRelative(t.date)}
        </p>
      </div>

      {/* Monto */}
      <div className={cn('text-sm font-semibold tabular-nums', amountColor)}>
        {sign}
        {formatCOP(Number(t.amount))}
      </div>
    </Wrapper>
  )
}
