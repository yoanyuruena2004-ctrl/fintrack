import { useState } from 'react'
import { ArrowLeft, Plus, Target, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { GoalCard } from '@/components/goals/GoalCard'
import { GoalSheet } from '@/components/goals/GoalSheet'
import { ContributionSheet } from '@/components/goals/ContributionSheet'

import { useSavingsGoals } from '@/hooks/useSavingsGoals'
import type { SavingsGoal } from '@/types/database'

export default function SavingsPage() {
  const { activeGoals, completedGoals, isLoading, error } = useSavingsGoals()
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [creating, setCreating] = useState(false)
  const [contributing, setContributing] = useState<SavingsGoal | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)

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
            Metas de ahorro
          </h1>
          <p className="text-xs text-muted-foreground">
            {isLoading
              ? 'Cargando…'
              : activeGoals.length === 0 && completedGoals.length === 0
                ? 'Sin metas aún'
                : `${activeGoals.length} activa${activeGoals.length === 1 ? '' : 's'}${
                    completedGoals.length > 0
                      ? ` · ${completedGoals.length} completada${completedGoals.length === 1 ? '' : 's'}`
                      : ''
                  }`}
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
      ) : activeGoals.length === 0 && completedGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Crea tu primera meta"
          description="Define qué quieres ahorrar y para cuándo. Te ayudamos a calcular cuánto guardar cada mes."
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4" />
              Nueva meta
            </Button>
          }
        />
      ) : (
        <>
          {/* Activas */}
          {activeGoals.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-muted-foreground px-1">
                Activas
              </h2>
              {activeGoals.map((g) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  onAddContribution={() => setContributing(g)}
                  onEdit={() => setEditing(g)}
                />
              ))}
            </section>
          )}

          {/* CTA agregar */}
          <Button
            onClick={() => setCreating(true)}
            variant="outline"
            className="w-full h-12"
          >
            <Plus className="w-4 h-4" />
            Nueva meta
          </Button>

          {/* Completadas */}
          {completedGoals.length > 0 && (
            <section className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCompleted((v) => !v)}
                className="flex items-center gap-2 text-sm font-semibold text-muted-foreground px-1 hover:text-foreground transition-colors"
              >
                <Trophy className="w-4 h-4 text-income" />
                Completadas ({completedGoals.length})
                <span className="text-xs">{showCompleted ? '▲' : '▼'}</span>
              </button>

              {showCompleted &&
                completedGoals.map((g) => (
                  <GoalCard key={g.id} goal={g} onEdit={() => setEditing(g)} />
                ))}
            </section>
          )}
        </>
      )}

      {/* Sheets */}
      <GoalSheet open={creating} onOpenChange={setCreating} />
      <GoalSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        goal={editing}
      />
      <ContributionSheet
        goal={contributing}
        onOpenChange={(open) => !open && setContributing(null)}
      />
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[180px] rounded-2xl" />
      ))}
    </div>
  )
}
