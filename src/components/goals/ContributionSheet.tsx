import { useEffect, useMemo, useState } from 'react'
import { Loader2, PartyPopper } from 'lucide-react'
import { toast } from 'sonner'

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import { useAddContribution } from '@/hooks/useSavingsGoalMutations'
import { formatCOP, clamp } from '@/lib/format'
import type { SavingsGoal } from '@/types/database'

const MAX_DIGITS = 12

/**
 * Sheet de "registrar abono" — numpad rápido + chips de montos sugeridos.
 *
 * Si el abono completa la meta, muestra toast festivo y emoji 🎉.
 */
export function ContributionSheet({
  goal,
  onOpenChange,
}: {
  /** Meta a la que se abona. null cierra el sheet. */
  goal: SavingsGoal | null
  onOpenChange: (open: boolean) => void
}) {
  const open = goal !== null
  const [amountStr, setAmountStr] = useState('0')
  const { run: addContribution, isLoading } = useAddContribution()

  // Reset al cerrar
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => setAmountStr('0'), 200)
      return () => clearTimeout(t)
    }
  }, [open])

  function handleDigit(d: string) {
    setAmountStr((prev) => {
      const candidate = prev === '0' ? d : prev + d
      if (candidate.replace(/^0+/, '').length > MAX_DIGITS) return prev
      return candidate.replace(/^0+(\d)/, '$1')
    })
  }
  function handleBackspace() {
    setAmountStr((prev) => {
      const next = prev.slice(0, -1)
      return next === '' ? '0' : next
    })
  }

  const amount = useMemo(() => Number(amountStr), [amountStr])
  const remaining = goal
    ? Math.max(0, Number(goal.target_amount) - Number(goal.current_amount))
    : 0

  const ratio = goal
    ? clamp((Number(goal.current_amount) + amount) / Number(goal.target_amount), 0, 1)
    : 0

  const canSave = amount > 0 && !isLoading && goal !== null

  // Sugerencias rápidas: 50K, 100K, "todo lo que falta"
  const suggestions = useMemo(() => {
    if (!goal) return []
    const arr: { label: string; value: number }[] = [
      { label: '$50K', value: 50_000 },
      { label: '$100K', value: 100_000 },
      { label: '$200K', value: 200_000 },
    ]
    if (remaining > 0 && !arr.find((s) => s.value === remaining)) {
      arr.push({ label: `Completar ${formatCOP(remaining)}`, value: remaining })
    }
    return arr
  }, [goal, remaining])

  async function handleSave() {
    if (!canSave || !goal) return
    const { error, completed } = await addContribution(goal.id, amount)
    if (error) {
      toast.error(`No se pudo abonar: ${error}`)
      return
    }
    if (completed) {
      toast.success(`🎉 ¡Lograste tu meta "${goal.name}"!`, { duration: 5000 })
    } else {
      toast.success(`Abono de ${formatCOP(amount)} registrado`)
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-3xl h-[88vh] max-h-[88vh] p-0 flex flex-col gap-0"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <header className="px-5 pt-4 pb-3 flex flex-col gap-2">
          <div className="self-center w-10 h-1 rounded-full bg-muted" />
          {goal && (
            <div className="flex items-center gap-3">
              <span className="text-3xl">{goal.emoji}</span>
              <div className="min-w-0">
                <SheetTitle className="text-left">{goal.name}</SheetTitle>
                <SheetDescription className="text-left">
                  {formatCOP(Number(goal.current_amount))} de{' '}
                  {formatCOP(Number(goal.target_amount))}
                </SheetDescription>
              </div>
            </div>
          )}

          {/* Mini barra de progreso PROYECTADA con el abono actual */}
          <div className="h-1.5 rounded-full bg-primary/15 overflow-hidden mt-1">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </header>

        <div className="px-5 py-3 text-center">
          <p className="text-4xl font-extrabold tabular-nums tracking-tight text-primary">
            {formatCOP(amount)}
          </p>
          {amount > remaining && remaining > 0 && (
            <p className="text-xs text-amber-500 mt-1 flex items-center justify-center gap-1">
              <PartyPopper className="w-3.5 h-3.5" />
              Te pasas por {formatCOP(amount - remaining)} — meta completada
            </p>
          )}
        </div>

        {/* Sugerencias rápidas */}
        <div className="flex-1 overflow-y-auto space-y-3 pb-2">
          <div className="px-5 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Montos rápidos
            </p>
            <div className="flex gap-2 flex-wrap">
              {suggestions.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setAmountStr(String(s.value))}
                  className="px-3 h-8 rounded-full text-xs font-medium bg-muted/60 hover:bg-muted text-foreground transition-colors active:scale-95"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky keypad + save */}
        <div className="px-4 pb-3 pt-2 border-t border-border/50 bg-popover space-y-3">
          <NumericKeypad onDigit={handleDigit} onBackspace={handleBackspace} />
          <Button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            size="lg"
            className="w-full h-12 text-base font-semibold"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Abonando…
              </>
            ) : (
              <>Abonar {amount > 0 ? formatCOP(amount) : ''}</>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
