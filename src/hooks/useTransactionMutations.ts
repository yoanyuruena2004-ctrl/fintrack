import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type {
  TransactionInsert,
  TransactionUpdate,
  Transaction,
} from '@/types/database'

/**
 * Mutaciones para la tabla `transactions`.
 *
 * El paso 9 (lista) usará update + delete. El paso 8 (modal) solo necesita create.
 */

export function useCreateTransaction() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    input: Omit<TransactionInsert, 'user_id'>,
  ): Promise<{ data: Transaction | null; error: string | null }> {
    if (!userId) {
      const msg = 'No hay sesión activa'
      setError(msg)
      return { data: null, error: msg }
    }

    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('transactions')
      .insert({ ...input, user_id: userId })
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

export function useUpdateTransaction() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    id: string,
    patch: TransactionUpdate,
  ): Promise<{ data: Transaction | null; error: string | null }> {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('transactions')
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

export function useDeleteTransaction() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(id: string): Promise<{ error: string | null }> {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return { error: err.message }
    }
    return { error: null }
  }

  return { run, isLoading, error }
}
