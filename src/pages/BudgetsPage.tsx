import { useState } from 'react'
import { ArrowLeft, Plus, Wallet, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { BudgetItem } from '@/components/budgets/BudgetItem'
import { BudgetSheet } from '@/components/budgets/BudgetSheet'

import { useBudgets } from '@/hooks/useBudgets'
import { formatCOP, formatPercent, clamp } from '@/lib/format'
import { formatPeriod } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { BudgetWithCategory } from '@/types/database'

export default function BudgetsPage() {
  const { budgets, summary, isLoading, error, period } = useBudgets()
  const [editing, setEditing] = useState<BudgetWithCategory | null>(null)
  const [creating, setCreating] = useState(false)

  const existingCategoryIds = budgets.map((b) => b.category_id)

  const ratio = clamp(summary.ratio, 0, 1.5)
  const visualWidth = Math.min(ratio * 100, 100)
  let summaryBarColor = 'bg-income'
  let summaryTrackColor = 'bg-income/15'
  if (ratio > 0.9) {
    summaryBarColor = 'bg-expense'
    summaryTrackColor = 'bg-expense/15'
  } else if (ratio > 0.7) {
    summaryBarColor = 'bg-amber-500'
    summaryTrackColor = 'bg-amber-500/15'
  }

  return (
    <div className="px-5 py-5 space-y-5">
      {/* Header con botón back */}
      <header className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Volver">
          <Link to="/">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight leading-tight">
            Presupuestos
          </h1>
          <p className="text-xs text-muted-foreground">
            {formatPeriod(period.month, period.year)}
          </p>
        </div>
      </header>

      {isLoading ? (
        <PageSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">Error al cargar</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Sin presupuestos aún"
          description="Define un límite mensual por categoría para llevar control de tus gastos."
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4" />
              Crear primer presupuesto
            </Button>
          }
        />
      ) : (
        <>
          {/* Resumen general */}
          <section className="rounded-2xl border bg-card p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-semibold">Total del mes</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatCOP(summary.totalSpent)} /{' '}
                <span className="font-medium">{formatCOP(summary.totalLimit)}</span>
              </p>
            </div>

            <div className={cn('h-2.5 rounded-full overflow-hidden', summaryTrackColor)}>
              <div
                className={cn('h-full rounded-full transition-all duration-500', summaryBarColor)}
                style={{ width: `${visualWidth}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <SummaryStat
                label="Gastado"
                value={formatCOP(summary.totalSpent)}
                accent="text-foreground"
              />
              <SummaryStat
                label="Disponible"
                value={formatCOP(summary.totalAvailable)}
                accent={
                  summary.totalAvailable < 0 ? 'text-expense' : 'text-income'
                }
              />
              <SummaryStat
                label="Usado"
                value={formatPercent(ratio)}
                accent={
                  ratio > 0.9
                    ? 'text-expense'
                    : ratio > 0.7
                      ? 'text-amber-500'
                      : 'text-income'
                }
              />
            </div>

            {summary.overBudgetCount > 0 && (
              <p className="text-xs text-expense flex items-center gap-1.5 pt-1 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.25} />
                {summary.overBudgetCount} categoría
                {summary.overBudgetCount > 1 ? 's' : ''} pasaron el límite
              </p>
            )}
          </section>

          {/* Lista de budgets */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground px-1">
              Por categoría
            </h2>
            <div className="space-y-2.5">
              {budgets.map((b) => (
                <BudgetItem
                  key={b.id}
                  budget={b}
                  onClick={() => setEditing(b)}
                />
              ))}
            </div>
          </section>

          {/* CTA Agregar */}
          <Button
            onClick={() => setCreating(true)}
            variant="outline"
            className="w-full h-12"
          >
            <Plus className="w-4 h-4" />
            Agregar otro presupuesto
          </Button>
        </>
      )}

      {/* Sheet crear */}
      <BudgetSheet
        open={creating}
        onOpenChange={setCreating}
        month={period.month}
        year={period.year}
        existingBudgetCategoryIds={existingCategoryIds}
      />

      {/* Sheet editar */}
      <BudgetSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        budget={editing}
        month={period.month}
        year={period.year}
        existingBudgetCategoryIds={existingCategoryIds}
      />
    </div>
  )
}

function SummaryStat({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent: string
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
        {label}
      </p>
      <p className={cn('text-sm font-bold tabular-nums truncate', accent)}>
        {value}
      </p>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <Skeleton className="h-[160px] rounded-2xl" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[110px] rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
