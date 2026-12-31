import { BUDGET_BRACKETS } from '@oro/shared';
import { Filter, MapPin, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { BookVisitModal, EmptyState } from '@/components/shared/EmptyAndModal';
import { PgCard, PgCardSkeleton } from '@/components/shared/PgCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { useLocalities, usePgSearch } from '@/features/discovery/use-catalog';
import { useDebounce } from '@/lib/debounce';
import type { PgCardDto } from '@/lib/mock-catalog';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [textQuery, setTextQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQ = useDebounce(textQuery, 300); // 300ms debounced search!
  const [visitPg, setVisitPg] = useState<PgCardDto | null>(null);

  const locality = searchParams.get('locality') ?? '';
  const gender = searchParams.get('gender') ?? 'any';
  const sharing = searchParams.get('sharing') ?? 'any';
  const category = searchParams.get('category') ?? '';
  const amenity = searchParams.get('amenity') ?? '';
  const maxRentPaise = searchParams.get('maxRentPaise')
    ? Number(searchParams.get('maxRentPaise'))
    : undefined;

  const { data: localities = [] } = useLocalities();
  const { data: pgs = [], isLoading } = usePgSearch({
    q: debouncedQ || undefined,
    locality: locality || undefined,
    gender,
    sharing,
    category: category || undefined,
    amenity: amenity || undefined,
    maxRentPaise,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'any') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const clearAll = () => {
    setTextQuery('');
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(debouncedQ || locality || gender !== 'any' || sharing !== 'any' || category || amenity || maxRentPaise);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <SeoHead
        title={
          locality
            ? `PGs in ${locality.replace(/-/g, ' ')} Ahmedabad | ORO HOME`
            : 'Search Verified PGs in Ahmedabad | ORO HOME'
        }
        description="Browse Boys, Girls & Unisex PGs in Ahmedabad with verified amenities, real bed availability, and zero brokerage."
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B3E]">
            <MapPin className="h-3.5 w-3.5" /> Locked to Ahmedabad, Gujarat
          </p>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Verified PGs in Ahmedabad
          </h1>
        </div>
        <p className="text-sm font-medium text-slate-600">
          {isLoading ? 'Searching...' : `${pgs.length} PG${pgs.length === 1 ? '' : 's'} found`}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              placeholder="Search PG name or locality (e.g. Navrangpura)..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          <select
            value={locality}
            onChange={(e) => updateParam('locality', e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#0F6B3E]"
            aria-label="Filter by locality"
          >
            <option value="">All Localities</option>
            {localities.map((l) => (
              <option key={l.slug} value={l.slug}>{l.name}</option>
            ))}
          </select>

          <select
            value={gender}
            onChange={(e) => updateParam('gender', e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#0F6B3E]"
            aria-label="Filter by gender policy"
          >
            <option value="any">Boys / Girls / Unisex</option>
            <option value="boys">Boys Only</option>
            <option value="girls">Girls Only</option>
            <option value="co_living">Unisex</option>
          </select>

          <select
            value={maxRentPaise ? String(maxRentPaise) : ''}
            onChange={(e) => updateParam('maxRentPaise', e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#0F6B3E]"
            aria-label="Filter by max budget"
          >
            {BUDGET_BRACKETS.map((b) => (
              <option key={b.id} value={b.maxPaise ?? ''}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Room:
          </span>
          {(['any', 'single', 'double', 'triple', 'dorm'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => updateParam('sharing', st)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                sharing === st
                  ? 'border-[#0F6B3E] bg-[#0F6B3E] text-white'
                  : 'border-slate-200 text-slate-600 hover:border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              {st === 'any' ? 'All Sharing' : st}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <PgCardSkeleton key={i} />)}
        </div>
      ) : pgs.length === 0 ? (
        <EmptyState
          title="No matching PGs in Ahmedabad"
          description="Try widening your budget, picking another locality like Navrangpura or Thaltej, or let ORU find a PG for you free!"
          ctaLabel="Request Free Assistance"
          ctaTo="/assistance"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pgs.map((pg) => (
            <PgCard key={pg.id} pg={pg} onBookVisit={setVisitPg} />
          ))}
        </div>
      )}

      {visitPg && <BookVisitModal pg={visitPg} onClose={() => setVisitPg(null)} />}
    </div>
  );
}
