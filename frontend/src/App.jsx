import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/shared/ProtectedRoute';
import LoadingSpinner from './components/shared/LoadingSpinner';

/* ── Lazy-loaded pages (code-split) ── */
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProgramsPage = lazy(() => import('./pages/ProgramsPage'));
const PoliciesPage = lazy(() => import('./pages/PoliciesPage'));
const EvidencePage = lazy(() => import('./pages/EvidencePage'));
const ExceptionsPage = lazy(() => import('./pages/ExceptionsPage'));
const ExportPage = lazy(() => import('./pages/ExportPage'));
const AuditLogPage = lazy(() => import('./pages/AuditLogPage'));

/**
 * Suspense fallback — centered loading spinner.
 */
function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <LoadingSpinner size="lg" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />

                {/* Protected routes — wrapped in Layout */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <DashboardPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/programs"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <ProgramsPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/policies"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <PoliciesPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/evidence"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <EvidencePage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/exceptions"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <ExceptionsPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/export"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <ExportPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/audit-log"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <AuditLogPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />

                {/* Catch-all → redirect to landing */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
