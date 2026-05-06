import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type { SavingsGoal } from '@/types/database'

/**
 * Trae todas las metas de ahorro del usuario y las separa en activas/completadas.
 * Realtime-ready (mismo patrón que demás hooks).
 */
export function useSavingsGoals() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGoals = useCallback(async () => {
    if (!userId) {
      setGoals([])
      setLoading(false)
      return
    }
    setError(null)
    const { data, error: err } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', userId)
      // Activas primero, ordenadas por deadline cercana (nulls al final)
      .order('completed_at', { ascending: true, nullsFirst: true })
      .order('deadline', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }
    setGoals(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    fetchGoals()
  }, [fetchGoals])

  const fetchRef = useRef(fetchGoals)
  useEffect(() => {
    fetchRef.current = fetchGoals
  }, [fetchGoals])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`savings_goals:${userId}:${channelKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'savings_goals',
          filter: `user_id=eq.${userId}`,
        },
        () => fetchRef.current(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, channelKey])

  // Separar activas/completadas
  const partitioned = useMemo(() => {
    const active: SavingsGoal[] = []
    const completed: SavingsGoal[] = []
    for (const g of goals) {
      if (g.completed_at) completed.push(g)
      else active.push(g)
    }
    return { active, completed }
  }, [goals])

  return {
    goals,
    activeGoals: partitioned.active,
    completedGoals: partitioned.completed,
    isLoading,
    error,
    refetch: fetchGoals,
  }
}
