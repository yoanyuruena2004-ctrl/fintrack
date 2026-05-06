import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Mail } from 'lucide-react'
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
import { useSignUp } from '@/hooks/useAuthMutations'
import { registerSchema, type RegisterInput } from '@/lib/auth-schemas'
import { useState } from 'react'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { run: signUp, isLoading } = useSignUp()
  const [confirmEmailFor, setConfirmEmailFor] = useState<string | null>(null)

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: RegisterInput) {
    const { data, error } = await signUp(values.email, values.password, values.name)
    if (error) {
      toast.error(error)
      return
    }
    // Si Supabase tiene "Confirm email" activado → no hay sesión, mostramos card
    if (data && !data.session) {
      setConfirmEmailFor(values.email)
      return
    }
    // Si está desactivado → ya hay sesión, vamos al onboarding
    toast.success('¡Cuenta creada!')
    navigate('/onboarding', { replace: true })
  }

  // Vista alternativa: "Revisa tu email"
  if (confirmEmailFor) {
    return (
      <AuthLayout
        title="¡Casi listos!"
        subtitle={`Te enviamos un correo a ${confirmEmailFor}. Confirma tu email y vuelve a iniciar sesión.`}
        footer={
          <Link
            to="/login"
            className="text-primary font-semibold hover:underline"
          >
            Volver al login
          </Link>
        }
      >
        <div className="flex flex-col items-center text-center space-y-4 py-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Mail className="w-7 h-7 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            Si no llega en 1-2 minutos, revisa la carpeta de spam o intenta con
            otro email.
          </p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Crear cuenta"
      subtitle="Toma 30 segundos. Sin tarjeta de crédito."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Iniciar sesión
          </Link>
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="given-name"
                    placeholder="Yoany"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="tu@email.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contraseña</FormLabel>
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
                Creando cuenta…
              </>
            ) : (
              'Crear cuenta'
            )}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  )
}
