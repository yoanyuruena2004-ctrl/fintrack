import { Skeleton } from '@/components/ui/skeleton'

/**
 * Loading state del Dashboard — preserva la misma estructura visual que
 * el dashboard real para evitar layout shift al terminar de cargar.
 */
export function DashboardSkeleton() {
  return (
    <div className="p-5 space-y-5 animate-pulse">
      {/* Saludo */}
      <header className="space-y-1.5">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-7 w-40" />
      </header>

      {/* Card balance */}
      <Skeleton className="h-[110px] w-full rounded-2xl" />

      {/* 3 KPIs */}
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[60px] rounded-xl" />
        ))}
      </div>

      {/* Presupuesto */}
      <Skeleton className="h-[88px] w-full rounded-2xl" />

      {/* Lista de transacciones */}
      <div className="space-y-2 pt-2">
        <Skeleton className="h-4 w-32" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <Skeleton className="w-11 h-11 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
}
