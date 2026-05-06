import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { PieChart as PieIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { formatCOP, formatPercent } from '@/lib/format'
import type { ExpenseSlice } from '@/hooks/useReports'

/**
 * Gráfica de dona — distribución de gastos del mes por categoría.
 *
 * - Centro de la dona muestra el total de gastos
 * - Leyenda lateral con emoji + nombre + monto + %
 */
export function ExpenseByCategoryChart({
  slices,
}: {
  slices: ExpenseSlice[]
}) {
  const total = slices.reduce((s, c) => s + c.amount, 0)

  if (slices.length === 0) {
    return (
      <EmptyState
        icon={PieIcon}
        title="Sin gastos este mes"
        description="Cuando registres gastos, los verás distribuidos aquí."
        className="py-8"
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Dona */}
      <div className="relative h-[200px] w-full">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={slices}
              dataKey="amount"
              nameKey="categoryName"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive
              animationBegin={0}
              animationDuration={500}
            >
              {slices.map((s) => (
                <Cell key={s.categoryId} fill={s.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* Centro */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
            Total gastos
          </p>
          <p className="text-xl font-extrabold text-expense tabular-nums">
            {formatCOP(total)}
          </p>
        </div>
      </div>

      {/* Leyenda */}
      <ul className="space-y-1.5">
        {slices.map((s) => (
          <li
            key={s.categoryId}
            className="flex items-center gap-3 px-1 py-1.5 rounded-lg"
          >
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-base flex-shrink-0" aria-hidden>
              {s.emoji}
            </span>
            <span className="flex-1 text-sm font-medium truncate">
              {s.categoryName}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatPercent(s.percentage)}
            </span>
            <span className="text-sm font-semibold tabular-nums w-24 text-right">
              {formatCOP(s.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
