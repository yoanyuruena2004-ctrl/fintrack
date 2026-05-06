import { useEffect, useRef, useState } from 'react'
import { Loader2, Camera, Trash2, User as UserIcon } from 'lucide-react'
import { toast } from 'sonner'

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useProfileMutations } from '@/hooks/useProfileMutations'
import { useAuthStore } from '@/stores/auth'

export function ProfileEditSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const profile = useAuthStore((s) => s.profile)
  const [name, setName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { updateName, updateAvatar, removeAvatar, isLoading } =
    useProfileMutations()

  // Sync name from profile cuando abre
  useEffect(() => {
    if (open && profile) setName(profile.name)
  }, [open, profile])

  const canSave =
    !isLoading && name.trim().length >= 2 && name.trim() !== profile?.name

  async function handleSave() {
    if (!canSave) return
    const { error } = await updateName(name.trim())
    if (error) {
      toast.error(`No se pudo actualizar: ${error}`)
      return
    }
    toast.success('Perfil actualizado')
    onOpenChange(false)
  }

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const { error } = await updateAvatar(file)
    if (error) {
      toast.error(error)
    } else {
      toast.success('Foto actualizada')
    }
    // Reset input para que puedas elegir el mismo archivo otra vez
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleRemoveAvatar() {
    if (!profile?.avatar_url) return
    const { error } = await removeAvatar()
    if (error) {
      toast.error(error)
    } else {
      toast.success('Foto eliminada')
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-3xl max-h-[90vh] p-0 flex flex-col gap-0"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <header className="px-5 pt-4 pb-3 flex flex-col gap-2">
          <div className="self-center w-10 h-1 rounded-full bg-muted" />
          <SheetTitle>Editar perfil</SheetTitle>
          <SheetDescription>
            Cambia tu foto y nombre. Los cambios sincronizan entre tus dispositivos.
          </SheetDescription>
        </header>

        <div className="px-5 py-4 space-y-6">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="relative group"
              aria-label="Cambiar foto"
            >
              <div className="w-24 h-24 rounded-full bg-primary/15 overflow-hidden flex items-center justify-center text-3xl font-bold text-primary">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-10 h-10" />
                )}
              </div>
              {/* Overlay hover/loading */}
              <div className="absolute inset-0 rounded-full flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                {isLoading ? (
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                ) : (
                  <Camera className="w-6 h-6 text-white" />
                )}
              </div>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFilePick}
              className="hidden"
            />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
              >
                <Camera className="w-3.5 h-3.5" />
                Cambiar foto
              </Button>
              {profile?.avatar_url && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveAvatar}
                  disabled={isLoading}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>

            <p className="text-[10px] text-muted-foreground">
              PNG, JPEG o WEBP — máximo 2 MB
            </p>
          </div>

          {/* Nombre */}
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Nombre</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre"
              maxLength={60}
              className="h-11"
            />
          </div>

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
                Guardando…
              </>
            ) : (
              'Guardar cambios'
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
