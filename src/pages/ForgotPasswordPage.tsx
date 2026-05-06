import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { useState } from 'react'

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
import { useRequestPasswordReset } from '@/hooks/useAuthMutations'
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from '@/lib/auth-schemas'

export default function ForgotPasswordPage() {
  const { run: request, isLoading } = useRequestPasswordReset()
  const [sentTo, setSentTo] = useState<string | null>(null)

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordInput) {
    const { error } = await request(values.email)
    if (error) {
      toast.error(error)
      return
    }
    setSentTo(values.email)
  }

  if (sentTo) {
    return (
      <AuthLayout
        title="Revisa tu email"
        subtitle={`Te enviamos un enlace a ${sentTo} para que cambies tu contraseña.`}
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
            El enlace expira en 1 hora. Si no llega, revisa spam o reintenta.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSentTo(null)}
            className="text-xs"
          >
            Usar otro email
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace para crear una nueva."
      footer={
        <Link to="/login" className="text-primary font-semibold hover:underline">
          Volver al login
        </Link>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Enviando…
              </>
            ) : (
              'Enviar enlace'
            )}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  )
}
