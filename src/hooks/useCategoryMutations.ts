import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type {
  Category,
  CategoryInsert,
  CategoryUpdate,
} from '@/types/database'

/**
 * Mutaciones de categorías.
 *
 * Las default (is_default=true) NO se pueden eliminar (RLS lo bloquea con
 * `is_default = false` en la policy). Sí se pueden actualizar (cambiar
 * emoji/color/nombre).
 */

export function useCreateCategory() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    input: Omit<CategoryInsert, 'user_id' | 'is_default'>,
  ): Promise<{ data: Category | null; error: string | null }> {
    if (!userId) return { data: null, error: 'No hay sesión' }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('categories')
      .insert({ ...input, user_id: userId, is_default: false })
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return { data: null, error: err.message }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}

export function useUpdateCategory() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    id: string,
    patch: CategoryUpdate,
  ): Promise<{ data: Category | null; error: string | null }> {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('categories')
      .update(patch)
      .eq('id', id)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return { data: null, error: err.message }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}

export function useDeleteCategory() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(id: string): Promise<{ error: string | null }> {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
    setLoading(false)
    if (err) {
      // RLS bloquea borrar las default
      const msg = err.message.includes('row-level security')
        ? 'No puedes borrar categorías por defecto'
        : err.message
      setError(msg)
      return { error: msg }
    }
    return { error: null }
  }

  return { run, isLoading, error }
}
