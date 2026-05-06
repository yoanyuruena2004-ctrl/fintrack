import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { firstDayOfMonth, firstDayOfNextMonth, toIsoDate } from '@/lib/dates'
import type {
  TransactionWithCategory,
  TransactionType,
} from '@/types/database'

export type TransactionFilters = {
  /** 1-12 — mes que se está viendo */
  month: number
  /** Año del mes que se está viendo */
  year: number
  /** Filtro de tipo. `null` = todos. */
  type: TransactionType | null
  /** Filtro de categoría. `null` = todas. */
  categoryId: string | null
  /** Búsqueda libre en `description` (case-insensitive, client-side). */
  search: string
}

export type DateGroup = {
  /** ISO date "YYYY-MM-DD" */
  date: string
  transactions: TransactionWithCategory[]
}

/**
 * Hook de la lista de transacciones para el módulo /transactions.
 *
 * Estrategia:
 *   - Trae TODAS las transacciones del mes seleccionado en una query
 *   - Filtros tipo/categoría/búsqueda se aplican CLIENT-SIDE → instantáneos
 *   - Solo cambia query de Supabase cuando cambia mes/año
 *   - Realtime: se suscribe a inserts/updates/deletes de transactions
 */
export function useTransactionsList(filters: TransactionFilters) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [allTransactions, setAllTransactions] = useState<
    TransactionWithCategory[]
  >([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Solo el mes/año disparan re-fetch. Los demás filtros son client-side.
  const { month, year } = filters

  const fetchTransactions = useCallback(async () => {
    if (!userId) {
      setAllTransactions([])
      setLoading(false)
      return
    }

    const startIso = toIsoDate(firstDayOfMonth(month, year))
    const endIso = toIsoDate(firstDayOfNextMonth(month, year))

    setError(null)
    const { data, error: err } = await supabase
      .from('transactions')
      .select('*, category:categories(*)')
      .eq('user_id', userId)
      .gte('date', startIso)
      .lt('date', endIso)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    setAllTransactions((data ?? []) as TransactionWithCategory[])
    setLoading(false)
  }, [userId, month, year])

  useEffect(() => {
    setLoading(true)
    fetchTransactions()
  }, [fetchTransactions])

  // Ref para callback de realtime
  const fetchRef = useRef(fetchTransactions)
  useEffect(() => {
    fetchRef.current = fetchTransactions
  }, [fetchTransactions])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`transactions-list:${userId}:${channelKey}`)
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

  // Filtros client-side
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    return allTransactions.filter((t) => {
      if (filters.type && t.type !== filters.type) return false
      if (filters.categoryId && t.category_id !== filters.categoryId) return false
      if (q) {
        const desc = (t.description ?? '').toLowerCase()
        const cat = (t.category?.name ?? '').toLowerCase()
        if (!desc.includes(q) && !cat.includes(q)) return false
      }
      return true
    })
  }, [allTransactions, filters.type, filters.categoryId, filters.search])

  // Agrupado por fecha (ya viene ordenado DESC del query)
  const groups = useMemo<DateGroup[]>(() => {
    const map = new Map<string, TransactionWithCategory[]>()
    for (const t of filtered) {
      if (!map.has(t.date)) map.set(t.date, [])
      map.get(t.date)!.push(t)
    }
    return Array.from(map.entries()).map(([date, transactions]) => ({
      date,
      transactions,
    }))
  }, [filtered])

  // Agregados del mes (sobre TODOS los del mes, no solo los filtrados)
  const summary = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of allTransactions) {
      if (t.type === 'income') income += Number(t.amount)
      else if (t.type === 'expense') expense += Number(t.amount)
    }
    return { income, expense, balance: income - expense, count: allTransactions.length }
  }, [allTransactions])

  return {
    groups,
    summary,
    isLoading,
    error,
    refetch: fetchTransactions,
    filteredCount: filtered.length,
    totalCount: allTransactions.length,
  }
}
