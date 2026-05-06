/**
 * Helpers de rangos de fecha en zona local del navegador.
 *
 * Las transacciones se guardan como `date` (sin hora) en Supabase, así que
 * comparamos contra strings ISO `YYYY-MM-DD`.
 *
 * Convención FinTrack: la semana empieza en LUNES (es-CO).
 */

/** "YYYY-MM-DD" en zona local. NO usa toISOString() porque ese es UTC. */
export function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Hoy a las 00:00 hora local. */
export function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/** Lunes 00:00 de la semana actual. */
export function startOfWeek(): Date {
  const d = startOfToday()
  // getDay(): 0=Domingo ... 6=Sábado. Queremos lunes como inicio.
  const dayOfWeek = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dayOfWeek)
  return d
}

/** Día 1 del mes actual a las 00:00. */
export function startOfMonth(): Date {
  return new Date(new Date().getFullYear(), new Date().getMonth(), 1)
}

/** Día 1 del mes siguiente a las 00:00 (exclusive end). */
export function startOfNextMonth(): Date {
  return new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
}

/** {month: 1-12, year: 4 digits} del mes actual. */
export function currentPeriod(): { month: number; year: number } {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

/** Rangos pre-calculados para el dashboard (todo en YYYY-MM-DD local). */
export type DashboardRanges = {
  todayIso: string
  weekStartIso: string
  monthStartIso: string
  monthEndIso: string // exclusive
  month: number
  year: number
}

export function getDashboardRanges(): DashboardRanges {
  const todayIso = toIsoDate(startOfToday())
  const weekStartIso = toIsoDate(startOfWeek())
  const monthStartIso = toIsoDate(startOfMonth())
  const monthEndIso = toIsoDate(startOfNextMonth())
  const { month, year } = currentPeriod()
  return { todayIso, weekStartIso, monthStartIso, monthEndIso, month, year }
}

/* ============================================================
 *  Navegación mes a mes (para el módulo Transacciones / Reportes)
 * ============================================================ */

/** Primer día del mes a las 00:00 local. */
export function firstDayOfMonth(month: number, year: number): Date {
  return new Date(year, month - 1, 1)
}

/** Primer día del SIGUIENTE mes (usado como exclusive end). */
export function firstDayOfNextMonth(month: number, year: number): Date {
  return new Date(year, month, 1)
}

/** Avanzar/retroceder un mes desde un período dado. */
export function shiftMonth(
  month: number,
  year: number,
  delta: number,
): { month: number; year: number } {
  // month es 1-12. Usamos Date para que maneje los saltos de año.
  const d = new Date(year, month - 1 + delta, 1)
  return { month: d.getMonth() + 1, year: d.getFullYear() }
}

/**
 * "mayo 2026" — etiqueta del header de mes.
 * Capitalizamos la primera letra (Intl es-CO la pone minúscula).
 */
const monthLabelFmt = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
})
export function formatPeriod(month: number, year: number): string {
  const s = monthLabelFmt.format(firstDayOfMonth(month, year))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Días entre HOY y `deadline` (positivo = futuro, negativo = pasado).
 * Acepta date string "YYYY-MM-DD" o Date.
 */
export function daysUntil(deadline: Date | string): number {
  const target = typeof deadline === 'string' ? new Date(deadline) : deadline
  target.setHours(0, 0, 0, 0)
  const today = startOfToday()
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}
