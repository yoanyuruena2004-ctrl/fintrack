import { Calendar, Plus, Trophy, AlertTriangle, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatCOP, formatPercent, clamp } from '@/lib/format'
import { daysUntil } from '@/lib/dates'
import type { SavingsGoal } from '@/types/database'

/**
 * Card de meta de ahorro.
 *
 * - Activa: muestra progreso, días restantes, cálculo "ahorra X/mes"
 *           y botones de Abonar + Editar
 * - Completada: estilo "trophy", monto alcanzado y fecha de completion
 *
 * Cálculo de "ahorra por mes":
 *   remaining / (daysLeft / 30)
 * Es una estimación lineal — útil para tener un norte mental.
 */
export function GoalCard({
  goal,
  onAddContribution,
  onEdit,
}: {
  goal: SavingsGoal
  onAddContribution?: () => void
  onEdit?: () => void
}) {
  const target = Number(goal.target_amount)
  const current = Number(goal.current_amount)
  const ratio = clamp(target > 0 ? current / target : 0, 0, 1)
  const remaining = Math.max(0, target - current)
  const isCompleted = !!goal.completed_at

  /* ---------- Variant: completada ---------- */
  if (isCompleted) {
    return (
      <div className="rounded-2xl border border-income/30 bg-income/10 p-4 flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-income/15 flex items-center justify-center text-2xl flex-shrink-0">
          {goal.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-semibold text-sm truncate">{goal.name}</p>
            <Trophy className="w-3.5 h-3.5 text-income flex-shrink-0" />
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatCOP(target)} alcanzados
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
  const days = goal.deadline ? daysUntil(goal.deadline) : null
  const isPastDeadline = days !== null && days < 0
  const isUrgent = days !== null && days >= 0 && days <= 7

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-3">
      {/* Header */}
      <header className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center text-2xl flex-shrink-0">
          {goal.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{goal.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground font-medium">{formatCOP(current)}</span>{' '}
            / {formatCOP(target)}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-sm font-bold text-primary tabular-nums">
            {formatPercent(ratio)}
          </p>
        </div>
      </header>

      {/* Barra */}
      <div className="h-2 rounded-full overflow-hidden bg-primary/15">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${ratio * 100}%` }}
        />
      </div>

      {/* Cálculo & deadline */}
      <div className="space-y-1.5">
        {goal.deadline && (
          <p
            className={cn(
              'flex items-center gap-1.5 text-xs',
              isPastDeadline
                ? 'text-expense font-medium'
                : isUrgent
                  ? 'text-amber-500 font-medium'
                  : 'text-muted-foreground',
            )}
          >
            {isPastDeadline || isUrgent ? (
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
            ) : (
              <Calendar className="w-3.5 h-3.5" />
            )}
            {isPastDeadline
              ? `Pasaste ${Math.abs(days!)} día${Math.abs(days!) === 1 ? '' : 's'} la fecha`
              : days === 0
                ? 'Vence hoy'
                : `Faltan ${days} día${days === 1 ? '' : 's'}`}
          </p>
        )}

        {days !== null && days > 0 && remaining > 0 && (
          <p className="text-xs text-muted-foreground">
            Ahorra{' '}
            <strong className="text-foreground tabular-nums">
              {formatCOP(remaining / Math.max(1, days / 30))}
            </strong>{' '}
            / mes para llegar a tiempo
          </p>
        )}

        {!goal.deadline && remaining > 0 && (
          <p className="text-xs text-muted-foreground">
            Te faltan{' '}
            <strong className="text-foreground tabular-nums">
              {formatCOP(remaining)}
            </strong>{' '}
            para completarla
          </p>
        )}
      </div>

      {/* Acciones */}
      <div className="flex gap-2 pt-1">
        {onAddContribution && (
          <Button
            onClick={onAddContribution}
            size="sm"
            className="flex-1 h-9"
          >
            <Plus className="w-3.5 h-3.5" />
            Abonar
          </Button>
        )}
        {onEdit && (
          <Button
            onClick={onEdit}
            variant="outline"
            size="sm"
            className="h-9"
            aria-label="Editar meta"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </div>
  )
}
