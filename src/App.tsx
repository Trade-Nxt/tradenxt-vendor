import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './stores/authStore';
import api from './services/api';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import ShipmentsPage from './pages/ShipmentsPage';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import PerformancePage from './pages/PerformancePage';
import PaymentsPage from './pages/PaymentsPage';
import VendorWalletPage from './pages/VendorWalletPage';
import VendorTransactionsPage from './pages/VendorTransactionsPage';
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';
import PurchaseOrderPage from './pages/PurchaseOrderPage';
import PurchaseOrdersPage from './pages/PurchaseOrdersPage';
import ProductCatalogPage from './pages/ProductCatalogPage';
import RequestOnboardingPage from './pages/RequestOnboardingPage';
import HelpSupportPage from './pages/HelpSupportPage';
import VendorRateCardsPage from './pages/VendorRateCardsPage';
import DashboardLayout from './components/layout/DashboardLayout';

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  if (!isAuthenticated) {
    const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175';
    window.location.href = `${loginUrl}/vendor-login`;
    return null;
  }
  
  return <DashboardLayout>{children}</DashboardLayout>;
}

// Public Route Component (redirect if already logged in)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function App({ basename = '' }: { basename?: string }) {
  const { isAuthenticated, logout } = useAuthStore();

  // Ingest token from URL when arriving from tradenxt-login
  // NOTE: main.tsx already wrote to vendor-auth-storage before React rendered.
  // This useEffect syncs the in-memory Zustand store and redirects.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get('token');
    if (tokenFromUrl) {
      const userParam = params.get('user');
      let userData: any = null;
      if (userParam) {
        try { userData = JSON.parse(atob(userParam)); } catch {}
      }
      useAuthStore.setState({
        token: tokenFromUrl,
        isAuthenticated: true,
        ...(userData ? { user: userData } : {})
      });
      // Redirect to /{vendorHandle}/dashboard — strip query params, preserve pathname
      const handle = userData?.vendorHandle;
      const dashPath = handle ? `/${handle}/dashboard` : '/dashboard';
      window.history.replaceState({}, document.title, dashPath);
      window.location.replace(dashPath);
    }
  }, []);

  // Validate token on app load — only if already authenticated and no token in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('token')) return; // skip — token ingestion handles this
    if (isAuthenticated) {
      api.get('/auth/me').catch((err) => {
        if (err.response?.status === 401) {
          logout();
        }
      });
    }
  }, []);
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route path="/request-onboarding" element={<RequestOnboardingPage />} />
        <Route path="/help-support" element={<HelpSupportPage />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <OrderDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/purchase-orders"
          element={
            <ProtectedRoute>
              <PurchaseOrdersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/purchase-order/:id"
          element={
            <ProtectedRoute>
              <PurchaseOrderPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/shipments"
          element={
            <ProtectedRoute>
              <ShipmentsPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/invoices"
          element={
            <ProtectedRoute>
              <InvoicesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/invoices/:id"
          element={
            <ProtectedRoute>
              <InvoiceDetailPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments"
          element={
            <ProtectedRoute>
              <PaymentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/wallet"
          element={
            <ProtectedRoute>
              <VendorWalletPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <VendorTransactionsPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/performance"
          element={
            <ProtectedRoute>
              <PerformancePage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/product-catalog"
          element={
            <ProtectedRoute>
              <ProductCatalogPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/rate-cards"
          element={
            <ProtectedRoute>
              <VendorRateCardsPage />
            </ProtectedRoute>
          }
        />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* 404 */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <h1 className="text-6xl font-bold text-yellow mb-4">404</h1>
                <p className="text-xl text-gray-600 mb-4">Page not found</p>
                <a href="/dashboard" className="px-4 py-2 bg-yellow-500 text-black rounded-lg font-medium hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 transition-all duration-200">
                  Go to Dashboard
                </a>
              </div>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
