import {
  Calendar,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  Percent,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatCOP, formatPercent, clamp } from '@/lib/format'
import { daysUntil } from '@/lib/dates'
import type { Debt } from '@/types/database'

/**
 * Card de deuda — funciona para "me deben" y "yo debo".
 *
 * Estilo:
 *   - "Me deben" (owed_to_me): acento verde (income)
 *   - "Yo debo"  (i_owe):      acento naranja/expense
 *
 * - Activa: barra de progreso, due date con urgencia, [Pagar/Cobrar] [Editar]
 * - Completada: badge ✓ + monto saldado
 */
export function DebtCard({
  debt,
  onAddPayment,
  onEdit,
}: {
  debt: Debt
  onAddPayment?: () => void
  onEdit?: () => void
}) {
  const total = Number(debt.total_amount)
  const paid = Number(debt.paid_amount)
  const remaining = Math.max(0, total - paid)
  const ratio = clamp(total > 0 ? paid / total : 0, 0, 1)
  const isCompleted = !!debt.completed_at
  const isOwedToMe = debt.type === 'owed_to_me'

  const accentColor = isOwedToMe ? 'text-income' : 'text-expense'
  const accentBg = isOwedToMe ? 'bg-income/15' : 'bg-expense/15'
  const barColor = isOwedToMe ? 'bg-income' : 'bg-expense'
  const barTrack = isOwedToMe ? 'bg-income/15' : 'bg-expense/15'
  const actionLabel = isOwedToMe ? 'Cobrar' : 'Pagar'

  /* ---------- Variant: completada ---------- */
  if (isCompleted) {
    return (
      <div className="rounded-2xl border bg-card/60 p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-muted/40 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className={cn('w-5 h-5', accentColor)} strokeWidth={2.25} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-semibold text-sm truncate">{debt.name}</p>
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
              {isOwedToMe ? 'Cobrado' : 'Pagado'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatCOP(total)} · saldado
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label="Editar"
          className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>
    )
  }

  /* ---------- Variant: activa ---------- */
  const days = debt.due_date ? daysUntil(debt.due_date) : null
  const isPastDue = days !== null && days < 0
  const isUrgent = days !== null && days >= 0 && days <= 7

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-3">
      {/* Header */}
      <header className="flex items-start gap-3">
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
            accentBg,
          )}
        >
          <span className={cn('text-base font-bold', accentColor)}>
            {isOwedToMe ? '←' : '→'}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{debt.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground font-medium">{formatCOP(paid)}</span>{' '}
            / {formatCOP(total)}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className={cn('text-sm font-bold tabular-nums', accentColor)}>
            {formatCOP(remaining)}
          </p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
            Pendiente
          </p>
        </div>
      </header>

      {/* Progreso */}
      <div className="space-y-1">
        <div className={cn('h-2 rounded-full overflow-hidden', barTrack)}>
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500 ease-out',
              barColor,
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {formatPercent(ratio)} {isOwedToMe ? 'cobrado' : 'pagado'}
        </p>
      </div>

      {/* Detalles: deadline + interés */}
      {(debt.due_date || debt.interest_rate) && (
        <div className="flex items-center gap-3 text-xs flex-wrap">
          {debt.due_date && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5',
                isPastDue
                  ? 'text-expense font-medium'
                  : isUrgent
                    ? 'text-amber-500 font-medium'
                    : 'text-muted-foreground',
              )}
            >
              {isPastDue || isUrgent ? (
                <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
              ) : (
                <Calendar className="w-3.5 h-3.5" />
              )}
              {isPastDue
                ? `Vencida hace ${Math.abs(days!)} día${Math.abs(days!) === 1 ? '' : 's'}`
                : days === 0
                  ? 'Vence hoy'
                  : `Faltan ${days} día${days === 1 ? '' : 's'}`}
            </span>
          )}
          {debt.interest_rate !== null && Number(debt.interest_rate) > 0 && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Percent className="w-3 h-3" />
              {Number(debt.interest_rate).toFixed(1)}% interés
            </span>
          )}
        </div>
      )}

      {/* Acciones */}
      <div className="flex gap-2 pt-1">
        {onAddPayment && (
          <Button
            onClick={onAddPayment}
            size="sm"
            className="flex-1 h-9"
          >
            <Plus className="w-3.5 h-3.5" />
            {actionLabel}
          </Button>
        )}
        {onEdit && (
          <Button
            onClick={onEdit}
            variant="outline"
            size="sm"
            className="h-9"
            aria-label="Editar deuda"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </div>
  )
}
