import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import type { Debt, DebtInsert, DebtUpdate } from '@/types/database'

export function useCreateDebt() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    input: Omit<DebtInsert, 'user_id'>,
  ): Promise<{ data: Debt | null; error: string | null }> {
    if (!userId) {
      const msg = 'No hay sesión activa'
      setError(msg)
      return { data: null, error: msg }
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('debts')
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

export function useUpdateDebt() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    id: string,
    patch: DebtUpdate,
  ): Promise<{ data: Debt | null; error: string | null }> {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('debts')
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

export function useDeleteDebt() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(id: string): Promise<{ error: string | null }> {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('debts').delete().eq('id', id)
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
 * Registra un abono (pago parcial) — suma `amount` al `paid_amount` actual.
 * Read-then-write (mismo trade-off que `addContribution` de savings goals).
 *
 * El trigger SQL `handle_debt_progress` setea `completed_at` cuando
 * `paid_amount >= total_amount`.
 */
export function useAddPayment() {
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(
    debtId: string,
    amount: number,
  ): Promise<{ data: Debt | null; error: string | null; completed: boolean }> {
    setLoading(true)
    setError(null)

    const { data: debt, error: readErr } = await supabase
      .from('debts')
      .select('id, paid_amount, total_amount')
      .eq('id', debtId)
      .single()

    if (readErr || !debt) {
      const msg = readErr?.message ?? 'Deuda no encontrada'
      setError(msg)
      setLoading(false)
      return { data: null, error: msg, completed: false }
    }

    const newPaid = Number(debt.paid_amount) + amount
    const willComplete =
      Number(debt.paid_amount) < Number(debt.total_amount) &&
      newPaid >= Number(debt.total_amount)

    const { data, error: err } = await supabase
      .from('debts')
      .update({ paid_amount: newPaid })
      .eq('id', debtId)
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
