import { useEffect, useMemo, useState } from 'react'
import { Loader2, Trash2, Calendar as CalendarIcon } from 'lucide-react'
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

import { EmojiPicker } from '@/components/EmojiPicker'
import { NumericKeypad } from '@/components/quick-add/NumericKeypad'

import {
  useCreateSavingsGoal,
  useUpdateSavingsGoal,
  useDeleteSavingsGoal,
} from '@/hooks/useSavingsGoalMutations'

import { formatCOP } from '@/lib/format'
import { toIsoDate, startOfToday } from '@/lib/dates'
import type { SavingsGoal } from '@/types/database'

const MAX_DIGITS = 12

export function GoalSheet({
  open,
  onOpenChange,
  goal,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Si se pasa, modo edit. */
  goal?: SavingsGoal | null
}) {
  const isEdit = !!goal

  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🎯')
  const [amountStr, setAmountStr] = useState('0')
  const [deadline, setDeadline] = useState<string>('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { run: createGoal, isLoading: creating } = useCreateSavingsGoal()
  const { run: updateGoal, isLoading: updating } = useUpdateSavingsGoal()
  const { run: deleteGoal, isLoading: deleting } = useDeleteSavingsGoal()

  const saving = creating || updating

  // Pre-fill en edit
  useEffect(() => {
    if (open && goal) {
      setName(goal.name)
      setEmoji(goal.emoji)
      setAmountStr(String(Math.round(Number(goal.target_amount))))
      setDeadline(goal.deadline ?? '')
    }
  }, [open, goal])

  // Reset al cerrar (modo create)
  useEffect(() => {
    if (!open && !isEdit) {
      const t = setTimeout(() => {
        setName('')
        setEmoji('🎯')
        setAmountStr('0')
        setDeadline('')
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

  const targetAmount = useMemo(() => Number(amountStr), [amountStr])
  const canSave = !saving && name.trim().length >= 2 && targetAmount > 0

  async function handleSave() {
    if (!canSave) return

    const payload = {
      name: name.trim(),
      emoji,
      target_amount: targetAmount,
      deadline: deadline || null,
    }

    if (isEdit && goal) {
      const { error } = await updateGoal(goal.id, payload)
      if (error) {
        toast.error(`No se pudo actualizar: ${error}`)
        return
      }
      toast.success('Meta actualizada')
    } else {
      const { error } = await createGoal(payload)
      if (error) {
        toast.error(`No se pudo guardar: ${error}`)
        return
      }
      toast.success(`Meta "${name.trim()}" creada`)
    }
    onOpenChange(false)
  }

  async function handleDelete() {
    if (!goal) return
    const { error } = await deleteGoal(goal.id)
    if (error) {
      toast.error(`No se pudo eliminar: ${error}`)
      return
    }
    toast.success('Meta eliminada')
    setConfirmDelete(false)
    onOpenChange(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-3xl h-[92vh] max-h-[92vh] p-0 flex flex-col gap-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="px-5 pt-4 pb-3 flex flex-col gap-2">
            <div className="self-center w-10 h-1 rounded-full bg-muted" />
            <SheetTitle>{isEdit ? 'Editar meta' : 'Nueva meta'}</SheetTitle>
            <SheetDescription>
              {isEdit
                ? 'Actualiza el nombre, monto objetivo o fecha límite.'
                : 'Define qué quieres ahorrar y para cuándo.'}
            </SheetDescription>
          </header>

          {/* Amount display */}
          <div className="px-5 py-2 text-center">
            <p className="text-3xl font-extrabold tabular-nums tracking-tight text-primary">
              {formatCOP(targetAmount)}
            </p>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mt-1">
              Monto objetivo
            </p>
          </div>

          {/* Form fields scrolleable */}
          <div className="flex-1 overflow-y-auto pb-2 space-y-4 px-5">
            {/* Nombre */}
            <div className="space-y-1.5">
              <Label htmlFor="goal-name">Nombre</Label>
              <Input
                id="goal-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Vacaciones playa"
                maxLength={60}
                className="h-11"
              />
            </div>

            {/* Emoji picker */}
            <div className="space-y-2">
              <Label>Emoji</Label>
              <EmojiPicker value={emoji} onChange={setEmoji} />
            </div>

            {/* Deadline */}
            <div className="space-y-1.5">
              <Label htmlFor="goal-deadline">Fecha límite (opcional)</Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="goal-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  min={toIsoDate(startOfToday())}
                  className="h-11 pl-9"
                />
                {deadline && (
                  <button
                    type="button"
                    onClick={() => setDeadline('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Sin fecha = meta abierta, sin presión.
              </p>
            </div>

            {/* Eliminar — solo edit */}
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
                  Eliminar meta
                </Button>
              </div>
            )}
          </div>

          {/* Sticky bottom: keypad + save */}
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
                <>{isEdit ? 'Actualizar' : 'Crear meta'}</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta meta?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará la meta y todos los abonos registrados. Esta acción no
              se puede deshacer.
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
