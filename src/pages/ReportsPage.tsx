import { useState } from 'react'
import { TrendingUp, TrendingDown, Wallet } from 'lucide-react'

import { MonthNavigator } from '@/components/MonthNavigator'
import { ExpenseByCategoryChart } from '@/components/reports/ExpenseByCategoryChart'
import { IncomeVsExpenseChart } from '@/components/reports/IncomeVsExpenseChart'
import { DailyBalanceChart } from '@/components/reports/DailyBalanceChart'
import { ShareReportCard } from '@/components/reports/ShareReportCard'
import { Skeleton } from '@/components/ui/skeleton'

import { useReports } from '@/hooks/useReports'
import { currentPeriod } from '@/lib/dates'
import { formatCOP } from '@/lib/format'
import { cn } from '@/lib/utils'

export default function ReportsPage() {
  const [period, setPeriod] = useState(() => currentPeriod())
  const { data, isLoading, error } = useReports(period)

  return (
    <div className="px-5 py-5 space-y-5">
      {/* Header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Reportes</h1>
        <p className="text-sm text-muted-foreground">
          Visualiza tus finanzas con gráficas.
        </p>
      </header>

      {/* Selector de mes */}
      <MonthNavigator
        month={period.month}
        year={period.year}
        onChange={(month, year) => setPeriod({ month, year })}
      />

      {/* Resumen del mes (3 cards) */}
      <section className="grid grid-cols-3 gap-3">
        <SummaryCard
          icon={TrendingUp}
          label="Ingresos"
          value={data.totals.income}
          variant="income"
          loading={isLoading}
        />
        <SummaryCard
          icon={TrendingDown}
          label="Gastos"
          value={data.totals.expense}
          variant="expense"
          loading={isLoading}
        />
        <SummaryCard
          icon={Wallet}
          label="Balance"
          value={data.totals.balance}
          variant={data.totals.balance >= 0 ? 'income' : 'expense'}
          loading={isLoading}
        />
      </section>

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">Error al cargar</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      )}

      {/* Chart 1: Distribución por categoría */}
      <ChartSection title="Gastos por categoría" subtitle="Mes seleccionado">
        {isLoading ? (
          <Skeleton className="h-[200px] rounded-lg" />
        ) : (
          <ExpenseByCategoryChart slices={data.expensesByCategory} />
        )}
      </ChartSection>

      {/* Chart 2: Últimos 6 meses */}
      <ChartSection
        title="Ingresos vs Gastos"
        subtitle="Últimos 6 meses (incluye seleccionado)"
      >
        {isLoading ? (
          <Skeleton className="h-[220px] rounded-lg" />
        ) : (
          <IncomeVsExpenseChart data={data.last6Months} />
        )}
      </ChartSection>

      {/* Chart 3: Balance diario */}
      <ChartSection
        title="Balance día a día"
        subtitle="Acumulado desde el día 1"
      >
        {isLoading ? (
          <Skeleton className="h-[200px] rounded-lg" />
        ) : (
          <DailyBalanceChart points={data.dailyBalance} />
        )}
      </ChartSection>

      {/* Share */}
      {!isLoading && (
        <ShareReportCard month={period.month} year={period.year} data={data} />
      )}
    </div>
  )
}

function ChartSection({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 space-y-4">
      <header>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </header>
      {children}
    </section>
  )
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  variant,
  loading,
}: {
  icon: typeof TrendingUp
  label: string
  value: number
  variant: 'income' | 'expense'
  loading: boolean
}) {
  const color = variant === 'income' ? 'text-income' : 'text-expense'
  const bg = variant === 'income' ? 'bg-income/15' : 'bg-expense/15'
  return (
    <div className="rounded-xl border bg-card p-3 space-y-1.5">
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            'w-6 h-6 rounded-md flex items-center justify-center',
            bg,
          )}
        >
          <Icon className={cn('w-3 h-3', color)} strokeWidth={2.5} />
        </div>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
          {label}
        </p>
      </div>
      {loading ? (
        <Skeleton className="h-4 w-16" />
      ) : (
        <p className={cn('text-sm font-bold tabular-nums truncate', color)}>
          {formatCOP(value)}
        </p>
      )}
    </div>
  )
}
