import { Delete } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Teclado numérico tipo calculadora — botones grandes para uso con pulgar.
 *
 * Layout (4 filas × 3 cols):
 *   1 2 3
 *   4 5 6
 *   7 8 9
 *   000 0 ⌫
 *
 * COP no usa decimales → no hay tecla `.`
 * "000" es un acelerador útil (precios típicos en COP son ≥ miles).
 */
export function NumericKeypad({
  onDigit,
  onBackspace,
}: {
  onDigit: (d: string) => void
  onBackspace: () => void
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const).map((d) => (
        <Key key={d} onClick={() => onDigit(d)}>
          {d}
        </Key>
      ))}
      <Key onClick={() => onDigit('000')} className="text-base">
        000
      </Key>
      <Key onClick={() => onDigit('0')}>0</Key>
      <Key onClick={onBackspace} aria-label="Borrar dígito">
        <Delete className="w-6 h-6" strokeWidth={1.75} />
      </Key>
    </div>
  )
}

function Key({
  children,
  onClick,
  className,
  ...rest
}: {
  children: React.ReactNode
  onClick: () => void
  className?: string
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-14 rounded-xl bg-secondary/60 hover:bg-secondary',
        'text-2xl font-semibold tabular-nums',
        'flex items-center justify-center',
        'transition-all duration-100',
        'active:scale-95 active:bg-muted',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
