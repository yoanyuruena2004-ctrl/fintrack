import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'

import { BottomNav } from '@/components/layout/BottomNav'
import { QuickAddSheet } from '@/components/QuickAddSheet'
import { IosInstallPrompt } from '@/components/IosInstallPrompt'

/**
 * Layout principal de la app autenticada.
 *
 * - Renderiza el `<Outlet />` con transición fade+slide entre rutas
 * - Bottom Nav fija con FAB+ que abre el QuickAddSheet
 * - Padding bottom para que el contenido no quede tapado por la nav
 * - Banner iOS PWA al fondo (solo aparece en iPhone Safari)
 */
export function AppLayout() {
  const location = useLocation()
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Contenido — animado entre rutas */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="pb-[88px]" // espacio para que la nav no tape contenido
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      {/* Bottom navigation */}
      <BottomNav onAddClick={() => setQuickAddOpen(true)} />

      {/* Modal del FAB+ */}
      <QuickAddSheet open={quickAddOpen} onOpenChange={setQuickAddOpen} />

      {/* Prompt de instalación iOS */}
      <IosInstallPrompt />
    </div>
  )
}
