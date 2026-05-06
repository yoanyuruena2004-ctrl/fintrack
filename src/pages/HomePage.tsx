import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, ChevronRight, Wallet } from 'lucide-react'

import { useAuthStore, selectDisplayName } from '@/stores/auth'
import { useDashboard } from '@/hooks/useDashboard'
import { formatCOP } from '@/lib/format'
import { cn } from '@/lib/utils'

import { TransactionListItem } from '@/components/TransactionListItem'
import { EmptyState } from '@/components/EmptyState'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { BudgetProgressBar } from '@/components/dashboard/BudgetProgressBar'
import { ActiveGoalsCard } from '@/components/dashboard/ActiveGoalsCard'
import { DebtsSummaryCard } from '@/components/dashboard/DebtsSummaryCard'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'

export default function HomePage() {
  const displayName = useAuthStore(selectDisplayName)
  const profile = useAuthStore((s) => s.profile)
  const { data, isLoading, error } = useDashboard()

  // Loading state — solo en la primera carga
  if (isLoading) return <DashboardSkeleton />

  // Error state
  if (error) {
    return (
      <div className="p-5">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">No pudimos cargar el dashboard</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      </div>
    )
  }

  const balanceColor =
    data.monthBalance > 0
      ? 'text-income'
      : data.monthBalance < 0
        ? 'text-expense'
        : 'text-foreground'

  return (
    <div className="p-5 space-y-5">
      {/* Header con saludo + avatar */}
      <header className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">¡Hola,</p>
          <h1 className="text-2xl font-bold tracking-tight truncate">
            {displayName}!
          </h1>
        </div>
        <Link
          to="/profile"
          className="w-11 h-11 rounded-full bg-primary/15 overflow-hidden flex items-center justify-center text-primary font-bold flex-shrink-0"
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{displayName[0]?.toUpperCase()}</span>
          )}
        </Link>
      </header>

      {/* Balance del mes */}
      <section className="rounded-2xl border bg-card p-5 space-y-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
          Balance del mes
        </p>
        <p className={cn('text-3xl font-extrabold tabular-nums', balanceColor)}>
          {formatCOP(data.monthBalance)}
        </p>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <BalanceRow
            label="Ingresos"
            amount={data.monthIncome}
            variant="income"
            icon={ArrowDownRight}
          />
          <BalanceRow
            label="Gastos"
            amount={data.monthExpense}
            variant="expense"
            icon={ArrowUpRight}
          />
        </div>
      </section>

      {/* 3 KPIs rápidos */}
      <section className="grid grid-cols-3 gap-3">
        <KpiCard label="Hoy" amount={data.todaySpent} />
        <KpiCard label="Semana" amount={data.weekSpent} />
        <KpiCard label="Mes" amount={data.monthSpent} />
      </section>

      {/* Barra de presupuesto */}
      <section>
        <BudgetProgressBar
          limit={data.totalBudgetLimit}
          spent={data.totalBudgetSpent}
        />
      </section>

      {/* Metas de ahorro */}
      <section>
        <ActiveGoalsCard />
      </section>

      {/* Deudas */}
      <section>
        <DebtsSummaryCard />
      </section>

      {/* Últimas transacciones */}
      <section>
        <div className="flex items-center justify-between mb-2 px-1">
          <h2 className="text-sm font-semibold">Últimos movimientos</h2>
          <Link
            to="/transactions"
            className="text-xs text-primary font-medium flex items-center gap-0.5 hover:underline"
          >
            Ver todos
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data.recentTransactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Sin movimientos aún"
            description="Toca el botón + abajo para registrar tu primera transacción."
            className="py-8"
          />
        ) : (
          <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
            {data.recentTransactions.map((t) => (
              <TransactionListItem key={t.id} transaction={t} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function BalanceRow({
  label,
  amount,
  variant,
  icon: Icon,
}: {
  label: string
  amount: number
  variant: 'income' | 'expense'
  icon: typeof ArrowDownRight
}) {
  const color = variant === 'income' ? 'text-income' : 'text-expense'
  const bg = variant === 'income' ? 'bg-income/15' : 'bg-expense/15'
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
          bg,
        )}
      >
        <Icon className={cn('w-4 h-4', color)} strokeWidth={2.5} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className={cn('text-sm font-semibold tabular-nums truncate', color)}>
          {formatCOP(amount)}
        </p>
      </div>
    </div>
  )
}
