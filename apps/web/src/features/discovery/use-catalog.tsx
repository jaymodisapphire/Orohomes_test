import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { apiRequest } from '@/lib/api-client';
import {
  AHMEDABAD_LOCALITY_OPTIONS,
  CATALOG_FALLBACK_PGS,
  type PgCardDto,
} from '@/lib/mock-catalog';

export interface SearchFilterParams {
  q?: string;
  locality?: string;
  gender?: string;
  sharing?: string;
  category?: string;
  maxRentPaise?: number;
  amenity?: string;
  featured?: boolean;
}

export function filterCatalogLocally(items: PgCardDto[], params: SearchFilterParams): PgCardDto[] {
  return items.filter((pg) => {
    if (params.featured && !pg.isFeatured) return false;
    if (params.locality && pg.localitySlug !== params.locality) return false;
    if (params.gender && params.gender !== 'any' && pg.genderPolicy !== params.gender) return false;
    if (params.category && !pg.categoryTags.includes(params.category as never)) return false;
    if (params.maxRentPaise && pg.startingRentPaise > params.maxRentPaise) return false;
    if (params.amenity && !pg.amenities.some((a) => a.slug === params.amenity)) return false;
    if (params.sharing && params.sharing !== 'any') {
      const hasSharing = pg.rooms?.some((r) => r.sharingType === params.sharing);
      if (!hasSharing) return false;
    }
    if (params.q) {
      const needle = params.q.toLowerCase();
      const hay = `${pg.name} ${pg.localityName} ${pg.description ?? ''}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

export function usePgSearch(params: SearchFilterParams) {
  return useQuery({
    queryKey: ['pgs', 'search', params],
    staleTime: 60_000,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params.q) sp.set('q', params.q);
      if (params.locality) sp.set('locality', params.locality);
      if (params.gender && params.gender !== 'any') sp.set('gender', params.gender);
      if (params.sharing && params.sharing !== 'any') sp.set('sharing', params.sharing);
      if (params.category) sp.set('category', params.category);
      if (params.maxRentPaise) sp.set('maxRentPaise', String(params.maxRentPaise));
      if (params.amenity) sp.set('amenities', params.amenity);
      if (params.featured) sp.set('featured', 'true');

      try {
        const res = await apiRequest<
          (PgCardDto & { coverImage?: { cdnUrl: string } | null })[]
        >(`/pgs?${sp.toString()}`);
        if (Array.isArray(res) && res.length > 0) {
          return res.map((item) => ({
            ...item,
            coverImageUrl:
              item.coverImage?.cdnUrl ||
              CATALOG_FALLBACK_PGS.find((f) => f.slug === item.slug)?.coverImageUrl ||
              CATALOG_FALLBACK_PGS[0]!.coverImageUrl,
          }));
        }
        return filterCatalogLocally(CATALOG_FALLBACK_PGS, params);
      } catch {
        // Offline / preview mode seamlessly falls back to local Ahmedabad seed catalog
        return filterCatalogLocally(CATALOG_FALLBACK_PGS, params);
      }
    },
  });
}

export function useLocalities() {
  return useQuery({
    queryKey: ['localities', 'ahmedabad'],
    staleTime: 5 * 60_000,
    initialData: AHMEDABAD_LOCALITY_OPTIONS,
    queryFn: async () => {
      try {
        const data = await apiRequest<typeof AHMEDABAD_LOCALITY_OPTIONS>('/localities');
        return Array.isArray(data) && data.length > 0 ? data : AHMEDABAD_LOCALITY_OPTIONS;
      } catch {
        return AHMEDABAD_LOCALITY_OPTIONS;
      }
    },
  });
}

export function usePgDetail(slugOrId: string) {
  return useQuery({
    queryKey: ['pg', slugOrId],
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const raw = await apiRequest<Record<string, unknown>>(`/pgs/${encodeURIComponent(slugOrId)}`);
        const fallback = CATALOG_FALLBACK_PGS.find((p) => p.slug === slugOrId || p.id === slugOrId);
        return {
          ...fallback,
          ...(raw as Partial<PgCardDto>),
          coverImageUrl: fallback?.coverImageUrl ?? CATALOG_FALLBACK_PGS[0]!.coverImageUrl,
        } as PgCardDto;
      } catch {
        const found = CATALOG_FALLBACK_PGS.find((p) => p.slug === slugOrId || p.id === slugOrId);
        return found ?? null;
      }
    },
  });
}

// Optimistic Wishlist Context
interface WishlistContextValue {
  ids: Set<string>;
  toggle: (pgId: string) => void;
  has: (pgId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [ids, setIds] = useState<Set<string>>(() => {
    try {
      const saved = window.localStorage.getItem('oro_wishlist_ids');
      return saved ? new Set(JSON.parse(saved) as string[]) : new Set(['pg-urban-stay']);
    } catch {
      return new Set();
    }
  });

  const persist = (next: Set<string>) => {
    setIds(next);
    try {
      window.localStorage.setItem('oro_wishlist_ids', JSON.stringify(Array.from(next)));
    } catch {
      // ignore storage errors
    }
  };

  const mutation = useMutation({
    mutationFn: async ({ pgId, add }: { pgId: string; add: boolean }) => {
      return apiRequest(`/wishlist/${pgId}`, { method: add ? 'POST' : 'DELETE' });
    },
    onMutate: async ({ pgId, add }) => {
      // Optimistic UI update — instant heart toggle!
      const prev = new Set(ids);
      const next = new Set(ids);
      if (add) next.add(pgId);
      else next.delete(pgId);
      persist(next);
      return { prev };
    },
    onError: (_err, _vars, _ctx) => {
      // Keep optimistic state for offline preview while invalidating if server rejects auth
      void qc.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const toggle = (pgId: string) => {
    const add = !ids.has(pgId);
    mutation.mutate({ pgId, add });
  };

  return (
    <WishlistContext.Provider value={{ ids, toggle, has: (id) => ids.has(id) }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
