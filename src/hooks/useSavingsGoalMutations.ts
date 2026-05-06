import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type {
  SavingsGoal,
  SavingsGoalInsert,
  SavingsGoalUpdate,
} from '@/types/database'

export function useCreateSavingsGoal() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    input: Omit<SavingsGoalInsert, 'user_id'>,
  ): Promise<{ data: SavingsGoal | null; error: string | null }> {
    if (!userId) {
      const msg = 'No hay sesión activa'
      setError(msg)
      return { data: null, error: msg }
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('savings_goals')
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

export function useUpdateSavingsGoal() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    id: string,
    patch: SavingsGoalUpdate,
  ): Promise<{ data: SavingsGoal | null; error: string | null }> {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('savings_goals')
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

export function useDeleteSavingsGoal() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(id: string): Promise<{ error: string | null }> {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase
      .from('savings_goals')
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

/**
 * Registra un abono — suma `amount` al `current_amount` actual.
 *
 * Read-then-write (no atómico). Para un app personal de un solo usuario
 * el riesgo de race condition es prácticamente nulo. Si necesitamos
 * incremento atómico, agregamos una función SQL después.
 *
 * El trigger SQL `handle_goal_progress` marca `completed_at` automáticamente
 * cuando `current_amount >= target_amount`.
 */
export function useAddContribution() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    goalId: string,
    amount: number,
  ): Promise<{ data: SavingsGoal | null; error: string | null; completed: boolean }> {
    setLoading(true)
    setError(null)

    // 1. Leer el current_amount actual
    const { data: goal, error: readErr } = await supabase
      .from('savings_goals')
      .select('id, current_amount, target_amount')
      .eq('id', goalId)
      .single()

    if (readErr || !goal) {
      const msg = readErr?.message ?? 'Meta no encontrada'
      setError(msg)
      setLoading(false)
      return { data: null, error: msg, completed: false }
    }

    const newAmount = Number(goal.current_amount) + amount
    const willComplete =
      Number(goal.current_amount) < Number(goal.target_amount) &&
      newAmount >= Number(goal.target_amount)

    // 2. Update
    const { data, error: err } = await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', goalId)
      .select()
      .single()

    setLoading(false)
    if (err) {
      setError(err.message)
      return { data: null, error: err.message, completed: false }
    }
    return { data, error: null, completed: willComplete }
  }

  return { run, isLoading, error }
}
