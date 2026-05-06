import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Pencil,
  ChevronRight,
  Wallet,
  Target,
  HandCoins,
  Tag,
  KeyRound,
  Info,
  LogOut,
  Loader2,
  User as UserIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { ProfileEditSheet } from '@/components/profile/ProfileEditSheet'
import { ChangePasswordSheet } from '@/components/profile/ChangePasswordSheet'
import { ThemeToggle } from '@/components/profile/ThemeToggle'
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

import { useAuthStore, selectDisplayName } from '@/stores/auth'
import { useSignOut } from '@/hooks/useAuthMutations'
import { cn } from '@/lib/utils'

const APP_VERSION = '1.0.0'

export default function ProfilePage() {
  const navigate = useNavigate()
  const displayName = useAuthStore(selectDisplayName)
  const profile = useAuthStore((s) => s.profile)
  const user = useAuthStore((s) => s.user)
  const { run: signOut, isLoading: signingOut } = useSignOut()

  const [editingProfile, setEditingProfile] = useState(false)
  const [changingPwd, setChangingPwd] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [showAbout, setShowAbout] = useState(false)

  async function handleSignOut() {
    const { error } = await signOut()
    if (error) {
      toast.error(error)
      return
    }
    toast.success('Hasta luego!')
    navigate('/login', { replace: true })
  }

  return (
    <div className="px-5 py-5 space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Perfil</h1>
        <p className="text-sm text-muted-foreground">Tu cuenta y ajustes.</p>
      </header>

      {/* Card de identidad — clickeable para editar */}
      <button
        type="button"
        onClick={() => setEditingProfile(true)}
        className={cn(
          'w-full text-left rounded-2xl border bg-card p-5',
          'flex items-center gap-4',
          'transition-colors hover:bg-muted/30 active:bg-muted/50',
        )}
      >
        <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center overflow-hidden flex-shrink-0">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserIcon className="w-7 h-7 text-primary" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate">{displayName}</p>
          <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
        </div>
        <Pencil className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      </button>

      {/* Sección: Tu dinero */}
      <MenuSection title="Tu dinero">
        <MenuItem
          icon={Wallet}
          label="Presupuestos"
          to="/budgets"
          color="text-primary"
        />
        <MenuItem
          icon={Target}
          label="Metas de ahorro"
          to="/goals"
          color="text-income"
        />
        <MenuItem
          icon={HandCoins}
          label="Deudas"
          to="/debts"
          color="text-amber-500"
        />
      </MenuSection>

      {/* Sección: Personalización */}
      <MenuSection title="Personalización">
        <MenuItem
          icon={Tag}
          label="Categorías"
          to="/categories"
          color="text-violet-400"
          subtitle="Crea las tuyas, edita emojis y colores"
        />
      </MenuSection>

      {/* Sección: Apariencia */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
          Apariencia
        </h2>
        <div className="rounded-2xl border bg-card p-3">
          <ThemeToggle />
        </div>
      </section>

      {/* Sección: Cuenta */}
      <MenuSection title="Cuenta">
        <MenuItem
          icon={KeyRound}
          label="Cambiar contraseña"
          onClick={() => setChangingPwd(true)}
          color="text-primary"
        />
        <MenuItem
          icon={Info}
          label="Acerca de FinTrack"
          onClick={() => setShowAbout(true)}
          color="text-muted-foreground"
          subtitle={`Versión ${APP_VERSION}`}
        />
      </MenuSection>

      {/* Logout */}
      <Button
        variant="destructive"
        onClick={() => setConfirmSignOut(true)}
        disabled={signingOut}
        className="w-full h-12"
      >
        {signingOut ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Cerrando sesión…
          </>
        ) : (
          <>
            <LogOut className="size-4" />
            Cerrar sesión
          </>
        )}
      </Button>

      {/* Sheets/Dialogs */}
      <ProfileEditSheet open={editingProfile} onOpenChange={setEditingProfile} />
      <ChangePasswordSheet open={changingPwd} onOpenChange={setChangingPwd} />

      {/* About dialog */}
      <AlertDialog open={showAbout} onOpenChange={setShowAbout}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-extrabold">
                $
              </div>
              <div>
                <AlertDialogTitle>FinTrack</AlertDialogTitle>
                <p className="text-xs text-muted-foreground">
                  Versión {APP_VERSION}
                </p>
              </div>
            </div>
            <AlertDialogDescription className="space-y-2 text-left">
              <span className="block">
                App de finanzas personales hecha en React + Vite + Supabase.
                Funciona offline gracias a la PWA.
              </span>
              <span className="block text-xs">
                Tus datos están protegidos por RLS — solo tú puedes verlos.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>Entendido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm sign out */}
      <AlertDialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar sesión?</AlertDialogTitle>
            <AlertDialogDescription>
              Tendrás que volver a iniciar sesión para acceder a tus datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOut}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Cerrar sesión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function MenuSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
        {title}
      </h2>
      <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
        {children}
      </div>
    </section>
  )
}

function MenuItem({
  icon: Icon,
  label,
  subtitle,
  to,
  onClick,
  color = 'text-foreground',
}: {
  icon: LucideIcon
  label: string
  subtitle?: string
  to?: string
  onClick?: () => void
  color?: string
}) {
  const content = (
    <>
      <div
        className={cn(
          'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
          'bg-muted/40',
        )}
      >
        <Icon className={cn('w-4 h-4', color)} strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {subtitle && (
          <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </>
  )

  const baseClass = cn(
    'w-full flex items-center gap-3 px-4 py-3.5 text-left',
    'transition-colors hover:bg-muted/40 active:bg-muted/60',
  )

  if (to) {
    return (
      <Link to={to} className={baseClass}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} className={baseClass}>
      {content}
    </button>
  )
}
