import { cn } from '@/lib/utils'
import type { Category } from '@/types/database'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * Scroll horizontal de categorías con emojis grandes.
 *
 * - Snap-on-tap → al tocar una, queda seleccionada (border morado)
 * - Padding lateral para que la primera/última no quede pegada al borde
 * - Skeletons mientras carga
 */
export function CategoryPicker({
  categories,
  selectedId,
  onSelect,
  isLoading,
}: {
  categories: Category[]
  selectedId: string | null
  onSelect: (id: string) => void
  isLoading?: boolean
}) {
  if (isLoading) {
    return (
      <div className="flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton
            key={i}
            className="flex-shrink-0 w-[72px] h-[72px] rounded-2xl"
          />
        ))}
      </div>
    )
  }

  if (categories.length === 0) {
    return (
      <p className="text-xs text-muted-foreground px-5">
        No tienes categorías de este tipo.
      </p>
    )
  }

  return (
    <div
      className={cn(
        'flex gap-2 overflow-x-auto px-5 pb-1',
        '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      )}
    >
      {categories.map((c) => {
        const isSelected = c.id === selectedId
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            className={cn(
              'flex-shrink-0 w-[72px] h-[72px] rounded-2xl',
              'flex flex-col items-center justify-center gap-1',
              'transition-all duration-150',
              'active:scale-95',
              isSelected
                ? 'border-2 border-primary shadow-md shadow-primary/20'
                : 'border border-border bg-card hover:bg-muted/40',
            )}
            style={{
              backgroundColor: isSelected ? `${c.color}15` : undefined,
            }}
            aria-pressed={isSelected}
          >
            <span className="text-2xl leading-none" aria-hidden>
              {c.emoji}
            </span>
            <span
              className={cn(
                'text-[10px] font-medium leading-tight text-center px-1',
                'line-clamp-1 max-w-full',
                isSelected ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {c.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
