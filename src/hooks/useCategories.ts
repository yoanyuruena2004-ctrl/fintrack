import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type { Category, CategoryType } from '@/types/database'

/**
 * Trae las categorías del usuario actual.
 *
 * @param type Si se pasa, filtra solo income o expense. Si no, las trae todas.
 *
 * Realtime: usa un nombre de canal ÚNICO por instancia (useId) para evitar
 * colisiones cuando varios componentes usan este hook a la vez (FAB + filtros + edit).
 */
export function useCategories(type?: CategoryType) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCategories = useCallback(async () => {
    if (!userId) {
      setCategories([])
      setLoading(false)
      return
    }
    setError(null)
    let q = supabase
      .from('categories')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('name', { ascending: true })

    if (type) q = q.eq('type', type)

    const { data, error: err } = await q
    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }
    setCategories(data ?? [])
    setLoading(false)
  }, [userId, type])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  // Ref para callback de realtime — no queremos que el canal cicle cuando
  // fetchCategories se regenera (ej: al cambiar el `type`)
  const fetchRef = useRef(fetchCategories)
  useEffect(() => {
    fetchRef.current = fetchCategories
  }, [fetchCategories])

  const channelKey = useId()

  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel(`categories:${userId}:${channelKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `user_id=eq.${userId}`,
        },
        () => fetchRef.current(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, channelKey])

  return { categories, isLoading, error, refetch: fetchCategories }
}
