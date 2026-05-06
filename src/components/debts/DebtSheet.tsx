import { useEffect, useMemo, useState } from 'react'
import { Loader2, Trash2, Calendar as CalendarIcon, Percent } from 'lucide-react'
import { toast } from 'sonner'

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import {
  useCreateDebt,
  useUpdateDebt,
  useDeleteDebt,
} from '@/hooks/useDebtMutations'

import { formatCOP } from '@/lib/format'
import { toIsoDate, startOfToday } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { Debt, DebtType } from '@/types/database'

const MAX_DIGITS = 12

const TYPE_TABS: ReadonlyArray<{ value: DebtType; label: string; emoji: string }> = [
  { value: 'owed_to_me', label: 'Me deben', emoji: '←' },
  { value: 'i_owe', label: 'Yo debo', emoji: '→' },
] as const

export function DebtSheet({
  open,
  onOpenChange,
  debt,
  defaultType,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Si se pasa, modo edit. */
  debt?: Debt | null
  /** Tipo por defecto en modo create */
  defaultType?: DebtType
}) {
  const isEdit = !!debt

  const [type, setType] = useState<DebtType>(defaultType ?? 'i_owe')
  const [name, setName] = useState('')
  const [amountStr, setAmountStr] = useState('0')
  const [dueDate, setDueDate] = useState('')
  const [interestStr, setInterestStr] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { run: createDebt, isLoading: creating } = useCreateDebt()
  const { run: updateDebt, isLoading: updating } = useUpdateDebt()
  const { run: deleteDebt, isLoading: deleting } = useDeleteDebt()

  const saving = creating || updating

  // Pre-fill en edit
  useEffect(() => {
    if (open && debt) {
      setType(debt.type)
      setName(debt.name)
      setAmountStr(String(Math.round(Number(debt.total_amount))))
      setDueDate(debt.due_date ?? '')
      setInterestStr(
        debt.interest_rate !== null ? String(Number(debt.interest_rate)) : '',
      )
    }
  }, [open, debt])

  // Reset al cerrar (solo create)
  useEffect(() => {
    if (!open && !isEdit) {
      const t = setTimeout(() => {
        setType(defaultType ?? 'i_owe')
        setName('')
        setAmountStr('0')
        setDueDate('')
        setInterestStr('')
      }, 200)
      return () => clearTimeout(t)
    }
  }, [open, isEdit, defaultType])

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

  const totalAmount = useMemo(() => Number(amountStr), [amountStr])
  const interestNum = interestStr === '' ? null : Number(interestStr)
  const interestValid = interestNum === null || (interestNum >= 0 && interestNum < 1000)
  const canSave =
    !saving && name.trim().length >= 2 && totalAmount > 0 && interestValid

  async function handleSave() {
    if (!canSave) return

    const payload = {
      name: name.trim(),
      total_amount: totalAmount,
      type,
      due_date: dueDate || null,
      interest_rate: interestNum,
    }

    if (isEdit && debt) {
      const { error } = await updateDebt(debt.id, payload)
      if (error) {
        toast.error(`No se pudo actualizar: ${error}`)
        return
      }
      toast.success('Deuda actualizada')
    } else {
      const { error } = await createDebt(payload)
      if (error) {
        toast.error(`No se pudo guardar: ${error}`)
        return
      }
      toast.success(`Deuda "${name.trim()}" creada`)
    }
    onOpenChange(false)
  }

  async function handleDelete() {
    if (!debt) return
    const { error } = await deleteDebt(debt.id)
    if (error) {
      toast.error(`No se pudo eliminar: ${error}`)
      return
    }
    toast.success('Deuda eliminada')
    setConfirmDelete(false)
    onOpenChange(false)
  }

  const accentColor =
    type === 'owed_to_me' ? 'text-income' : 'text-expense'

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-3xl h-[92vh] max-h-[92vh] p-0 flex flex-col gap-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="px-5 pt-4 pb-3 flex flex-col gap-3">
            <div className="self-center w-10 h-1 rounded-full bg-muted" />
            <SheetTitle>
              {isEdit ? 'Editar deuda' : 'Nueva deuda'}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Selecciona si te deben o si tú debes, y registra los detalles.
            </SheetDescription>

            {/* Tabs de tipo (solo en modo create — en edit la dirección no cambia) */}
            {!isEdit && (
              <div className="flex bg-muted/40 rounded-xl p-1 gap-1">
                {TYPE_TABS.map((tab) => {
                  const isActive = type === tab.value
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setType(tab.value)}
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
                      <span className="font-bold">{tab.emoji}</span>
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            )}
          </header>

          {/* Amount display */}
          <div className="px-5 py-2 text-center">
            <p
              className={cn(
                'text-3xl font-extrabold tabular-nums tracking-tight',
                accentColor,
              )}
            >
              {formatCOP(totalAmount)}
            </p>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mt-1">
              Monto total
            </p>
          </div>

          {/* Form scrolleable */}
          <div className="flex-1 overflow-y-auto pb-2 space-y-4 px-5">
            {/* Nombre */}
            <div className="space-y-1.5">
              <Label htmlFor="debt-name">
                {type === 'owed_to_me' ? '¿Quién te debe?' : '¿A quién le debes?'}
              </Label>
              <Input
                id="debt-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  type === 'owed_to_me' ? 'Ej: Juan, mamá...' : 'Ej: Banco, tarjeta...'
                }
                maxLength={60}
                className="h-11"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Due date */}
              <div className="space-y-1.5">
                <Label htmlFor="debt-due">Fecha límite</Label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="debt-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={toIsoDate(startOfToday())}
                    className="h-11 pl-9 text-sm"
                  />
                </div>
              </div>

              {/* Interest rate */}
              <div className="space-y-1.5">
                <Label htmlFor="debt-interest">Interés (%)</Label>
                <div className="relative">
                  <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    id="debt-interest"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    value={interestStr}
                    onChange={(e) => setInterestStr(e.target.value)}
                    placeholder="0"
                    className="h-11 pl-9 text-sm"
                  />
                </div>
              </div>
            </div>

            {!interestValid && (
              <p className="text-xs text-destructive">
                Interés debe ser entre 0 y 999
              </p>
            )}

            {/* Eliminar */}
            {isEdit && (
              <div className="pt-2">
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deleting}
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar deuda
                </Button>
              </div>
            )}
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
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Guardando…
                </>
              ) : (
                <>{isEdit ? 'Actualizar' : 'Crear deuda'}</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta deuda?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará el registro y todos los abonos. Esta acción no se puede
              deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Eliminando…
                </>
              ) : (
                'Eliminar'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
