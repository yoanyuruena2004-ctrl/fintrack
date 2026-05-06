import { NavLink } from 'react-router-dom'
import { Home, ListOrdered, BarChart3, User, Plus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

const LEFT_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home },
  { to: '/transactions', label: 'Movimientos', icon: ListOrdered },
] as const

const RIGHT_ITEMS: readonly NavItem[] = [
  { to: '/reports', label: 'Reportes', icon: BarChart3 },
  { to: '/profile', label: 'Perfil', icon: User },
] as const

/**
 * Bottom navigation tipo iOS.
 *
 * - Fixed al bottom con backdrop-blur sobre el fondo
 * - 5 ítems: 2 izquierda + FAB centro + 2 derecha
 * - El FAB+ está elevado (-mt-6) y abre el QuickAddSheet
 * - Respeta safe-area del iPhone (home indicator)
 */
export function BottomNav({ onAddClick }: { onAddClick: () => void }) {
  return (
    <nav
      aria-label="Navegación principal"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30',
        'pointer-events-none', // evita capturar taps en gaps
      )}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div
        className={cn(
          'pointer-events-auto mx-auto max-w-md',
          'border-t border-border/60',
          'bg-background/85 backdrop-blur-xl',
          'flex items-stretch justify-between',
          'px-2 pt-2 pb-2 h-[68px]',
        )}
      >
        {/* Izquierda: 2 ítems */}
        {LEFT_ITEMS.map((item) => (
          <NavItemLink key={item.to} item={item} />
        ))}

        {/* Centro: FAB+ */}
        <div className="flex-1 flex items-center justify-center">
          <button
            type="button"
            onClick={onAddClick}
            aria-label="Registrar transacción"
            className={cn(
              'group relative -mt-7',
              'w-14 h-14 rounded-2xl',
              'bg-primary text-primary-foreground',
              'shadow-xl shadow-primary/40',
              'flex items-center justify-center',
              'transition-all duration-150',
              'active:scale-95 active:shadow-lg',
              'hover:brightness-110',
              'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30',
            )}
          >
            <Plus className="w-7 h-7" strokeWidth={2.5} />
          </button>
        </div>

        {/* Derecha: 2 ítems */}
        {RIGHT_ITEMS.map((item) => (
          <NavItemLink key={item.to} item={item} />
        ))}
      </div>
    </nav>
  )
}

function NavItemLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          'flex-1 flex flex-col items-center justify-center gap-0.5',
          'transition-colors duration-150',
          'rounded-xl',
          'active:bg-muted/50',
          isActive ? 'text-primary' : 'text-muted-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'transition-all duration-150',
              isActive ? 'w-6 h-6' : 'w-5 h-5',
            )}
            strokeWidth={isActive ? 2.25 : 1.75}
          />
          <span
            className={cn(
              'text-[10px] leading-none font-medium',
              isActive ? 'opacity-100' : 'opacity-70',
            )}
          >
            {item.label}
          </span>
        </>
      )}
    </NavLink>
  )
}
