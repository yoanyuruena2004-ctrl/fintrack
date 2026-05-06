import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { currentPeriod, formatPeriod, shiftMonth } from '@/lib/dates'

/**
 * Selector de mes navegable: chevron < / > + label.
 *
 * Reusado en TransactionsPage, BudgetsPage, ReportsPage.
 *
 * - No deja avanzar al futuro (chevron derecho disabled si estás en el mes actual)
 * - Si no estás en el mes actual, muestra link "Volver al mes actual"
 */
export function MonthNavigator({
  month,
  year,
  onChange,
  hideFutureLink,
}: {
  month: number
  year: number
  onChange: (month: number, year: number) => void
  hideFutureLink?: boolean
}) {
  const cur = currentPeriod()
  const isCurrentMonth = month === cur.month && year === cur.year

  return (
    <div className="flex items-center justify-between">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          const next = shiftMonth(month, year, -1)
          onChange(next.month, next.year)
        }}
        aria-label="Mes anterior"
      >
        <ChevronLeft className="w-5 h-5" />
      </Button>
      <div className="text-center">
        <p className="font-semibold">{formatPeriod(month, year)}</p>
        {!isCurrentMonth && !hideFutureLink && (
          <button
            onClick={() => onChange(cur.month, cur.year)}
            className="text-xs text-primary hover:underline"
          >
            Volver al mes actual
          </button>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          const next = shiftMonth(month, year, +1)
          onChange(next.month, next.year)
        }}
        aria-label="Mes siguiente"
        disabled={isCurrentMonth}
      >
        <ChevronRight className="w-5 h-5" />
      </Button>
    </div>
  )
}
