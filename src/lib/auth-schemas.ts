import { z } from 'zod'

/**
 * Schemas de validación para los formularios de auth (Zod).
 *
 * Mensajes en español. Cada schema exporta también su tipo TS inferido.
 */

const emailSchema = z
  .string()
  .min(1, 'Ingresa tu email')
  .email('Email inválido')

const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .max(72, 'Máximo 72 caracteres') // límite de bcrypt en Supabase

const nameSchema = z
  .string()
  .min(2, 'Mínimo 2 caracteres')
  .max(60, 'Máximo 60 caracteres')
  .regex(/^[\p{L}\s'.-]+$/u, 'Solo letras y espacios')

/* ============================================================
 *  /login
 * ============================================================ */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
export type LoginInput = z.infer<typeof loginSchema>

/* ============================================================
 *  /register
 * ============================================================ */
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })
export type RegisterInput = z.infer<typeof registerSchema>

/* ============================================================
 *  /forgot-password
 * ============================================================ */
export const forgotPasswordSchema = z.object({
  email: emailSchema,
})
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>

/* ============================================================
 *  /reset-password
 * ============================================================ */
export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
