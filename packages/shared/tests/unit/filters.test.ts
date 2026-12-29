import { describe, expect, it } from 'vitest';
import {
  buildSearchCacheKey,
  escapeLikePattern,
  normalizePgFilters,
} from '../../src/domain/filters.ts';

describe('search filter builder', () => {
  it('always locks city to Ahmedabad and normalizes whitespace/slugs', () => {
    const f = normalizePgFilters({
      q: '  Urban   Stay   PG ',
      locality: 'NAVRANGPURA',
      gender: 'any',
      sharing: 'single',
      amenities: 'wifi, ac, wifi, INVALID!@#',
      limit: 500,
    });
    expect(f.city).toBe('Ahmedabad');
    expect(f.q).toBe('Urban Stay PG');
    expect(f.locality).toBe('navrangpura');
    expect(f.gender).toBeUndefined();
    expect(f.sharing).toBe('single');
    expect(f.amenitySlugs).toEqual(['ac', 'wifi']);
    expect(f.limit).toBe(50); // clamped
  });

  it('swaps inverted min/max rent bounds', () => {
    const f = normalizePgFilters({ minRentPaise: 1_800_000, maxRentPaise: 800_000 });
    expect(f.minRentPaise).toBe(800_000);
    expect(f.maxRentPaise).toBe(1_800_000);
  });

  it('drops unsafe locality strings (SQLi defense in depth)', () => {
    const f = normalizePgFilters({ locality: "navrangpura' OR 1=1--" });
    expect(f.locality).toBeUndefined();
  });

  it('escapes LIKE wildcard characters', () => {
    expect(escapeLikePattern('100%_test\\pg')).toBe('100\\%\\_test\\\\pg');
  });

  it('produces identical cache keys regardless of amenity input order', () => {
    const k1 = buildSearchCacheKey(normalizePgFilters({ amenities: 'ac,wifi,food' }));
    const k2 = buildSearchCacheKey(normalizePgFilters({ amenities: 'food,ac,wifi' }));
    expect(k1).toBe(k2);
  });
});
