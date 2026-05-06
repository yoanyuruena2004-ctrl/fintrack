import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import {
  firstDayOfMonth,
  firstDayOfNextMonth,
  shiftMonth,
  toIsoDate,
} from '@/lib/dates'
import type { TransactionWithCategory } from '@/types/database'

/* ============================================================
 *  Tipos de los datasets
 * ============================================================ */

export type ExpenseSlice = {
  categoryId: string
  categoryName: string
  emoji: string
  color: string
  amount: number
  percentage: number
}

export type MonthlyComparison = {
  month: number
  year: number
  /** "May" / "Abr" / etc. */
  label: string
  income: number
  expense: number
  balance: number
  /** True si es el mes seleccionado actualmente */
  isCurrent: boolean
}

export type DailyBalancePoint = {
  day: number
  balance: number
  income: number
  expense: number
}

export type ReportsData = {
  /** Distribución de gastos del mes seleccionado por categoría */
  expensesByCategory: ExpenseSlice[]
  /** Ingresos vs gastos de los últimos 6 meses (incluye el seleccionado) */
  last6Months: MonthlyComparison[]
  /** Balance acumulado día a día del mes seleccionado */
  dailyBalance: DailyBalancePoint[]
  /** Totales del mes seleccionado */
  totals: {
    income: number
    expense: number
    balance: number
    transactionCount: number
  }
}

const EMPTY: ReportsData = {
  expensesByCategory: [],
  last6Months: [],
  dailyBalance: [],
  totals: { income: 0, expense: 0, balance: 0, transactionCount: 0 },
}

const MONTH_SHORT = new Intl.DateTimeFormat('es-CO', { month: 'short' })

/**
 * Hook que precalcula los 3 datasets para los charts del módulo Reportes.
 *
 * Estrategia:
 *   - Trae 6 meses de transacciones en UNA query (rango: 5 meses atrás → fin del seleccionado)
 *   - Calcula los 3 datasets client-side
 *   - Realtime: re-fetch cuando cambia algo en transactions
 */
export function useReports({ month, year }: { month: number; year: number }) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [data, setData] = useState<ReportsData>(EMPTY)
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReports = useCallback(async () => {
    if (!userId) {
      setData(EMPTY)
      setLoading(false)
      return
    }

    // Rango: hace 5 meses (inicio) → primer día del mes siguiente al seleccionado (exclusive end)
    const startPeriod = shiftMonth(month, year, -5)
    const startIso = toIsoDate(firstDayOfMonth(startPeriod.month, startPeriod.year))
    const endIso = toIsoDate(firstDayOfNextMonth(month, year))
    const monthStartIso = toIsoDate(firstDayOfMonth(month, year))

    setError(null)
    const { data: txs, error: err } = await supabase
      .from('transactions')
      .select('*, category:categories(*)')
      .eq('user_id', userId)
      .gte('date', startIso)
      .lt('date', endIso)
      .order('date', { ascending: true })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    const txList = (txs ?? []) as TransactionWithCategory[]

    /* ---------- 1. Expenses by category (mes seleccionado) ---------- */
    const monthTxs = txList.filter((t) => t.date >= monthStartIso)
    const monthExpenses = monthTxs.filter((t) => t.type === 'expense')

    const byCategory = new Map<
      string,
      { name: string; emoji: string; color: string; amount: number }
    >()
    let totalExpenseMonth = 0
    let totalIncomeMonth = 0
    for (const t of monthTxs) {
      if (t.type === 'income') totalIncomeMonth += Number(t.amount)
    }
    for (const t of monthExpenses) {
      const amt = Number(t.amount)
      totalExpenseMonth += amt
      const key = t.category?.id ?? '__none'
      const prev = byCategory.get(key)
      if (prev) {
        prev.amount += amt
      } else {
        byCategory.set(key, {
          name: t.category?.name ?? 'Sin categoría',
          emoji: t.category?.emoji ?? '💰',
          color: t.category?.color ?? '#6C63FF',
          amount: amt,
        })
      }
    }

    const expensesByCategory: ExpenseSlice[] = Array.from(byCategory.entries())
      .map(([id, v]) => ({
        categoryId: id,
        categoryName: v.name,
        emoji: v.emoji,
        color: v.color,
        amount: v.amount,
        percentage: totalExpenseMonth > 0 ? v.amount / totalExpenseMonth : 0,
      }))
      .sort((a, b) => b.amount - a.amount)

    /* ---------- 2. Last 6 months (income vs expense) ---------- */
    // Construimos el array vacío con los 6 períodos en orden
    const last6: MonthlyComparison[] = []
    for (let i = 5; i >= 0; i--) {
      const p = shiftMonth(month, year, -i)
      const labelDate = firstDayOfMonth(p.month, p.year)
      const label = MONTH_SHORT.format(labelDate).replace(/\./g, '')
      last6.push({
        month: p.month,
        year: p.year,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        income: 0,
        expense: 0,
        balance: 0,
        isCurrent: p.month === month && p.year === year,
      })
    }

    for (const t of txList) {
      const d = new Date(t.date)
      const m = d.getMonth() + 1
      const y = d.getFullYear()
      const slot = last6.find((x) => x.month === m && x.year === y)
      if (!slot) continue
      const amt = Number(t.amount)
      if (t.type === 'income') slot.income += amt
      else if (t.type === 'expense') slot.expense += amt
    }
    for (const s of last6) s.balance = s.income - s.expense

    /* ---------- 3. Balance diario del mes ---------- */
    const monthStart = firstDayOfMonth(month, year)
    const monthEnd = firstDayOfNextMonth(month, year)
    const daysInMonth = Math.round(
      (monthEnd.getTime() - monthStart.getTime()) / 86_400_000,
    )

    // Incremento diario (income +, expense -)
    const dailyDeltas = new Map<number, { income: number; expense: number }>()
    for (const t of monthTxs) {
      const day = new Date(t.date).getDate()
      const prev = dailyDeltas.get(day) ?? { income: 0, expense: 0 }
      const amt = Number(t.amount)
      if (t.type === 'income') prev.income += amt
      else if (t.type === 'expense') prev.expense += amt
      dailyDeltas.set(day, prev)
    }

    const dailyBalance: DailyBalancePoint[] = []
    let cumBalance = 0
    for (let d = 1; d <= daysInMonth; d++) {
      const delta = dailyDeltas.get(d) ?? { income: 0, expense: 0 }
      cumBalance += delta.income - delta.expense
      dailyBalance.push({
        day: d,
        balance: cumBalance,
        income: delta.income,
        expense: delta.expense,
      })
    }

    setData({
      expensesByCategory,
      last6Months: last6,
      dailyBalance,
      totals: {
        income: totalIncomeMonth,
        expense: totalExpenseMonth,
        balance: totalIncomeMonth - totalExpenseMonth,
        transactionCount: monthTxs.length,
      },
    })
    setLoading(false)
  }, [userId, month, year])

  useEffect(() => {
    setLoading(true)
    fetchReports()
  }, [fetchReports])

  const fetchRef = useRef(fetchReports)
  useEffect(() => {
    fetchRef.current = fetchReports
  }, [fetchReports])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`reports:${userId}:${channelKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${userId}`,
        },
        () => fetchRef.current(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, channelKey])

  // Memoizamos data si nada cambió referencialmente
  return useMemo(
    () => ({ data, isLoading, error, refetch: fetchReports }),
    [data, isLoading, error, fetchReports],
  )
}
