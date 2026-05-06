import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Picker de color preset — grid de 12 colores curados.
 *
 * Si necesitas custom hex, podemos agregar un input al lado.
 */
const PRESET_COLORS = [
  '#EF4444', // red-500
  '#F97316', // orange-500
  '#F59E0B', // amber-500
  '#84CC16', // lime-500
  '#22C55E', // green-500
  '#10B981', // emerald-500
  '#06B6D4', // cyan-500
  '#3B82F6', // blue-500
  '#6366F1', // indigo-500
  '#8B5CF6', // violet-500
  '#A855F7', // purple-500
  '#EC4899', // pink-500
] as const

export function ColorPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (color: string) => void
}) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {PRESET_COLORS.map((c) => {
        const isSelected = c === value
        return (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            className={cn(
              'aspect-square rounded-xl flex items-center justify-center',
              'transition-all duration-150 active:scale-90',
              isSelected
                ? 'ring-2 ring-offset-2 ring-offset-card scale-105 shadow-md'
                : 'hover:scale-105',
            )}
            style={{
              backgroundColor: c,
              boxShadow: isSelected ? `0 0 0 2px ${c}` : undefined,
            }}
            aria-label={`Color ${c}`}
            aria-pressed={isSelected}
          >
            {isSelected && (
              <Check className="w-4 h-4 text-white" strokeWidth={3} />
            )}
          </button>
        )
      })}
    </div>
  )
}
