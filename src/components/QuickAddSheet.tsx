import { useEffect, useMemo, useState } from 'react'
import { Loader2, Calendar as CalendarIcon, Trash2 } from 'lucide-react'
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

import { CategoryPicker } from '@/components/quick-add/CategoryPicker'
import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import { useCategories } from '@/hooks/useCategories'
import {
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
} from '@/hooks/useTransactionMutations'

import { formatCOP } from '@/lib/format'
import { toIsoDate, startOfToday } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type {
  TransactionType,
  CategoryType,
  Transaction,
} from '@/types/database'

const MAX_DIGITS = 12

const TABS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
  { value: 'transfer', label: 'Transfer.' },
] as const

/**
 * Sheet para registrar una transacción nueva (modo create) o editar una
 * existente (modo edit).
 *
 *   <QuickAddSheet open={open} onOpenChange={setOpen} />            ← create
 *   <QuickAddSheet open={open} onOpenChange={setOpen}              ← edit
 *      transaction={selected} />
 */
export function QuickAddSheet({
  open,
  onOpenChange,
  transaction,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Si se pasa, modo edición. Si no, modo create. */
  transaction?: Transaction | null
}) {
  const isEdit = !!transaction

  const [type, setType] = useState<TransactionType>('expense')
  const [amountStr, setAmountStr] = useState('0')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [date, setDate] = useState<string>(toIsoDate(startOfToday()))
  const [confirmDelete, setConfirmDelete] = useState(false)

  const categoryTypeFilter: CategoryType | undefined =
    type === 'expense' ? 'expense' : type === 'income' ? 'income' : undefined
  const { categories, isLoading: catsLoading } = useCategories(categoryTypeFilter)

  const { run: createTx, isLoading: creating } = useCreateTransaction()
  const { run: updateTx, isLoading: updating } = useUpdateTransaction()
  const { run: deleteTx, isLoading: deleting } = useDeleteTransaction()

  const saving = creating || updating

  // Pre-fill cuando se abre en modo edit
  useEffect(() => {
    if (open && transaction) {
      setType(transaction.type)
      setAmountStr(String(Math.round(Number(transaction.amount))))
      setCategoryId(transaction.category_id)
      setDescription(transaction.description ?? '')
      setDate(transaction.date)
    }
  }, [open, transaction])

  // Auto-seleccionar primera categoría
  useEffect(() => {
    if (type === 'transfer') {
      setCategoryId(null)
      return
    }
    if (categories.length > 0) {
      const stillValid = categories.some((c) => c.id === categoryId)
      if (!stillValid) setCategoryId(categories[0].id)
    } else {
      setCategoryId(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, type])

  // Reset al cerrar (solo en modo create — edit ya viene pre-filled)
  useEffect(() => {
    if (!open && !isEdit) {
      const t = setTimeout(() => {
        setType('expense')
        setAmountStr('0')
        setCategoryId(null)
        setDescription('')
        setDate(toIsoDate(startOfToday()))
      }, 200)
      return () => clearTimeout(t)
    }
  }, [open, isEdit])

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

  const amountNum = useMemo(() => Number(amountStr), [amountStr])
  const canSave =
    amountNum > 0 &&
    !saving &&
    (type === 'transfer' || (categoryId !== null && categories.length > 0))

  async function handleSave() {
    if (!canSave) return

    const payload = {
      amount: amountNum,
      type,
      category_id: type === 'transfer' ? null : categoryId,
      description: description.trim() || null,
      date,
    }

    if (isEdit && transaction) {
      const { error } = await updateTx(transaction.id, payload)
      if (error) {
        toast.error(`No se pudo actualizar: ${error}`)
        return
      }
      toast.success('Transacción actualizada')
    } else {
      const { error } = await createTx(payload)
      if (error) {
        toast.error(`No se pudo guardar: ${error}`)
        return
      }
      const tabLabel =
        type === 'expense'
          ? 'Gasto'
          : type === 'income'
            ? 'Ingreso'
            : 'Transferencia'
      toast.success(`${tabLabel} de ${formatCOP(amountNum)} guardada`)
    }
    onOpenChange(false)
  }

  async function handleDelete() {
    if (!transaction) return
    const { error } = await deleteTx(transaction.id)
    if (error) {
      toast.error(`No se pudo eliminar: ${error}`)
      return
    }
    toast.success('Transacción eliminada')
    setConfirmDelete(false)
    onOpenChange(false)
  }

  const amountColor =
    type === 'expense'
      ? 'text-expense'
      : type === 'income'
        ? 'text-income'
        : 'text-foreground'

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-3xl h-[88vh] max-h-[88vh] p-0 flex flex-col gap-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="px-5 pt-4 pb-3 flex flex-col gap-3">
            <div className="self-center w-10 h-1 rounded-full bg-muted" />
            <SheetTitle className="sr-only">
              {isEdit ? 'Editar transacción' : 'Registrar transacción'}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Selecciona tipo, monto, categoría y descripción.
            </SheetDescription>

            <div className="flex bg-muted/40 rounded-xl p-1 gap-1">
              {TABS.map((tab) => {
                const isActive = type === tab.value
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setType(tab.value)}
                    className={cn(
                      'flex-1 py-2 rounded-lg text-sm font-medium',
                      'transition-all duration-150 active:scale-95',
                      isActive
                        ? 'bg-card shadow-sm text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                    aria-pressed={isActive}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </header>

          <div className="px-5 py-2 text-center">
            <p
              className={cn(
                'text-4xl font-extrabold tabular-nums tracking-tight transition-colors',
                amountColor,
              )}
            >
              {formatCOP(amountNum)}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto pb-2 space-y-4">
            {type !== 'transfer' && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground px-5">
                  Categoría
                </p>
                <CategoryPicker
                  categories={categories}
                  selectedId={categoryId}
                  onSelect={setCategoryId}
                  isLoading={catsLoading}
                />
              </div>
            )}

            <div className="px-5 grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descripción (opcional)"
                  maxLength={120}
                  className="h-11 text-sm"
                />
              </div>
              <div className="col-span-2 relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 pl-9 text-sm"
                />
              </div>
            </div>

            {/* Botón eliminar — solo en modo edit, en la zona scrolleable */}
            {isEdit && (
              <div className="px-5 pt-2">
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deleting}
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar transacción
                </Button>
              </div>
            )}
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
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Guardando…
                </>
              ) : (
                <>
                  {isEdit ? 'Actualizar' : 'Guardar'}{' '}
                  {amountNum > 0 ? formatCOP(amountNum) : ''}
                </>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmación de eliminar */}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar transacción?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se actualizará tu balance del
              mes y los presupuestos correspondientes.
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
