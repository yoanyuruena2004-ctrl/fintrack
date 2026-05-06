import { cn } from '@/lib/utils'

/**
 * Picker simple de emojis comunes para metas/categorías.
 *
 * Lista curada de ~30 emojis útiles para metas de ahorro: viajes,
 * compras grandes, salud, eventos, etc. Si necesitas custom, podemos
 * agregar un input al lado para escribir cualquiera.
 */
const COMMON_EMOJIS = [
  '🎯', '💰', '🏠', '🚗', '✈️', '🎓',
  '💍', '👶', '🐕', '💻', '📱', '🎮',
  '🎸', '📷', '🏖️', '🛏️', '👗', '💪',
  '🍔', '🎨', '🚲', '💎', '🌴', '🎬',
  '🛒', '📚', '🏥', '⛺', '🎪', '🎂',
] as const

export function EmojiPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (emoji: string) => void
}) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {COMMON_EMOJIS.map((e) => {
        const isSelected = e === value
        return (
          <button
            key={e}
            type="button"
            onClick={() => onChange(e)}
            className={cn(
              'aspect-square rounded-xl text-2xl',
              'flex items-center justify-center',
              'transition-all duration-150 active:scale-95',
              isSelected
                ? 'bg-primary/15 border-2 border-primary shadow-sm shadow-primary/20'
                : 'bg-muted/40 border border-transparent hover:bg-muted/60',
            )}
            aria-label={`Emoji ${e}`}
            aria-pressed={isSelected}
          >
            {e}
          </button>
        )
      })}
    </div>
  )
}
