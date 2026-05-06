import { useEffect, useMemo, useState } from 'react'
import { Loader2, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import { useAddPayment } from '@/hooks/useDebtMutations'
import { formatCOP, clamp } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Debt } from '@/types/database'

const MAX_DIGITS = 12

/**
 * Sheet para registrar un pago/cobro parcial.
 * Análogo a ContributionSheet de savings goals.
 */
export function PaymentSheet({
  debt,
  onOpenChange,
}: {
  debt: Debt | null
  onOpenChange: (open: boolean) => void
}) {
  const open = debt !== null
  const [amountStr, setAmountStr] = useState('0')
  const { run: addPayment, isLoading } = useAddPayment()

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
  const remaining = debt
    ? Math.max(0, Number(debt.total_amount) - Number(debt.paid_amount))
    : 0

  const isOwedToMe = debt?.type === 'owed_to_me'
  const accentColor = isOwedToMe ? 'text-income' : 'text-expense'
  const action = isOwedToMe ? 'Cobrar' : 'Pagar'
  const actionPast = isOwedToMe ? 'Cobro' : 'Pago'

  const ratio = debt
    ? clamp(
        (Number(debt.paid_amount) + amount) / Number(debt.total_amount),
        0,
        1,
      )
    : 0

  const canSave = amount > 0 && !isLoading && debt !== null

  const suggestions = useMemo(() => {
    if (!debt) return []
    const arr: { label: string; value: number }[] = [
      { label: '$50K', value: 50_000 },
      { label: '$100K', value: 100_000 },
      { label: '$500K', value: 500_000 },
    ]
    if (remaining > 0 && !arr.find((s) => s.value === remaining)) {
      arr.push({
        label: `Saldar ${formatCOP(remaining)}`,
        value: remaining,
      })
    }
    return arr
  }, [debt, remaining])

  async function handleSave() {
    if (!canSave || !debt) return
    const { error, completed } = await addPayment(debt.id, amount)
    if (error) {
      toast.error(`No se pudo registrar: ${error}`)
      return
    }
    if (completed) {
      toast.success(
        `🎉 Deuda "${debt.name}" ${isOwedToMe ? 'cobrada' : 'saldada'} completamente`,
        { duration: 5000 },
      )
    } else {
      toast.success(`${actionPast} de ${formatCOP(amount)} registrado`)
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
          {debt && (
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center text-base font-bold',
                  isOwedToMe ? 'bg-income/15 text-income' : 'bg-expense/15 text-expense',
                )}
              >
                {isOwedToMe ? '←' : '→'}
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-left">{debt.name}</SheetTitle>
                <SheetDescription className="text-left">
                  Pendiente: {formatCOP(remaining)} de {formatCOP(Number(debt.total_amount))}
                </SheetDescription>
              </div>
            </div>
          )}

          <div
            className={cn(
              'h-1.5 rounded-full overflow-hidden mt-1',
              isOwedToMe ? 'bg-income/15' : 'bg-expense/15',
            )}
          >
            <div
              className={cn(
                'h-full transition-all duration-300',
                isOwedToMe ? 'bg-income' : 'bg-expense',
              )}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </header>

        <div className="px-5 py-3 text-center">
          <p
            className={cn(
              'text-4xl font-extrabold tabular-nums tracking-tight',
              accentColor,
            )}
          >
            {formatCOP(amount)}
          </p>
          {amount > remaining && remaining > 0 && (
            <p className="text-xs text-amber-500 mt-1 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Te pasas por {formatCOP(amount - remaining)} — deuda saldada
            </p>
          )}
        </div>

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
                Registrando…
              </>
            ) : (
              <>
                {action} {amount > 0 ? formatCOP(amount) : ''}
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
