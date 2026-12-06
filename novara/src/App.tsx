import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { RequireAdmin, RequireSession } from '@/components/layout/Guards';
import { Skeleton } from '@/components/ui/Feedback';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

/* Rutas con carga diferida: el bundle inicial solo incluye la home. */
const CatalogPage = lazy(() => import('@/pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ProductPage = lazy(() => import('@/pages/ProductPage').then((m) => ({ default: m.ProductPage })));
const CartPage = lazy(() => import('@/pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderConfirmationPage = lazy(() => import('@/pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage })));
const LoginPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const AccountLayout = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.AccountLayout })));
const ProfilePage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.ProfilePage })));
const AddressesPage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.AddressesPage })));
const OrdersPage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.OrdersPage })));
const OrderDetailPage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.OrderDetailPage })));
const TrackingPage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.TrackingPage })));
const FavoritesPage = lazy(() => import('@/pages/AccountPages').then((m) => ({ default: m.FavoritesPage })));
const AdminPage = lazy(() => import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })));

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-16 sm:px-6 lg:px-8" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="catalogo" element={<Lazy><CatalogPage /></Lazy>} />
        <Route path="producto/:slug" element={<Lazy><ProductPage /></Lazy>} />
        <Route path="carrito" element={<Lazy><CartPage /></Lazy>} />
        <Route path="checkout" element={<Lazy><CheckoutPage /></Lazy>} />
        <Route path="pedido/:number" element={<Lazy><OrderConfirmationPage /></Lazy>} />
        <Route path="ingresar" element={<Lazy><LoginPage /></Lazy>} />
        <Route path="registro" element={<Lazy><RegisterPage /></Lazy>} />
        <Route path="seguimiento" element={<Lazy><TrackingPage /></Lazy>} />
        <Route path="favoritos" element={<Lazy><FavoritesPage /></Lazy>} />

        <Route
          path="cuenta"
          element={
            <RequireSession>
              <Lazy>
                <AccountLayout />
              </Lazy>
            </RequireSession>
          }
        >
          <Route index element={<Lazy><ProfilePage /></Lazy>} />
          <Route path="direcciones" element={<Lazy><AddressesPage /></Lazy>} />
          <Route path="pedidos" element={<Lazy><OrdersPage /></Lazy>} />
          <Route path="pedidos/:number" element={<Lazy><OrderDetailPage /></Lazy>} />
        </Route>

        <Route
          path="admin"
          element={
            <RequireAdmin>
              <Lazy>
                <AdminPage />
              </Lazy>
            </RequireAdmin>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
