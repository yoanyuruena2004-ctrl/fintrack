import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { currentPeriod } from '@/lib/dates'
import type { BudgetWithCategory } from '@/types/database'

/**
 * Trae los presupuestos del mes/año dado (default: actual) con su categoría
 * embebida vía join. Se suscribe a Realtime → si cambian budgets o el spent
 * cambia (vía trigger SQL al insertar transactions), se refresca solo.
 */
export function useBudgets(period?: { month: number; year: number }) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const cur = period ?? currentPeriod()
  const month = cur.month
  const year = cur.year

  const [budgets, setBudgets] = useState<BudgetWithCategory[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBudgets = useCallback(async () => {
    if (!userId) {
      setBudgets([])
      setLoading(false)
      return
    }
    setError(null)

    const { data, error: err } = await supabase
      .from('budgets')
      .select('*, category:categories(*)')
      .eq('user_id', userId)
      .eq('month', month)
      .eq('year', year)
      .order('amount_limit', { ascending: false })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    setBudgets((data ?? []) as BudgetWithCategory[])
    setLoading(false)
  }, [userId, month, year])

  useEffect(() => {
    setLoading(true)
    fetchBudgets()
  }, [fetchBudgets])

  // Ref para callback de realtime
  const fetchRef = useRef(fetchBudgets)
  useEffect(() => {
    fetchRef.current = fetchBudgets
  }, [fetchBudgets])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`budgets:${userId}:${channelKey}`)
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

  // Resumen agregado
  const summary = useMemo(() => {
    let totalLimit = 0
    let totalSpent = 0
    let overBudgetCount = 0
    for (const b of budgets) {
      totalLimit += Number(b.amount_limit)
      totalSpent += Number(b.spent)
      if (Number(b.spent) > Number(b.amount_limit)) overBudgetCount++
    }
    return {
      totalLimit,
      totalSpent,
      totalAvailable: totalLimit - totalSpent,
      overBudgetCount,
      ratio: totalLimit > 0 ? totalSpent / totalLimit : 0,
    }
  }, [budgets])

  return { budgets, summary, isLoading, error, refetch: fetchBudgets, period: { month, year } }
}
