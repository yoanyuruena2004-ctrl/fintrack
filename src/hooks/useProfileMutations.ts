import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { uploadAvatar, deleteAvatar } from '@/lib/storage'

/**
 * Mutaciones del perfil del usuario.
 *
 * Cada operación actualiza también el store de Zustand (setProfile) para
 * reflejar el cambio inmediatamente sin esperar realtime/refetch.
 */
export function useProfileMutations() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const setProfile = useAuthStore((s) => s.setProfile)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function updateName(name: string): Promise<{ error: string | null }> {
    if (!userId) return { error: 'No hay sesión' }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('profiles')
      .update({ name })
      .eq('user_id', userId)
      .select()
      .single()
    setLoading(false)
    if (err) {
      setError(err.message)
      return { error: err.message }
    }
    if (data) setProfile(data)
    return { error: null }
  }

  async function updateAvatar(file: File): Promise<{ error: string | null }> {
    if (!userId) return { error: 'No hay sesión' }
    setLoading(true)
    setError(null)
    try {
      const url = await uploadAvatar(userId, file)
      const { data, error: err } = await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('user_id', userId)
        .select()
        .single()
      if (err) throw err
      if (data) setProfile(data)
      setLoading(false)
      return { error: null }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al subir avatar'
      setError(msg)
      setLoading(false)
      return { error: msg }
    }
  }

  async function removeAvatar(): Promise<{ error: string | null }> {
    if (!userId) return { error: 'No hay sesión' }
    setLoading(true)
    setError(null)
    try {
      await deleteAvatar(userId)
      const { data, error: err } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('user_id', userId)
        .select()
        .single()
      if (err) throw err
      if (data) setProfile(data)
      setLoading(false)
      return { error: null }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al borrar avatar'
      setError(msg)
      setLoading(false)
      return { error: msg }
    }
  }

  return { updateName, updateAvatar, removeAvatar, isLoading, error }
}
