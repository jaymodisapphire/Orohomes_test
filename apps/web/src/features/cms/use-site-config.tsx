import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@oro/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { apiRequest } from '@/lib/api-client';

interface SiteConfigContextValue {
  config: SiteConfig;
  setLocalConfig: (next: SiteConfig) => void;
  refreshConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['site-config'],
    staleTime: 60_000,
    initialData: DEFAULT_SITE_CONFIG,
    queryFn: async () => {
      try {
        return await apiRequest<SiteConfig>('/site-config');
      } catch {
        return DEFAULT_SITE_CONFIG;
      }
    },
  });

  const config = data ?? DEFAULT_SITE_CONFIG;

  // Apply live brand colors as CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-oro-700', config.brand.primaryColor);
    root.style.setProperty('--color-oro-600', config.brand.accentColor);
    root.style.setProperty('--oro-footer-bg', config.brand.footerBgColor);
  }, [config.brand.primaryColor, config.brand.accentColor, config.brand.footerBgColor]);

  const setLocalConfig = (next: SiteConfig) => {
    qc.setQueryData(['site-config'], next);
  };

  const refreshConfig = async () => {
    await qc.invalidateQueries({ queryKey: ['site-config'] });
  };

  return (
    <SiteConfigContext.Provider value={{ config, setLocalConfig, refreshConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used inside SiteConfigProvider');
  return ctx;
}
