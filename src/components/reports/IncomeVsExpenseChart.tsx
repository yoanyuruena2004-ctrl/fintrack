import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { formatCOP } from '@/lib/format'
import type { MonthlyComparison } from '@/hooks/useReports'

const INCOME_COLOR = '#22C55E' // text-income
const EXPENSE_COLOR = '#EF4444' // text-expense
const MUTED = 'oklch(0.6 0 0)'

/**
 * Bar chart comparativa: ingresos (verde) vs gastos (rojo) últimos 6 meses.
 * El mes seleccionado tiene barras con border + más opacas.
 */
export function IncomeVsExpenseChart({
  data,
}: {
  data: MonthlyComparison[]
}) {
  const hasData = data.some((m) => m.income > 0 || m.expense > 0)

  if (!hasData) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Aún sin datos para comparar"
        description="Registra transacciones durante varios meses para ver la evolución."
        className="py-8"
      />
    )
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, bottom: 0, left: -12 }}
          barGap={2}
          barCategoryGap="20%"
        >
          <CartesianGrid
            vertical={false}
            stroke={MUTED}
            strokeDasharray="3 3"
            opacity={0.15}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: MUTED }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: MUTED }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatShortNumber(v)}
            width={48}
          />
          <Tooltip
            content={(props: TooltipPayloadProps) => <CustomTooltip {...props} />}
            cursor={{ fill: 'oklch(from var(--muted) l c h / 0.3)' }}
          />
          <Bar dataKey="income" radius={[6, 6, 0, 0]}>
            {data.map((m, i) => (
              <Cell
                key={`inc-${i}`}
                fill={INCOME_COLOR}
                fillOpacity={m.isCurrent ? 1 : 0.55}
              />
            ))}
          </Bar>
          <Bar dataKey="expense" radius={[6, 6, 0, 0]}>
            {data.map((m, i) => (
              <Cell
                key={`exp-${i}`}
                fill={EXPENSE_COLOR}
                fillOpacity={m.isCurrent ? 1 : 0.55}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* "$1.5M" / "$120K" / "$50" para los ticks del eje Y */
function formatShortNumber(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`
  return `$${n}`
}

type TooltipPayloadProps = {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: MonthlyComparison }>
}

function CustomTooltip({ active, payload }: TooltipPayloadProps) {
  const entry = payload?.[0]?.payload
  if (!active || !entry) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-lg text-xs space-y-0.5">
      <p className="font-semibold text-sm">{entry.label}</p>
      <p className="text-income tabular-nums">+{formatCOP(entry.income)}</p>
      <p className="text-expense tabular-nums">−{formatCOP(entry.expense)}</p>
      <p className="border-t border-border/50 pt-1 mt-1 tabular-nums">
        Balance:{' '}
        <span
          className={
            entry.balance >= 0 ? 'text-income font-semibold' : 'text-expense font-semibold'
          }
        >
          {entry.balance >= 0 ? '+' : ''}
          {formatCOP(entry.balance)}
        </span>
      </p>
    </div>
  )
}
