import { useState } from 'react'
import { Filter, ListOrdered, SearchX } from 'lucide-react'

import { TransactionListItem } from '@/components/TransactionListItem'
import { TransactionFilters } from '@/components/transactions/TransactionFilters'
import { QuickAddSheet } from '@/components/QuickAddSheet'
import { EmptyState } from '@/components/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'

import { useCategories } from '@/hooks/useCategories'
import {
  useTransactionsList,
  type TransactionFilters as Filters,
} from '@/hooks/useTransactionsList'

import { currentPeriod } from '@/lib/dates'
import { formatDateLabel, formatCOP } from '@/lib/format'
import type { Transaction, TransactionWithCategory } from '@/types/database'

export default function TransactionsPage() {
  // Estado de filtros
  const [filters, setFilters] = useState<Filters>(() => {
    const cur = currentPeriod()
    return {
      month: cur.month,
      year: cur.year,
      type: null,
      categoryId: null,
      search: '',
    }
  })

  // Sheet de edición
  const [editing, setEditing] = useState<Transaction | null>(null)

  const { categories } = useCategories() // sin filtro, para los chips
  const { groups, summary, isLoading, error, filteredCount, totalCount } =
    useTransactionsList(filters)

  const hasFiltersActive =
    filters.type !== null || filters.categoryId !== null || filters.search.trim() !== ''

  return (
    <div className="px-5 py-5 space-y-5">
      {/* Header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Movimientos</h1>
        <p className="text-sm text-muted-foreground">
          {totalCount === 0
            ? 'Sin transacciones este mes.'
            : `${totalCount} transacción${totalCount === 1 ? '' : 'es'} este mes`}
        </p>
      </header>

      {/* Filtros */}
      <TransactionFilters
        month={filters.month}
        year={filters.year}
        type={filters.type}
        categoryId={filters.categoryId}
        search={filters.search}
        categories={categories}
        onMonthChange={(month, year) =>
          setFilters((f) => ({ ...f, month, year }))
        }
        onTypeChange={(type) => setFilters((f) => ({ ...f, type }))}
        onCategoryChange={(categoryId) =>
          setFilters((f) => ({ ...f, categoryId }))
        }
        onSearchChange={(search) => setFilters((f) => ({ ...f, search }))}
      />

      {/* Resumen del mes */}
      {!isLoading && totalCount > 0 && (
        <section className="grid grid-cols-3 gap-3">
          <SummaryCard label="Ingresos" value={summary.income} variant="income" />
          <SummaryCard label="Gastos" value={summary.expense} variant="expense" />
          <SummaryCard
            label="Balance"
            value={summary.balance}
            variant={
              summary.balance >= 0 ? 'income' : 'expense'
            }
          />
        </section>
      )}

      {/* Lista */}
      {isLoading ? (
        <ListSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">Error al cargar</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      ) : totalCount === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title="Sin transacciones"
          description="Toca el botón + para registrar tu primera transacción del mes."
        />
      ) : filteredCount === 0 ? (
        <EmptyState
          icon={hasFiltersActive ? SearchX : Filter}
          title="Nada coincide con tus filtros"
          description="Prueba a quitar la búsqueda, cambiar el tipo o la categoría."
        />
      ) : (
        <section className="space-y-4">
          {groups.map((group) => (
            <div key={group.date}>
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 px-1">
                {formatDateLabel(group.date)}
              </h2>
              <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
                {group.transactions.map((t) => (
                  <TransactionListItem
                    key={t.id}
                    transaction={t}
                    onClick={(tx: TransactionWithCategory) => setEditing(tx)}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Sheet de edición */}
      <QuickAddSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        transaction={editing}
      />
    </div>
  )
}

function SummaryCard({
  label,
  value,
  variant,
}: {
  label: string
  value: number
  variant: 'income' | 'expense'
}) {
  const color = variant === 'income' ? 'text-income' : 'text-expense'
  return (
    <div className="rounded-xl border bg-card p-3 space-y-0.5">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
        {label}
      </p>
      <p className={`text-sm font-bold tabular-nums truncate ${color}`}>
        {formatCOP(value)}
      </p>
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((g) => (
        <div key={g}>
          <Skeleton className="h-3 w-20 mb-2" />
          <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3">
                <Skeleton className="w-11 h-11 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
