import { useState } from 'react'
import { ArrowLeft, Plus, Wallet, Trophy, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { DebtCard } from '@/components/debts/DebtCard'
import { DebtSheet } from '@/components/debts/DebtSheet'
import { PaymentSheet } from '@/components/debts/PaymentSheet'

import { useDebts } from '@/hooks/useDebts'
import { formatCOP } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Debt, DebtType } from '@/types/database'

const TABS: ReadonlyArray<{ value: DebtType; label: string }> = [
  { value: 'owed_to_me', label: 'Me deben' },
  { value: 'i_owe', label: 'Yo debo' },
] as const

export default function DebtsPage() {
  const [activeTab, setActiveTab] = useState<DebtType>('i_owe')
  const [editing, setEditing] = useState<Debt | null>(null)
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState<Debt | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)

  const {
    getDebtsByType,
    totalOwedToMeActive,
    totalIOweActive,
    netPosition,
    isLoading,
    error,
  } = useDebts()

  const tabData = getDebtsByType(activeTab)
  const isEmpty = tabData.active.length === 0 && tabData.completed.length === 0

  return (
    <div className="px-5 py-5 space-y-5">
      {/* Header */}
      <header className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Volver">
          <Link to="/">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight leading-tight">
            Deudas
          </h1>
          <p className="text-xs text-muted-foreground">
            Lleva control de lo que te deben y lo que debes.
          </p>
        </div>
      </header>

      {/* Resumen general (siempre visible) */}
      {!isLoading && !error && (
        <section className="rounded-2xl border bg-card p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <SummaryStat
              icon={ArrowDownLeft}
              label="Me deben"
              value={totalOwedToMeActive}
              variant="income"
            />
            <SummaryStat
              icon={ArrowUpRight}
              label="Yo debo"
              value={totalIOweActive}
              variant="expense"
            />
          </div>
          <div className="border-t border-border/50 pt-3 flex items-baseline justify-between">
            <p className="text-xs text-muted-foreground font-medium">
              Posición neta
            </p>
            <p
              className={cn(
                'text-base font-bold tabular-nums',
                netPosition >= 0 ? 'text-income' : 'text-expense',
              )}
            >
              {netPosition >= 0 ? '+' : '−'}
              {formatCOP(Math.abs(netPosition))}
            </p>
          </div>
        </section>
      )}

      {/* Tabs */}
      <div className="flex bg-muted/40 rounded-xl p-1 gap-1">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.value
          const tabActiveDebts = getDebtsByType(tab.value).active.length
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setActiveTab(tab.value)
                setShowCompleted(false)
              }}
              className={cn(
                'flex-1 py-2 rounded-lg text-sm font-medium',
                'transition-all duration-150 active:scale-95',
                'flex items-center justify-center gap-1.5',
                isActive
                  ? 'bg-card shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              aria-pressed={isActive}
            >
              {tab.label}
              {tabActiveDebts > 0 && (
                <span
                  className={cn(
                    'px-1.5 rounded-full text-[10px] font-bold',
                    isActive ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {tabActiveDebts}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <PageSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">Error al cargar</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={Wallet}
          title={
            activeTab === 'owed_to_me'
              ? 'Nadie te debe'
              : 'No tienes deudas'
          }
          description={
            activeTab === 'owed_to_me'
              ? 'Cuando le prestes a alguien, regístralo aquí para no olvidarlo.'
              : 'Cuando pidas prestado, llévalo aquí para tener control.'
          }
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4" />
              Registrar deuda
            </Button>
          }
        />
      ) : (
        <>
          {/* Activas */}
          {tabData.active.length > 0 && (
            <section className="space-y-2.5">
              {tabData.active.map((d) => (
                <DebtCard
                  key={d.id}
                  debt={d}
                  onAddPayment={() => setPaying(d)}
                  onEdit={() => setEditing(d)}
                />
              ))}
            </section>
          )}

          <Button
            onClick={() => setCreating(true)}
            variant="outline"
            className="w-full h-12"
          >
            <Plus className="w-4 h-4" />
            Nueva deuda
          </Button>

          {tabData.completed.length > 0 && (
            <section className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCompleted((v) => !v)}
                className="flex items-center gap-2 text-sm font-semibold text-muted-foreground px-1 hover:text-foreground transition-colors"
              >
                <Trophy className="w-4 h-4 text-income" />
                Saldadas ({tabData.completed.length})
                <span className="text-xs">{showCompleted ? '▲' : '▼'}</span>
              </button>

              {showCompleted &&
                tabData.completed.map((d) => (
                  <DebtCard key={d.id} debt={d} onEdit={() => setEditing(d)} />
                ))}
            </section>
          )}
        </>
      )}

      {/* Sheets */}
      <DebtSheet
        open={creating}
        onOpenChange={setCreating}
        defaultType={activeTab}
      />
      <DebtSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        debt={editing}
      />
      <PaymentSheet
        debt={paying}
        onOpenChange={(open) => !open && setPaying(null)}
      />
    </div>
  )
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  variant,
}: {
  icon: typeof ArrowDownLeft
  label: string
  value: number
  variant: 'income' | 'expense'
}) {
  const color = variant === 'income' ? 'text-income' : 'text-expense'
  const bg = variant === 'income' ? 'bg-income/15' : 'bg-expense/15'
  return (
    <div className="space-y-1">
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
      <p className={cn('text-base font-bold tabular-nums', color)}>
        {formatCOP(value)}
      </p>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[170px] rounded-2xl" />
      ))}
    </div>
  )
}
