import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

import { useAuthInit } from '@/hooks/useAuthInit'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/route-guards'
import { AppLayout } from '@/components/layout/AppLayout'

// Páginas EAGER (se incluyen en el bundle inicial)
// Justificación:
//   - LoginPage: primera pantalla cuando no hay sesión, sin spinner = mejor UX
//   - HomePage: pantalla principal post-login
//   - ProfilePage: tab del bottom nav, debe cargar instantáneo
import LoginPage from '@/pages/LoginPage'
import HomePage from '@/pages/HomePage'
import ProfilePage from '@/pages/ProfilePage'

// Páginas LAZY (chunks separados, se descargan al navegar)
// Recharts (en ReportsPage) sola pesa ~300 KB → impacto grande en bundle inicial.
const RegisterPage = lazy(() => import('@/pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'))
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'))
const TransactionsPage = lazy(() => import('@/pages/TransactionsPage'))
const ReportsPage = lazy(() => import('@/pages/ReportsPage'))
const BudgetsPage = lazy(() => import('@/pages/BudgetsPage'))
const SavingsPage = lazy(() => import('@/pages/SavingsPage'))
const DebtsPage = lazy(() => import('@/pages/DebtsPage'))
const CategoriesPage = lazy(() => import('@/pages/CategoriesPage'))

/** Loader para chunks lazy — minimal, no block. */
function PageLoader() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
  )
}

/**
 * Router raíz de FinTrack.
 *
 *   PUBLICAS (sin sesión):       /login /register /forgot-password
 *   ABIERTAS:                    /reset-password (magic link)
 *   PRIVADAS sin nav:            /onboarding
 *   PRIVADAS con bottom nav:     / /transactions /reports /profile
 *                                /budgets /goals /debts /categories
 */
function App() {
  useAuthInit()

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Públicas */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Privadas */}
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<OnboardingPage />} />

            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              {/* Módulos secundarios */}
              <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/goals" element={<SavingsPage />} />
              <Route path="/debts" element={<DebtsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
