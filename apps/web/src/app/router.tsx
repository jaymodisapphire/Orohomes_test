import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet } from 'react-router';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { HomePage } from '@/features/discovery/HomePage';

// Code-split lazy routes per portal for fast initial load!
const SearchPage = lazy(() =>
  import('@/features/discovery/SearchPage').then((m) => ({ default: m.SearchPage })),
);
const PgDetailPage = lazy(() =>
  import('@/features/pg-detail/PgDetailPage').then((m) => ({ default: m.PgDetailPage })),
);
const WishlistPage = lazy(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.WishlistPage })),
);
const AccountPage = lazy(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AccountPage })),
);
const AssistancePage = lazy(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AssistancePage })),
);
const AuthPage = lazy(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AuthPage })),
);
const OwnerPortalPage = lazy(() => import('@/features/owner/OwnerPortalPage'));
const AdminPortalPage = lazy(() => import('@/features/admin/AdminPortalPage'));

function RouteLoader() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
      <div className="h-8 w-48 rounded-lg skeleton-shimmer" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-52 rounded-2xl skeleton-shimmer" />
        <div className="h-52 rounded-2xl skeleton-shimmer" />
        <div className="h-52 rounded-2xl skeleton-shimmer" />
      </div>
    </div>
  );
}

function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F6FAF7]">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<RouteLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/pg/:slug', element: <PgDetailPage /> },
      { path: '/wishlist', element: <WishlistPage /> },
      { path: '/account', element: <AccountPage /> },
      { path: '/assistance', element: <AssistancePage /> },
      { path: '/auth', element: <AuthPage /> },
      { path: '/owner/*', element: <OwnerPortalPage /> },
      { path: '/admin/*', element: <AdminPortalPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
]);
