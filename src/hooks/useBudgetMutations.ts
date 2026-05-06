import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type { Budget, BudgetInsert, BudgetUpdate } from '@/types/database'

/**
 * Mutaciones para budgets.
 *
 * Hay un UNIQUE (user_id, category_id, month, year) en la DB.
 * El trigger SQL handle_new_budget calcula automáticamente el `spent` inicial
 * basado en transacciones existentes del mismo mes.
 */

export function useCreateBudget() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    input: Omit<BudgetInsert, 'user_id'>,
  ): Promise<{ data: Budget | null; error: string | null }> {
    if (!userId) {
      const msg = 'No hay sesión activa'
      setError(msg)
      return { data: null, error: msg }
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('budgets')
      .insert({ ...input, user_id: userId })
      .select()
      .single()
    setLoading(false)
    if (err) {
      // Mapear error de unique constraint
      const msg = err.message.includes('budgets_unique_period')
        ? 'Ya existe un presupuesto para esa categoría este mes'
        : err.message
      setError(msg)
      return { data: null, error: msg }
    }
    return { data, error: null }
  }

  return { run, isLoading, error }
}

export function useUpdateBudget() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    id: string,
    patch: BudgetUpdate,
  ): Promise<{ data: Budget | null; error: string | null }> {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('budgets')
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

export function useDeleteBudget() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(id: string): Promise<{ error: string | null }> {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('budgets').delete().eq('id', id)
    setLoading(false)
    if (err) {
      setError(err.message)
      return { error: err.message }
    }
    return { error: null }
  }

  return { run, isLoading, error }
}
