/**
 * Helpers de formato globales para FinTrack.
 *
 * Moneda exclusiva: COP (pesos colombianos)
 *   - Separador de miles: punto
 *   - Sin decimales (los pesos no se fraccionan)
 *   - Prefijo "$"
 *   - Ejemplo: 1250000 → "$1.250.000"
 */

const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/**
 * Formatea un monto en pesos colombianos.
 *   formatCOP(1250000) → "$1.250.000"
 *   formatCOP(0)       → "$0"
 *   formatCOP(-50000)  → "-$50.000"
 *   formatCOP(null)    → "$0"
 */
export function formatCOP(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '$0'
  const n = typeof amount === 'string' ? Number(amount) : amount
  if (!Number.isFinite(n)) return '$0'
  // Intl pone "COP" o "COP$" en algunas plataformas; forzamos "$" puro.
  return cop.format(n).replace(/\s?COP\s?/g, '').replace(/^/, n < 0 ? '' : '')
}

/**
 * Formatea con signo + o − explícito (útil para deltas / variaciones).
 *   formatCOPWithSign(1500)  → "+$1.500"
 *   formatCOPWithSign(-1500) → "−$1.500"
 */
export function formatCOPWithSign(amount: number): string {
  if (amount === 0) return '$0'
  const abs = Math.abs(amount)
  return amount > 0 ? `+${formatCOP(abs)}` : `−${formatCOP(abs)}`
}

/**
 * Parsea un string formateado como COP de vuelta a número.
 *   parseCOP("$1.250.000") → 1250000
 *   parseCOP("1.250.000")  → 1250000
 *   parseCOP("")           → 0
 */
export function parseCOP(input: string): number {
  if (!input) return 0
  const cleaned = input.replace(/[^0-9-]/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

/* ============================================================
 *  Fechas (en español de Colombia)
 * ============================================================ */
const fullDateFmt = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const shortDateFmt = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
})

const monthYearFmt = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
})

/** "5 de mayo de 2026" */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return fullDateFmt.format(d)
}

/** "5 may" */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return shortDateFmt.format(d).replace('.', '')
}

/** "mayo de 2026" */
export function formatMonthYear(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return monthYearFmt.format(d)
}

/** "Hoy" / "Ayer" / "5 may" según cercanía */
export function formatDateRelative(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays === -1) return 'Mañana'
  if (diffDays > 0 && diffDays < 7) return `Hace ${diffDays} días`
  return formatDateShort(d)
}

/**
 * Etiqueta más rica para headers de grupos en la lista de transacciones.
 *   Hoy / Ayer
 *   "Lunes 5 may" si está en la última semana
 *   "5 may 2025" si es más viejo
 */
const weekdayFmt = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
})
const fullShortFmt = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
export function formatDateLabel(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays > 0 && diffDays < 7) {
    // "lunes, 5 may" → capitalizamos el día
    const s = weekdayFmt.format(d).replace(/\./g, '')
    return s.charAt(0).toUpperCase() + s.slice(1)
  }
  return fullShortFmt.format(d).replace(/\./g, '')
}

/* ============================================================
 *  Helpers numéricos
 * ============================================================ */

/** Convierte 0.42 → "42%" (sin decimales) */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

/** Limita un número entre min y max (clamp) */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max)
}
