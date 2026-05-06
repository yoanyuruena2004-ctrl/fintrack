import { useEffect, useMemo, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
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
import { CategoryPicker } from '@/components/quick-add/CategoryPicker'
import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import { useCategories } from '@/hooks/useCategories'
import {
  useCreateBudget,
  useUpdateBudget,
  useDeleteBudget,
} from '@/hooks/useBudgetMutations'

import { formatCOP } from '@/lib/format'
import { formatPeriod } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { BudgetWithCategory } from '@/types/database'

const MAX_DIGITS = 12

/**
 * Sheet para crear o editar un presupuesto.
 *
 * Modo create: muestra CategoryPicker filtrando categorías que YA tienen
 *              presupuesto este mes.
 * Modo edit:   categoría locked, solo se edita el monto. Botón Eliminar.
 */
export function BudgetSheet({
  open,
  onOpenChange,
  budget,
  month,
  year,
  existingBudgetCategoryIds,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Si se pasa, modo edit. Si no, modo create. */
  budget?: BudgetWithCategory | null
  /** Período del presupuesto (mes/año actual) */
  month: number
  year: number
  /** IDs de categorías que YA tienen budget este mes (para excluirlas en create) */
  existingBudgetCategoryIds: string[]
}) {
  const isEdit = !!budget

  const [amountStr, setAmountStr] = useState('0')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { categories: allExpenseCategories, isLoading: catsLoading } =
    useCategories('expense')

  // En modo create excluimos categorías que ya tienen budget
  const availableCategories = useMemo(() => {
    if (isEdit) return allExpenseCategories
    return allExpenseCategories.filter(
      (c) => !existingBudgetCategoryIds.includes(c.id),
    )
  }, [allExpenseCategories, existingBudgetCategoryIds, isEdit])

  const { run: createBudget, isLoading: creating } = useCreateBudget()
  const { run: updateBudget, isLoading: updating } = useUpdateBudget()
  const { run: deleteBudget, isLoading: deleting } = useDeleteBudget()

  const saving = creating || updating

  // Pre-fill cuando es edit
  useEffect(() => {
    if (open && budget) {
      setAmountStr(String(Math.round(Number(budget.amount_limit))))
      setCategoryId(budget.category_id)
    }
  }, [open, budget])

  // Auto-seleccionar primera categoría disponible (modo create)
  useEffect(() => {
    if (!open || isEdit) return
    if (availableCategories.length > 0) {
      const stillValid = availableCategories.some((c) => c.id === categoryId)
      if (!stillValid) setCategoryId(availableCategories[0].id)
    } else {
      setCategoryId(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableCategories, isEdit, open])

  // Reset al cerrar (modo create)
  useEffect(() => {
    if (!open && !isEdit) {
      const t = setTimeout(() => {
        setAmountStr('0')
        setCategoryId(null)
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
  const canSave = amountNum > 0 && !saving && categoryId !== null

  async function handleSave() {
    if (!canSave) return

    if (isEdit && budget) {
      const { error } = await updateBudget(budget.id, {
        amount_limit: amountNum,
      })
      if (error) {
        toast.error(`No se pudo actualizar: ${error}`)
        return
      }
      toast.success('Presupuesto actualizado')
    } else {
      if (!categoryId) return
      const { error } = await createBudget({
        category_id: categoryId,
        amount_limit: amountNum,
        month,
        year,
      })
      if (error) {
        toast.error(error)
        return
      }
      toast.success(`Presupuesto de ${formatCOP(amountNum)} creado`)
    }
    onOpenChange(false)
  }

  async function handleDelete() {
    if (!budget) return
    const { error } = await deleteBudget(budget.id)
    if (error) {
      toast.error(`No se pudo eliminar: ${error}`)
      return
    }
    toast.success('Presupuesto eliminado')
    setConfirmDelete(false)
    onOpenChange(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-3xl h-[80vh] max-h-[80vh] p-0 flex flex-col gap-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="px-5 pt-4 pb-3 flex flex-col gap-2">
            <div className="self-center w-10 h-1 rounded-full bg-muted" />
            <SheetTitle>
              {isEdit ? 'Editar presupuesto' : 'Nuevo presupuesto'}
            </SheetTitle>
            <SheetDescription>
              Para {formatPeriod(month, year)}
            </SheetDescription>
          </header>

          {/* Amount display */}
          <div className="px-5 py-3 text-center">
            <p
              className={cn(
                'text-4xl font-extrabold tabular-nums tracking-tight text-primary',
              )}
            >
              {formatCOP(amountNum)}
            </p>
          </div>

          {/* Categoría */}
          <div className="flex-1 overflow-y-auto pb-2 space-y-2">
            <p className="text-xs font-medium text-muted-foreground px-5">
              Categoría
            </p>
            {isEdit && budget ? (
              // En edit la categoría está locked
              <div className="px-5">
                <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border bg-muted/40">
                  <span className="text-2xl" aria-hidden>
                    {budget.category.emoji}
                  </span>
                  <span className="font-medium text-sm">
                    {budget.category.name}
                  </span>
                </div>
              </div>
            ) : availableCategories.length === 0 && !catsLoading ? (
              <p className="text-xs text-muted-foreground px-5 italic">
                Ya tienes presupuestos en todas tus categorías de gasto.
              </p>
            ) : (
              <CategoryPicker
                categories={availableCategories}
                selectedId={categoryId}
                onSelect={setCategoryId}
                isLoading={catsLoading}
              />
            )}

            {/* Eliminar — solo en edit */}
            {isEdit && (
              <div className="px-5 pt-3">
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deleting}
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar presupuesto
                </Button>
              </div>
            )}
          </div>

          {/* Keypad + Save */}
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
                  {isEdit ? 'Actualizar' : 'Crear presupuesto'}{' '}
                  {amountNum > 0 ? formatCOP(amountNum) : ''}
                </>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirm delete */}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar presupuesto?</AlertDialogTitle>
            <AlertDialogDescription>
              Las transacciones que ya registraste seguirán existiendo. Solo se
              elimina el límite y el seguimiento.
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
