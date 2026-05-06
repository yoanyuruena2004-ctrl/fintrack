import { useEffect, useState } from 'react'
import { Loader2, Trash2, Lock } from 'lucide-react'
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
import { ColorPicker } from '@/components/ColorPicker'

import {
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '@/hooks/useCategoryMutations'
import { cn } from '@/lib/utils'
import type { Category, CategoryType } from '@/types/database'

const TABS: ReadonlyArray<{ value: CategoryType; label: string }> = [
  { value: 'expense', label: 'Gasto' },
  { value: 'income', label: 'Ingreso' },
] as const

export function CategoryFormSheet({
  open,
  onOpenChange,
  category,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: Category | null
}) {
  const isEdit = !!category
  const isDefault = !!category?.is_default

  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('💰')
  const [color, setColor] = useState('#6C63FF')
  const [type, setType] = useState<CategoryType>('expense')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { run: createCat, isLoading: creating } = useCreateCategory()
  const { run: updateCat, isLoading: updating } = useUpdateCategory()
  const { run: deleteCat, isLoading: deleting } = useDeleteCategory()
  const saving = creating || updating

  // Pre-fill en edit
  useEffect(() => {
    if (open && category) {
      setName(category.name)
      setEmoji(category.emoji)
      setColor(category.color)
      setType(category.type)
    }
  }, [open, category])

  // Reset al cerrar (modo create)
  useEffect(() => {
    if (!open && !isEdit) {
      const t = setTimeout(() => {
        setName('')
        setEmoji('💰')
        setColor('#6C63FF')
        setType('expense')
      }, 200)
      return () => clearTimeout(t)
    }
  }, [open, isEdit])

  const canSave = !saving && name.trim().length >= 2

  async function handleSave() {
    if (!canSave) return

    if (isEdit && category) {
      const { error } = await updateCat(category.id, {
        name: name.trim(),
        emoji,
        color,
        // type no se actualiza en defaults (sería romper la semántica)
        ...(isDefault ? {} : { type }),
      })
      if (error) {
        toast.error(`No se pudo actualizar: ${error}`)
        return
      }
      toast.success('Categoría actualizada')
    } else {
      const { error } = await createCat({
        name: name.trim(),
        emoji,
        color,
        type,
      })
      if (error) {
        toast.error(`No se pudo guardar: ${error}`)
        return
      }
      toast.success(`Categoría "${name.trim()}" creada`)
    }
    onOpenChange(false)
  }

  async function handleDelete() {
    if (!category) return
    const { error } = await deleteCat(category.id)
    if (error) {
      toast.error(error)
      return
    }
    toast.success('Categoría eliminada')
    setConfirmDelete(false)
    onOpenChange(false)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-3xl max-h-[92vh] p-0 flex flex-col gap-0"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="px-5 pt-4 pb-3 flex flex-col gap-3">
            <div className="self-center w-10 h-1 rounded-full bg-muted" />
            <div>
              <SheetTitle>
                {isEdit ? 'Editar categoría' : 'Nueva categoría'}
              </SheetTitle>
              <SheetDescription>
                {isDefault
                  ? 'Categoría por defecto — puedes cambiar nombre, emoji y color.'
                  : 'Personaliza nombre, emoji, color y tipo.'}
              </SheetDescription>
            </div>

            {/* Tabs de tipo (solo en create o en custom edit) */}
            {!isDefault && (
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
            )}
          </header>

          {/* Preview del emoji + color */}
          <div className="px-5 py-2 flex items-center justify-center gap-3">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-md"
              style={{ backgroundColor: `${color}30` }}
            >
              {emoji}
            </div>
            <div className="text-left">
              <p className="font-semibold text-base">{name || 'Sin nombre'}</p>
              <p className="text-xs text-muted-foreground">
                {type === 'expense' ? 'Categoría de gasto' : 'Categoría de ingreso'}
                {isDefault && ' · default'}
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="flex-1 overflow-y-auto px-5 py-2 space-y-4">
            {/* Nombre */}
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nombre</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Gimnasio"
                maxLength={40}
                className="h-11"
              />
            </div>

            {/* Emoji */}
            <div className="space-y-2">
              <Label>Emoji</Label>
              <EmojiPicker value={emoji} onChange={setEmoji} />
            </div>

            {/* Color */}
            <div className="space-y-2">
              <Label>Color</Label>
              <ColorPicker value={color} onChange={setColor} />
            </div>

            {/* Eliminar — solo para no-default */}
            {isEdit && !isDefault && (
              <div className="pt-2">
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deleting}
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar categoría
                </Button>
              </div>
            )}

            {/* Mensaje protección defaults */}
            {isDefault && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/40 text-xs text-muted-foreground">
                <Lock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <p>
                  Las categorías por defecto no se pueden eliminar ni cambiar de
                  tipo, pero sí puedes personalizar su apariencia.
                </p>
              </div>
            )}
          </div>

          {/* Save */}
          <div className="px-4 pb-3 pt-2 border-t border-border/50 bg-popover">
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
                <>{isEdit ? 'Actualizar' : 'Crear categoría'}</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta categoría?</AlertDialogTitle>
            <AlertDialogDescription>
              Las transacciones que la usen quedarán "Sin categoría", pero no se
              borrarán. Los presupuestos asociados sí se eliminarán.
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
