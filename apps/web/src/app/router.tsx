import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Link, Outlet, useRouteError } from 'react-router';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { InstallAppPrompt } from '@/components/shared/InstallAppPrompt';
import { HomePage } from '@/features/discovery/HomePage';

const CHUNK_RELOAD_KEY = 'oro_chunk_reload_at';

function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  );
}

/**
 * Wraps React.lazy so if a user has an older tab open across a Vercel deployment
 * (old hashed JS chunk deleted), the browser automatically reloads once to grab the latest build.
 */
function lazyWithRetry<T extends ComponentType<unknown>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const mod = await factory();
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      return mod;
    } catch (err) {
      if (isChunkLoadError(err)) {
        const lastAttempt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? '0');
        if (Date.now() - lastAttempt > 10_000) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
          // Keep suspense pending while the browser navigates
          return new Promise<{ default: T }>(() => {});
        }
      }
      throw err;
    }
  });
}

// Code-split lazy routes per portal for fast initial load!
const SearchPage = lazyWithRetry(() =>
  import('@/features/discovery/SearchPage').then((m) => ({ default: m.SearchPage })),
);
const PgDetailPage = lazyWithRetry(() =>
  import('@/features/pg-detail/PgDetailPage').then((m) => ({ default: m.PgDetailPage })),
);
const WishlistPage = lazyWithRetry(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.WishlistPage })),
);
const AccountPage = lazyWithRetry(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AccountPage })),
);
const AssistancePage = lazyWithRetry(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AssistancePage })),
);
const AuthPage = lazyWithRetry(() =>
  import('@/features/account/AccountPages').then((m) => ({ default: m.AuthPage })),
);
const OwnerPortalPage = lazyWithRetry(() => import('@/features/owner/OwnerPortalPage'));
const AdminPortalPage = lazyWithRetry(() => import('@/features/admin/AdminPortalPage'));
const QaSandboxPage = lazyWithRetry(() => import('@/features/qa/QaSandboxPage'));
const SiteEditorPage = lazyWithRetry(() => import('@/features/cms/SiteEditorPage'));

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

function RouteErrorBoundary() {
  const error = useRouteError();
  const isStaleBundle = isChunkLoadError(error);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6FAF7]">
      <Header />
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="w-full rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <p className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-[#0F6B3E]">
            {isStaleBundle ? 'New Version Available' : 'Something went wrong'}
          </p>
          <h1 className="mt-3 font-display text-xl font-extrabold text-slate-900">
            {isStaleBundle ? 'Please refresh to load the latest ORO HOME' : 'Unable to load this page'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isStaleBundle
              ? 'A fresh update was just deployed. Refreshing will load the newest version right away.'
              : 'Please try refreshing the page or return to the Ahmedabad PG home page.'}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#0F6B3E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0D5934]"
            >
              Refresh Page
            </button>
            <Link
              to="/"
              className="rounded-xl border border-[#0F6B3E] bg-white px-4 py-2.5 text-sm font-bold text-[#0F6B3E] transition hover:bg-emerald-50"
            >
              Go Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
      <InstallAppPrompt />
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
      <InstallAppPrompt />
    </div>
  );
}

export const router = createBrowserRouter([
  // Unlisted standalone routes (zero links anywhere on the live site, noindex/nofollow)
  {
    path: '/QA',
    errorElement: <RouteErrorBoundary />,
    element: (
      <Suspense fallback={<RouteLoader />}>
        <QaSandboxPage />
      </Suspense>
    ),
  },
  {
    path: '/qa',
    errorElement: <RouteErrorBoundary />,
    element: (
      <Suspense fallback={<RouteLoader />}>
        <QaSandboxPage />
      </Suspense>
    ),
  },
  {
    path: '/Edit',
    errorElement: <RouteErrorBoundary />,
    element: (
      <Suspense fallback={<RouteLoader />}>
        <SiteEditorPage />
      </Suspense>
    ),
  },
  {
    path: '/edit',
    errorElement: <RouteErrorBoundary />,
    element: (
      <Suspense fallback={<RouteLoader />}>
        <SiteEditorPage />
      </Suspense>
    ),
  },
  {
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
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
