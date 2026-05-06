import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'
import { LineChart as LineIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { formatCOP } from '@/lib/format'
import type { DailyBalancePoint } from '@/hooks/useReports'

const PRIMARY = '#6C63FF'
const MUTED = 'oklch(0.6 0 0)'

/**
 * Área chart con balance acumulado día a día del mes.
 * Línea de referencia en 0 para ver fácilmente cuándo cruzaste a negativo.
 */
export function DailyBalanceChart({
  points,
}: {
  points: DailyBalancePoint[]
}) {
  const hasData = points.some((p) => p.income > 0 || p.expense > 0)

  if (!hasData) {
    return (
      <EmptyState
        icon={LineIcon}
        title="Sin movimientos este mes"
        description="Tu balance día a día aparecerá aquí cuando registres transacciones."
        className="py-8"
      />
    )
  }

  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer>
        <AreaChart
          data={points}
          margin={{ top: 8, right: 4, bottom: 0, left: -12 }}
        >
          <defs>
            <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.4} />
              <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            vertical={false}
            stroke={MUTED}
            strokeDasharray="3 3"
            opacity={0.15}
          />

          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: MUTED }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={14}
          />
          <YAxis
            tick={{ fontSize: 10, fill: MUTED }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatShortNumber(v)}
            width={48}
          />
          <ReferenceLine y={0} stroke={MUTED} strokeDasharray="2 4" opacity={0.5} />
          <Tooltip
            content={(props: DailyTooltipProps) => <CustomTooltip {...props} />}
            cursor={{ stroke: PRIMARY, strokeWidth: 1, strokeDasharray: '3 3' }}
          />
          <Area
            type="monotone"
            dataKey="balance"
            stroke={PRIMARY}
            strokeWidth={2.5}
            fill="url(#balanceGradient)"
            isAnimationActive
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

function formatShortNumber(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000) return `$${Math.round(n / 1_000)}K`
  return `$${n}`
}

type DailyTooltipProps = {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: DailyBalancePoint }>
}

function CustomTooltip({ active, payload }: DailyTooltipProps) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-lg text-xs space-y-0.5">
      <p className="font-semibold text-sm">Día {p.day}</p>
      {p.income > 0 && (
        <p className="text-income tabular-nums">+{formatCOP(p.income)}</p>
      )}
      {p.expense > 0 && (
        <p className="text-expense tabular-nums">−{formatCOP(p.expense)}</p>
      )}
      <p className="border-t border-border/50 pt-1 mt-1 tabular-nums">
        Acumulado:{' '}
        <span
          className={
            p.balance >= 0 ? 'text-income font-semibold' : 'text-expense font-semibold'
          }
        >
          {p.balance >= 0 ? '+' : ''}
          {formatCOP(p.balance)}
        </span>
      </p>
    </div>
  )
}
