import { Sun, Moon, Monitor } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const OPTIONS: ReadonlyArray<{
  value: 'light' | 'dark' | 'system'
  label: string
  Icon: LucideIcon
}> = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Oscuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor },
] as const

/**
 * Toggle de tema (light/dark/system) — segmented control.
 *
 * Usa next-themes para persistir en localStorage y aplicar el class="dark"
 * al <html>. Tailwind v4 con `@custom-variant dark (&:is(.dark *))` ya
 * cambia toda la paleta automáticamente.
 *
 * El `mounted` guard evita el flash de hidratación porque el tema real
 * solo se conoce después del primer render del cliente.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  return (
    <div className="flex bg-muted/40 rounded-xl p-1 gap-1">
      {OPTIONS.map((opt) => {
        const isActive = mounted && theme === opt.value
        const { Icon } = opt
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5',
              'py-2 rounded-lg text-xs font-medium',
              'transition-all duration-150 active:scale-95',
              isActive
                ? 'bg-card shadow-sm text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
            aria-pressed={isActive}
          >
            <Icon className="w-3.5 h-3.5" />
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
