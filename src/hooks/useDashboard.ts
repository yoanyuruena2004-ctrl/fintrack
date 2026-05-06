import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getDashboardRanges } from '@/lib/dates'
import { useAuthStore } from '@/stores/auth'
import type { TransactionWithCategory } from '@/types/database'

export type DashboardData = {
  // KPIs por período (gastos)
  todaySpent: number
  weekSpent: number
  monthSpent: number

  // Mes
  monthIncome: number
  monthExpense: number
  monthBalance: number

  // Presupuesto del mes (suma de TODOS los presupuestos del mes actual)
  totalBudgetLimit: number
  totalBudgetSpent: number

  // Últimas 5 transacciones (con su categoría embebida)
  recentTransactions: TransactionWithCategory[]
}

const EMPTY: DashboardData = {
  todaySpent: 0,
  weekSpent: 0,
  monthSpent: 0,
  monthIncome: 0,
  monthExpense: 0,
  monthBalance: 0,
  totalBudgetLimit: 0,
  totalBudgetSpent: 0,
  recentTransactions: [],
}

/**
 * Hook del Dashboard.
 *
 * - Trae las transacciones del MES ACTUAL (con categoría embebida via join)
 * - Calcula todos los agregados en JS (rápido, evita 4 queries separadas)
 * - Suma los presupuestos del mes actual (limit + spent)
 * - Se suscribe vía Realtime a cambios en `transactions` y `budgets`
 *   → cuando algo cambia (incluso desde otro device), refetch automático
 */
export function useDashboard() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [data, setData] = useState<DashboardData>(EMPTY)
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(
    async function fetchData() {
      if (!userId) {
        setData(EMPTY)
        setLoading(false)
        return
      }

      const r = getDashboardRanges()
      setError(null)

      try {
        // Dos queries en paralelo: transacciones + presupuestos
        const [txRes, budgetRes] = await Promise.all([
          supabase
            .from('transactions')
            .select('*, category:categories(*)')
            .eq('user_id', userId)
            .gte('date', r.monthStartIso)
            .lt('date', r.monthEndIso)
            .order('date', { ascending: false })
            .order('created_at', { ascending: false }),

          supabase
            .from('budgets')
            .select('amount_limit, spent')
            .eq('user_id', userId)
            .eq('month', r.month)
            .eq('year', r.year),
        ])

        if (txRes.error) throw txRes.error
        if (budgetRes.error) throw budgetRes.error

        const txs = (txRes.data ?? []) as TransactionWithCategory[]

        // Agregaciones en una sola pasada
        let todaySpent = 0
        let weekSpent = 0
        let monthSpent = 0
        let monthIncome = 0
        for (const t of txs) {
          if (t.type === 'expense') {
            monthSpent += Number(t.amount)
            if (t.date >= r.weekStartIso) weekSpent += Number(t.amount)
            if (t.date >= r.todayIso) todaySpent += Number(t.amount)
          } else if (t.type === 'income') {
            monthIncome += Number(t.amount)
          }
          // type === 'transfer' no afecta balance ni KPIs
        }

        // Cast explícito: Supabase a veces colapsa tipos de partial-select a `never[]`
        const budgets = (budgetRes.data ?? []) as Array<{
          amount_limit: number
          spent: number
        }>
        const totalBudgetLimit = budgets.reduce(
          (s, b) => s + Number(b.amount_limit),
          0,
        )
        const totalBudgetSpent = budgets.reduce(
          (s, b) => s + Number(b.spent),
          0,
        )

        setData({
          todaySpent,
          weekSpent,
          monthSpent,
          monthIncome,
          monthExpense: monthSpent,
          monthBalance: monthIncome - monthSpent,
          totalBudgetLimit,
          totalBudgetSpent,
          recentTransactions: txs.slice(0, 5),
        })
      } catch (err) {
        console.error('[useDashboard] error:', err)
        setError(err instanceof Error ? err.message : 'Error desconocido')
      } finally {
        setLoading(false)
      }
    },
    [userId],
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Ref para mantener callback fresca sin que el canal cicle.
  const fetchRef = useRef(fetchData)
  useEffect(() => {
    fetchRef.current = fetchData
  }, [fetchData])

  // Nombre de canal único por instancia → evita colisión si otros hooks
  // suscriben al mismo topic.
  const channelKey = useId()

  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`dashboard:${userId}:${channelKey}`)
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
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'budgets',
          filter: `user_id=eq.${userId}`,
        },
        () => fetchRef.current(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, channelKey])

  return { data, isLoading, error, refetch: fetchData }
}
