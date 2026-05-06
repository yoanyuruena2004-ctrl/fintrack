import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type { Debt, DebtType } from '@/types/database'

/**
 * Trae todas las deudas del usuario y las separa por tipo + activas/completadas.
 *
 * - `owedToMe` = "me deben" (yo soy acreedor)
 * - `iOwe`     = "yo debo" (yo soy deudor)
 *
 * Realtime: misma estrategia que demás hooks (useId + ref).
 */
export function useDebts() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [debts, setDebts] = useState<Debt[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDebts = useCallback(async () => {
    if (!userId) {
      setDebts([])
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: err } = await supabase
      .from('debts')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: true, nullsFirst: true })
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }
    setDebts(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    fetchDebts()
  }, [fetchDebts])

  const fetchRef = useRef(fetchDebts)
  useEffect(() => {
    fetchRef.current = fetchDebts
  }, [fetchDebts])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`debts:${userId}:${channelKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'debts',
          filter: `user_id=eq.${userId}`,
        },
        () => fetchRef.current(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, channelKey])

  // Partición por tipo + estado
  const partitioned = useMemo(() => {
    const owedToMe = { active: [] as Debt[], completed: [] as Debt[] }
    const iOwe = { active: [] as Debt[], completed: [] as Debt[] }

    let totalOwedToMeActive = 0
    let totalIOweActive = 0

    for (const d of debts) {
      const remaining = Number(d.total_amount) - Number(d.paid_amount)
      const target = d.type === 'owed_to_me' ? owedToMe : iOwe
      if (d.completed_at) target.completed.push(d)
      else {
        target.active.push(d)
        if (d.type === 'owed_to_me') totalOwedToMeActive += remaining
        else totalIOweActive += remaining
      }
    }

    return {
      owedToMe,
      iOwe,
      totalOwedToMeActive,
      totalIOweActive,
      netPosition: totalOwedToMeActive - totalIOweActive,
    }
  }, [debts])

  function getDebtsByType(type: DebtType) {
    return type === 'owed_to_me' ? partitioned.owedToMe : partitioned.iOwe
  }

  return {
    debts,
    ...partitioned,
    getDebtsByType,
    isLoading,
    error,
    refetch: fetchDebts,
  }
}
