import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { AuthLayout } from '@/components/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { useUpdatePassword } from '@/hooks/useAuthMutations'
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from '@/lib/auth-schemas'
import { useAuthStore } from '@/stores/auth'

/**
 * Pantalla a la que llega el usuario tras hacer click en el magic link
 * del email de "reset password".
 *
 * En ese momento Supabase ya creó una sesión temporal (la procesa
 * supabase-js automáticamente vía detectSessionInUrl en el client).
 * Solo necesitamos llamar updateUser({ password }) para fijar la nueva.
 */
export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { run: updatePwd, isLoading } = useUpdatePassword()
  const user = useAuthStore((s) => s.user)

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function onSubmit(values: ResetPasswordInput) {
    if (!user) {
      toast.error('El enlace expiró. Solicita uno nuevo.')
      navigate('/forgot-password', { replace: true })
      return
    }
    const { error } = await updatePwd(values.password)
    if (error) {
      toast.error(error)
      return
    }
    toast.success('Contraseña actualizada')
    navigate('/', { replace: true })
  }

  return (
    <AuthLayout
      title="Nueva contraseña"
      subtitle="Elige una contraseña que recuerdes (mínimo 8 caracteres)."
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nueva contraseña</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirmar contraseña</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repite tu contraseña"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Guardando…
              </>
            ) : (
              'Guardar contraseña'
            )}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  )
}
