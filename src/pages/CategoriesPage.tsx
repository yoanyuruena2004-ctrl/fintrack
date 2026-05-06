import { useState } from 'react'
import { ArrowLeft, Plus, Lock, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CategoryFormSheet } from '@/components/profile/CategoryFormSheet'

import { useCategories } from '@/hooks/useCategories'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/database'

export default function CategoriesPage() {
  const { categories, isLoading, error } = useCategories()
  const [editing, setEditing] = useState<Category | null>(null)
  const [creating, setCreating] = useState(false)

  // Separar default vs custom y por tipo
  const defaultCats = categories.filter((c) => c.is_default)
  const customCats = categories.filter((c) => !c.is_default)

  return (
    <div className="px-5 py-5 space-y-5">
      {/* Header */}
      <header className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Volver">
          <Link to="/profile">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight leading-tight">
            Categorías
          </h1>
          <p className="text-xs text-muted-foreground">
            Personaliza emojis, colores y crea las tuyas.
          </p>
        </div>
      </header>

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="font-semibold text-destructive">Error al cargar</p>
          <p className="text-muted-foreground mt-1">{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[60px] rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Custom (arriba — más relevantes) */}
          {customCats.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-muted-foreground px-1">
                Mis categorías ({customCats.length})
              </h2>
              <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
                {customCats.map((c) => (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    onClick={() => setEditing(c)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* CTA crear */}
          <Button
            onClick={() => setCreating(true)}
            variant={customCats.length === 0 ? 'default' : 'outline'}
            className="w-full h-12"
          >
            <Plus className="w-4 h-4" />
            Nueva categoría
          </Button>

          {/* Defaults */}
          {defaultCats.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-muted-foreground px-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Por defecto ({defaultCats.length})
              </h2>
              <div className="rounded-2xl border bg-card overflow-hidden divide-y divide-border/50">
                {defaultCats.map((c) => (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    onClick={() => setEditing(c)}
                  />
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground px-1">
                Tap para personalizar emoji o color. No se pueden eliminar.
              </p>
            </section>
          )}
        </>
      )}

      <CategoryFormSheet open={creating} onOpenChange={setCreating} />
      <CategoryFormSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        category={editing}
      />
    </div>
  )
}

function CategoryRow({
  category,
  onClick,
}: {
  category: Category
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3 text-left',
        'transition-colors hover:bg-muted/40 active:bg-muted/60',
      )}
    >
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
        style={{ backgroundColor: `${category.color}20` }}
      >
        <span aria-hidden>{category.emoji}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{category.name}</p>
        <p className="text-[11px] text-muted-foreground">
          {category.type === 'expense' ? 'Gasto' : 'Ingreso'}
          {category.is_default && ' · default'}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </button>
  )
}
