import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from 'next-themes'

import './index.css'
import App from './App.tsx'
import { Toaster } from '@/components/ui/sonner'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { SWUpdateHandler } from '@/components/SWUpdateHandler'

/**
 * Punto de entrada de FinTrack.
 *
 * Estructura:
 *   <StrictMode>
 *     <ErrorBoundary>           ← atrapa crashes globales
 *       <ThemeProvider>         ← next-themes (light/dark/system)
 *         <App />               ← BrowserRouter + rutas
 *         <Toaster />           ← sonner para notificaciones
 *         <SWUpdateHandler />   ← service worker + toast de update
 *       </ThemeProvider>
 *     </ErrorBoundary>
 *   </StrictMode>
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        enableSystem
        disableTransitionOnChange
      >
        <App />
        <Toaster />
        <SWUpdateHandler />
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
)
