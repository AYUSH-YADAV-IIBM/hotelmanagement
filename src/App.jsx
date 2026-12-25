import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TenantProvider } from './context/TenantContext';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IntroSplash } from './components/intro/IntroSplash';
import { PageTransition } from './components/ui/PageTransition';
import { LandingPage } from './features/landing/LandingPage';
import { StaffAuthGate } from './features/auth/StaffAuthGate';

// Lazy-load secondary & heavy routes so the initial homepage bundle stays fast
const MenuPage = lazy(() =>
  import('./features/menu/MenuPage').then((m) => ({ default: m.MenuPage }))
);
const CartPage = lazy(() =>
  import('./features/cart/CartPage').then((m) => ({ default: m.CartPage }))
);
const QROrderingPage = lazy(() =>
  import('./features/qr/QROrderingPage').then((m) => ({ default: m.QROrderingPage }))
);
const QRScannerPage = lazy(() =>
  import('./features/qr/QRScannerPage').then((m) => ({ default: m.QRScannerPage }))
);
const OrdersPage = lazy(() =>
  import('./features/orders/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const OrderSuccessPage = lazy(() =>
  import('./features/orders/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const TrackOrderPage = lazy(() =>
  import('./features/orders/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const ContactPage = lazy(() =>
  import('./features/contact/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const OwnerDashboard = lazy(() =>
  import('./features/owner/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard }))
);
const KitchenDashboard = lazy(() =>
  import('./features/kitchen/KitchenDashboard').then((m) => ({ default: m.KitchenDashboard }))
);
const SuperAdminDashboard = lazy(() =>
  import('./features/admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5EBDD] text-sm font-medium text-[#542D26]">
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
      <TenantProvider>
        <StoreProvider>
          <CartProvider>
            <BrowserRouter>
              <IntroSplash />
              <Suspense fallback={<RouteFallback />}>
                <PageTransition>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/qr" element={<QROrderingPage />} />
                  <Route path="/scan" element={<QRScannerPage />} />
                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
                  <Route path="/track-order" element={<TrackOrderPage />} />
                  <Route path="/track-order/:orderId" element={<TrackOrderPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/r/:slug" element={<LandingPage />} />
                  <Route path="/r/:slug/menu" element={<MenuPage />} />
                  <Route
                    path="/owner"
                    element={
                      <StaffAuthGate allowedRoles={['owner', 'manager']} areaName="Owner Dashboard">
                        <OwnerDashboard />
                      </StaffAuthGate>
                    }
                  />
                  <Route
                    path="/kitchen"
                    element={
                      <StaffAuthGate
                        allowedRoles={['owner', 'manager', 'kitchen', 'cashier']}
                        areaName="Kitchen Display"
                      >
                        <KitchenDashboard />
                      </StaffAuthGate>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <StaffAuthGate requireSuperAdmin areaName="Super Admin">
                        <SuperAdminDashboard />
                      </StaffAuthGate>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </PageTransition>
              </Suspense>
            </BrowserRouter>
          </CartProvider>
        </StoreProvider>
      </TenantProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
}
