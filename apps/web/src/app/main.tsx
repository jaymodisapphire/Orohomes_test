import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { PwaInstallProvider } from '@/components/shared/InstallAppPrompt';
import { AuthProvider } from '@/features/auth/use-auth';
import { SiteConfigProvider } from '@/features/cms/use-site-config';
import { WishlistProvider } from '@/features/discovery/use-catalog';
import { queryClient } from './query-client';
import { router } from './router';
import '@/styles/globals.css';

// Register minimal Service Worker for optional PWA installability (never on /QA or /Edit)
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  import.meta.env.PROD &&
  !/^\/(qa|edit)/i.test(window.location.pathname)
) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Ignore SW registration errors on restricted browsers
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <PwaInstallProvider>
        <SiteConfigProvider>
          <AuthProvider>
            <WishlistProvider>
              <RouterProvider router={router} />
            </WishlistProvider>
          </AuthProvider>
        </SiteConfigProvider>
      </PwaInstallProvider>
    </QueryClientProvider>
  </StrictMode>,
);
