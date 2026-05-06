import { useState } from 'react'
import { Share2, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { formatCOP, formatPercent } from '@/lib/format'
import { formatPeriod } from '@/lib/dates'
import type { ReportsData } from '@/hooks/useReports'

/**
 * Genera un resumen en texto plano del mes y lo comparte (Web Share API)
 * o lo copia al portapapeles como fallback.
 *
 * Pensado para WhatsApp / Telegram / etc.
 */
export function ShareReportCard({
  month,
  year,
  data,
}: {
  month: number
  year: number
  data: ReportsData
}) {
  const [copied, setCopied] = useState(false)
  const text = buildSummaryText(month, year, data)
  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share

  async function share() {
    if (canNativeShare) {
      try {
        await navigator.share({ text, title: 'Mi resumen FinTrack' })
      } catch (err) {
        // El usuario canceló — no hacemos nada
        if ((err as Error).name !== 'AbortError') {
          toast.error('No se pudo compartir')
        }
      }
    } else {
      copy()
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('Resumen copiado al portapapeles')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('No se pudo copiar')
    }
  }

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
          <Share2 className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Compartir resumen</p>
          <p className="text-xs text-muted-foreground">
            Manda este resumen por WhatsApp, mail, etc.
          </p>
        </div>
      </div>

      {/* Preview */}
      <pre className="text-[11px] leading-snug bg-muted/40 rounded-lg p-3 max-h-[140px] overflow-y-auto whitespace-pre-wrap font-mono">
        {text}
      </pre>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={copy} variant="outline" size="sm" className="h-9">
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copiar
            </>
          )}
        </Button>
        <Button onClick={share} size="sm" className="h-9">
          <Share2 className="w-3.5 h-3.5" />
          {canNativeShare ? 'Compartir' : 'Copiar'}
        </Button>
      </div>
    </div>
  )
}

function buildSummaryText(
  month: number,
  year: number,
  data: ReportsData,
): string {
  const period = formatPeriod(month, year)
  const { totals, expensesByCategory } = data
  const balanceLine =
    totals.balance >= 0
      ? `💰 Balance: +${formatCOP(totals.balance)}`
      : `💸 Balance: −${formatCOP(Math.abs(totals.balance))}`

  const lines: string[] = [
    `📊 *FinTrack — ${period}*`,
    '',
    balanceLine,
    `📈 Ingresos: ${formatCOP(totals.income)}`,
    `📉 Gastos:  ${formatCOP(totals.expense)}`,
    `🧾 Movimientos: ${totals.transactionCount}`,
  ]

  if (expensesByCategory.length > 0) {
    lines.push('', '*Gastos por categoría:*')
    for (const c of expensesByCategory.slice(0, 8)) {
      const pad = c.amount >= 1_000_000 ? '  ' : '   '
      lines.push(
        `${c.emoji} ${c.categoryName}${pad}${formatCOP(c.amount)} (${formatPercent(c.percentage)})`,
      )
    }
    if (expensesByCategory.length > 8) {
      lines.push(`...y ${expensesByCategory.length - 8} más`)
    }
  }

  lines.push('', '_Generado con FinTrack_ 💜')
  return lines.join('\n')
}
