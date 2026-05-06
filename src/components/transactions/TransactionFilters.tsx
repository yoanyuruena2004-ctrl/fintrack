import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { MonthNavigator } from '@/components/MonthNavigator'
import { cn } from '@/lib/utils'
import type { TransactionType, Category } from '@/types/database'

const TYPE_PILLS: ReadonlyArray<{
  value: TransactionType | null
  label: string
}> = [
  { value: null, label: 'Todos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'transfer', label: 'Transfer.' },
] as const

/**
 * Barra de filtros del módulo Transacciones.
 *
 *   [< Mayo 2026 >]   ← month nav (current si volvemos al mes actual)
 *   [🔍 Buscar...]    ← search
 *   [Todos][Gastos][Ingresos][Transfer]   ← type pills
 *   [Todas]🍔🚌🏠💊...                    ← category chips (horizontal scroll)
 */
export function TransactionFilters({
  month,
  year,
  type,
  categoryId,
  search,
  categories,
  onMonthChange,
  onTypeChange,
  onCategoryChange,
  onSearchChange,
}: {
  month: number
  year: number
  type: TransactionType | null
  categoryId: string | null
  search: string
  categories: Category[]
  onMonthChange: (month: number, year: number) => void
  onTypeChange: (type: TransactionType | null) => void
  onCategoryChange: (id: string | null) => void
  onSearchChange: (q: string) => void
}) {
  return (
    <div className="space-y-3">
      <MonthNavigator month={month} year={year} onChange={onMonthChange} />

      {/* Búsqueda */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por descripción o categoría"
          className="h-10 pl-9 pr-9 text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-muted/60"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Pills de tipo */}
      <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TYPE_PILLS.map((p) => {
          const isActive = type === p.value
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onTypeChange(p.value)}
              className={cn(
                'flex-shrink-0 px-3 h-8 rounded-full text-xs font-medium',
                'transition-colors duration-150 active:scale-95',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted',
              )}
              aria-pressed={isActive}
            >
              {p.label}
            </button>
          )
        })}
      </div>

      {/* Chips de categoría */}
      <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <CategoryChip
          isActive={categoryId === null}
          onClick={() => onCategoryChange(null)}
          label="Todas"
        />
        {categories.map((c) => (
          <CategoryChip
            key={c.id}
            isActive={categoryId === c.id}
            onClick={() => onCategoryChange(c.id)}
            emoji={c.emoji}
            label={c.name}
            color={c.color}
          />
        ))}
      </div>
    </div>
  )
}

function CategoryChip({
  isActive,
  onClick,
  emoji,
  label,
  color,
}: {
  isActive: boolean
  onClick: () => void
  emoji?: string
  label: string
  color?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full text-xs font-medium',
        'transition-colors duration-150 active:scale-95 border',
        isActive
          ? 'border-primary bg-primary/15 text-foreground'
          : 'border-transparent bg-muted/60 text-muted-foreground hover:bg-muted',
      )}
      style={{
        backgroundColor: isActive && color ? `${color}25` : undefined,
        borderColor: isActive && color ? color : undefined,
      }}
      aria-pressed={isActive}
    >
      {emoji && <span aria-hidden>{emoji}</span>}
      <span>{label}</span>
    </button>
  )
}
