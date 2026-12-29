import { LOCKED_CITY } from '../constants/city.ts';
import type { GenderPolicy, PgCategoryTag, SharingType } from '../constants/status.ts';

export type PgSortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'newest';

export interface NormalizedPgFilters {
  city: typeof LOCKED_CITY;
  q?: string;
  locality?: string;
  gender?: GenderPolicy;
  sharing?: SharingType;
  category?: PgCategoryTag;
  minRentPaise?: number;
  maxRentPaise?: number;
  amenitySlugs: string[];
  featured?: boolean;
  verifiedOnly: boolean;
  sort: PgSortOption;
  limit: number;
  cursor?: string;
}

export interface RawPgFilterInput {
  q?: string;
  locality?: string;
  gender?: GenderPolicy | 'any';
  sharing?: SharingType | 'any';
  category?: PgCategoryTag;
  minRentPaise?: number;
  maxRentPaise?: number;
  amenities?: string | string[];
  featured?: boolean;
  verifiedOnly?: boolean;
  sort?: PgSortOption;
  limit?: number;
  cursor?: string;
}

const SLUG_SAFE = /^[a-z0-9-]+$/;

/**
 * Escapes LIKE/ILIKE wildcard characters so user search queries cannot alter pattern semantics.
 */
export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizePgFilters(raw: RawPgFilterInput): NormalizedPgFilters {
  const trimmedQ = raw.q?.trim().replace(/\s+/g, ' ').slice(0, 80);
  const locality = raw.locality?.trim().toLowerCase();
  const safeLocality = locality && SLUG_SAFE.test(locality) ? locality : undefined;

  const rawAmenities = Array.isArray(raw.amenities)
    ? raw.amenities
    : typeof raw.amenities === 'string'
      ? raw.amenities.split(',')
      : [];

  const amenitySlugs = Array.from(
    new Set(
      rawAmenities
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length > 0 && SLUG_SAFE.test(s)),
    ),
  ).sort();

  let minRentPaise =
    typeof raw.minRentPaise === 'number' && Number.isFinite(raw.minRentPaise) && raw.minRentPaise >= 0
      ? Math.round(raw.minRentPaise)
      : undefined;
  let maxRentPaise =
    typeof raw.maxRentPaise === 'number' && Number.isFinite(raw.maxRentPaise) && raw.maxRentPaise >= 0
      ? Math.round(raw.maxRentPaise)
      : undefined;

  if (minRentPaise !== undefined && maxRentPaise !== undefined && minRentPaise > maxRentPaise) {
    [minRentPaise, maxRentPaise] = [maxRentPaise, minRentPaise];
  }

  const limit = Math.min(Math.max(Math.trunc(raw.limit ?? 12), 1), 50);

  return {
    city: LOCKED_CITY,
    q: trimmedQ || undefined,
    locality: safeLocality,
    gender: raw.gender && raw.gender !== 'any' ? raw.gender : undefined,
    sharing: raw.sharing && raw.sharing !== 'any' ? raw.sharing : undefined,
    category: raw.category,
    minRentPaise,
    maxRentPaise,
    amenitySlugs,
    featured: raw.featured,
    verifiedOnly: raw.verifiedOnly ?? true,
    sort: raw.sort ?? 'featured',
    limit,
    cursor: raw.cursor?.trim() || undefined,
  };
}

/**
 * Deterministic cache key for Ahmedabad PG search & facet responses.
 */
export function buildSearchCacheKey(filters: NormalizedPgFilters): string {
  const parts = [
    `city=${filters.city}`,
    `q=${filters.q ?? ''}`,
    `loc=${filters.locality ?? ''}`,
    `g=${filters.gender ?? ''}`,
    `s=${filters.sharing ?? ''}`,
    `cat=${filters.category ?? ''}`,
    `min=${filters.minRentPaise ?? ''}`,
    `max=${filters.maxRentPaise ?? ''}`,
    `am=${filters.amenitySlugs.join('|')}`,
    `feat=${filters.featured ?? ''}`,
    `ver=${filters.verifiedOnly}`,
    `sort=${filters.sort}`,
    `lim=${filters.limit}`,
    `cur=${filters.cursor ?? ''}`,
  ];
  return `pgs:search:${parts.join('&')}`;
}
