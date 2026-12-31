import { BUDGET_BRACKETS } from '@oro/shared';
import {
  AirVent,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  Cctv,
  Crown,
  Download,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserCheck,
  Users,
  Utensils,
  WashingMachine,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { OruMascot } from '@/components/shared/Brand';
import { BookVisitModal } from '@/components/shared/EmptyAndModal';
import { usePwaInstall } from '@/components/shared/InstallAppPrompt';
import { PgCard, PgCardSkeleton } from '@/components/shared/PgCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { useSiteConfig } from '@/features/cms/use-site-config';
import { useLocalities, usePgSearch } from '@/features/discovery/use-catalog';
import type { PgCardDto } from '@/lib/mock-catalog';

const CATEGORIES = [
  { key: 'boys', label: 'Boys PG', icon: '👨', bg: 'bg-sky-50 border-sky-100' },
  { key: 'girls', label: 'Girls PG', icon: '👩', bg: 'bg-rose-50 border-rose-100' },
  { key: 'co_living', label: 'Unisex', icon: '🧑‍🤝‍🧑', bg: 'bg-emerald-50 border-emerald-100' },
  { key: 'luxury', label: 'Luxury PG', icon: '👑', bg: 'bg-amber-50 border-amber-100' },
  { key: 'short_stay', label: 'Short Stay', icon: '📅', bg: 'bg-teal-50 border-teal-100' },
] as const;

const TOP_AMENITIES = [
  { slug: 'wifi', label: 'WiFi', Icon: Wifi },
  { slug: 'food', label: 'Food', Icon: Utensils },
  { slug: 'ac', label: 'AC', Icon: AirVent },
  { slug: 'laundry', label: 'Laundry', Icon: WashingMachine },
  { slug: 'cctv', label: 'CCTV', Icon: Cctv },
  { slug: 'housekeeping', label: 'Housekeeping', Icon: Sparkles },
] as const;

const STAT_ICONS = [BedDouble, Users, MapPin, Star] as const;

export function HomePage() {
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const { promptInstall } = usePwaInstall();
  const { data: localities = [] } = useLocalities();
  const { data: featuredPgs = [], isLoading } = usePgSearch({ featured: true });

  const [locality, setLocality] = useState('');
  const [budgetId, setBudgetId] = useState('any');
  const [gender, setGender] = useState('any');
  const [sharing, setSharing] = useState('any');
  const [visitPg, setVisitPg] = useState<PgCardDto | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const popularLocalities = localities.filter((l) =>
    config.search.popularSlugs.includes(l.slug),
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (locality) sp.set('locality', locality);
    if (gender !== 'any') sp.set('gender', gender);
    if (sharing !== 'any') sp.set('sharing', sharing);
    const bracket = BUDGET_BRACKETS.find((b) => b.id === budgetId);
    if (bracket?.maxPaise) sp.set('maxRentPaise', String(bracket.maxPaise));
    navigate(`/search?${sp.toString()}`);
  };

  return (
    <div className="pb-6">
      <SeoHead
        title="ORO HOME — Verified Zero-Brokerage PGs in Ahmedabad, Gujarat"
        description="Find 100% verified Boys, Girls & Unisex PGs in Navrangpura, Vastrapur, Satellite, Thaltej, Gota, Prahlad Nagar, SG Highway & Bopal."
      />
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#072617] via-[#0B3D24] to-[#0F6B3E]">
        {!heroImgFailed && config.hero.backdropUrl && (
          <img
            src={config.hero.backdropUrl}
            alt=""
            aria-hidden="true"
            width={1400}
            height={700}
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-28 mix-blend-luminosity"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#062113]/92 via-[#0A3520]/80 to-[#0F6B3E]/65" />

        <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-20 sm:pt-10 sm:pb-24">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-lg space-y-3 sm:space-y-4">
              <span className="inline-flex items-center rounded-full bg-[#15803D] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                {config.hero.badge}
              </span>
              <h1 className="font-display text-3xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl">
                {config.hero.headlinePrefix}{' '}
                <span className="text-[#4ADE80]">{config.hero.headlineHighlight}</span>{' '}
                {config.hero.headlineSuffix}
              </h1>
              <ul className="space-y-1.5 pt-1 text-sm font-medium text-emerald-50 sm:text-base">
                {config.hero.bullets.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#4ADE80]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* ORU Mascot + Speech Bubble */}
            <div className="relative flex shrink-0 flex-col items-center">
              <div className="mb-1 rounded-xl bg-white px-2.5 py-1.5 text-center shadow-lg sm:px-3.5 sm:py-2">
                <p className="text-[11px] font-extrabold leading-tight text-slate-900 sm:text-xs">
                  {config.hero.mascotGreeting}
                </p>
                <p className="text-[10px] font-medium text-slate-600 sm:text-[11px]">
                  {config.hero.mascotSubtext}
                </p>
              </div>
              <OruMascot variant="hero" className="h-32 w-32 sm:h-44 sm:w-44 lg:h-48 lg:w-48" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED SEARCH CARD (Overlapping Hero) */}
      <div className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:-mt-16">
        <form
          onSubmit={handleSearch}
          className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-[0_14px_40px_rgba(15,107,62,0.14)] sm:p-5"
        >
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {/* Location locked to Ahmedabad + locality selector */}
            <label className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-[#F8FBF9] px-2.5 py-2.5 transition focus-within:border-[#0F6B3E] focus-within:ring-2 focus-within:ring-emerald-100 sm:gap-2.5 sm:px-3">
              <MapPin className="h-4.5 w-4.5 shrink-0 text-[#0F6B3E] sm:h-5 sm:w-5" />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[10px] font-medium text-slate-500">{config.search.locationLabel}</span>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full bg-transparent pr-1 text-xs font-bold text-slate-900 outline-none sm:text-sm"
                  aria-label="Select Ahmedabad locality"
                >
                  <option value="">{config.search.allAreasLabel}</option>
                  {localities.map((loc) => (
                    <option key={loc.slug} value={loc.slug}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            {/* Budget */}
            <label className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F8FBF9] px-3 py-2.5 transition focus-within:border-[#0F6B3E] focus-within:ring-2 focus-within:ring-emerald-100">
              <IndianRupee className="h-5 w-5 shrink-0 text-[#0F6B3E]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-slate-500">Budget</span>
                <select
                  value={budgetId}
                  onChange={(e) => setBudgetId(e.target.value)}
                  className="w-full truncate bg-transparent text-sm font-bold text-slate-900 outline-none"
                  aria-label="Select budget"
                >
                  {BUDGET_BRACKETS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            {/* For Whom */}
            <label className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F8FBF9] px-3 py-2.5 transition focus-within:border-[#0F6B3E] focus-within:ring-2 focus-within:ring-emerald-100">
              <Users className="h-5 w-5 shrink-0 text-[#0F6B3E]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-slate-500">For Whom</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full truncate bg-transparent text-sm font-bold text-slate-900 outline-none"
                  aria-label="For whom"
                >
                  <option value="any">Any</option>
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="co_living">Unisex</option>
                </select>
              </div>
            </label>

            {/* Room Type */}
            <label className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F8FBF9] px-3 py-2.5 transition focus-within:border-[#0F6B3E] focus-within:ring-2 focus-within:ring-emerald-100">
              <BedDouble className="h-5 w-5 shrink-0 text-[#0F6B3E]" />
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-slate-500">Room Type</span>
                <select
                  value={sharing}
                  onChange={(e) => setSharing(e.target.value)}
                  className="w-full truncate bg-transparent text-sm font-bold text-slate-900 outline-none"
                  aria-label="Room type"
                >
                  <option value="any">Any</option>
                  <option value="single">Single</option>
                  <option value="double">Double</option>
                  <option value="triple">Triple</option>
                  <option value="dorm">Dorm</option>
                </select>
              </div>
            </label>
          </div>

          <button
            type="submit"
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F6B3E] py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-900/20 transition hover:bg-[#0D5934] active:scale-[0.99] sm:text-base"
          >
            <Search className="h-4.5 w-4.5" />
            <span>{config.search.ctaLabel}</span>
          </button>
        </form>

        {/* 3. POPULAR SEARCHES CHIPS */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <span className="shrink-0 text-xs font-bold text-slate-800">{config.search.popularLabel}</span>
          {popularLocalities.map((loc) => (
            <Link
              key={loc.slug}
              to={`/search?locality=${loc.slug}`}
              className="shrink-0 rounded-full border border-emerald-100 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-[#0F6B3E] hover:bg-emerald-50 hover:text-[#0F6B3E]"
            >
              {loc.name}
            </Link>
          ))}
        </div>

        {/* 4. STATS STRIP */}
        <section className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-emerald-100/80 bg-white p-4 shadow-xs sm:grid-cols-4 sm:gap-4">
          {config.stats.map((s, idx) => {
            const Icon = STAT_ICONS[idx % STAT_ICONS.length]!;
            return (
              <div key={s.label} className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white sm:h-11 sm:w-11">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-base font-extrabold leading-tight text-slate-900 sm:text-lg">
                    {s.value}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* 5. FIND PG BY CATEGORY */}
        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              {config.sections.categoriesTitle}
            </h2>
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B3E] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.key}
                to={`/search?category=${cat.key}`}
                className="flex flex-col items-center gap-2 rounded-2xl border border-slate-100 bg-white p-2.5 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md sm:p-4"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border text-xl sm:h-14 sm:w-14 sm:text-2xl ${cat.bg}`}
                >
                  {cat.icon}
                </span>
                <span className="text-[11px] font-bold leading-tight text-slate-800 sm:text-xs">
                  {cat.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. FEATURED PGs IN AHMEDABAD */}
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              {config.sections.featuredTitle}
            </h2>
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B3E] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
            {isLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                    <PgCardSkeleton />
                  </div>
                ))
              : featuredPgs.slice(0, 6).map((pg) => (
                  <div key={pg.id} className="w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                    <PgCard pg={pg} onBookVisit={setVisitPg} />
                  </div>
                ))}
          </div>

          {/* Mobile dot indicator */}
          <div className="mt-2 flex items-center justify-center gap-1.5 sm:hidden" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#0F6B3E]" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
          </div>
        </section>

        {/* 7. TOP AMENITIES */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
              {config.sections.amenitiesTitle}
            </h2>
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B3E] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {TOP_AMENITIES.map(({ slug, label, Icon }) => (
              <Link
                key={slug}
                to={`/search?amenity=${slug}`}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-emerald-100 bg-[#F2F9F5] px-2 py-3 text-center transition hover:border-[#0F6B3E] hover:bg-emerald-50"
              >
                <Icon className="h-6 w-6 text-[#0F6B3E]" />
                <span className="text-[11px] font-semibold text-slate-700">{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 8. WHY CHOOSE ORO HOME? */}
        <section className="mt-7 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <h2 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                {config.sections.whyTitle}
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2.5 text-sm font-medium text-slate-700 sm:grid-cols-2">
                {config.sections.whyPoints.map((point) => (
                  <p key={point} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#15803D]" />
                    <span>{point}</span>
                  </p>
                ))}
              </div>
            </div>

            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#22C55E] to-[#0F6B3E] text-white shadow-lg shadow-emerald-900/20 sm:flex">
              <ShieldCheck className="h-14 w-14" />
            </div>
          </div>
        </section>

        {/* 9. DUAL PROMO CARDS (Download Our App + List Your PG) */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
            <div className="space-y-2">
              <h3 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                {config.promos.appTitle}
              </h3>
              <p className="text-xs text-slate-600 sm:text-sm">
                {config.promos.appDescription}
              </p>
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B3E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0D5934]"
              >
                <Download className="h-3.5 w-3.5" />
                {config.promos.appCtaLabel}
              </button>
            </div>
            <div className="flex h-24 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-slate-900 bg-gradient-to-b from-[#0F6B3E] to-[#0A4729] p-1.5 text-center text-white shadow-md">
              <Smartphone className="h-6 w-6 text-emerald-200" />
              <span className="mt-1 text-[9px] font-bold tracking-tight">{config.brand.primaryWord} {config.brand.secondaryWord}</span>
              <span className="text-[8px] text-emerald-200">iOS · Android</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
            <div className="space-y-2">
              <h3 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                {config.promos.ownerTitle}
              </h3>
              <p className="text-xs text-slate-600 sm:text-sm">
                {config.promos.ownerDescription}
              </p>
              <Link
                to="/owner"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F6B3E] bg-white px-4 py-2 text-xs font-bold text-[#0F6B3E] transition hover:bg-[#0F6B3E] hover:text-white"
              >
                <Building2 className="h-3.5 w-3.5" />
                {config.promos.ownerCtaLabel}
              </Link>
            </div>
            <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-emerald-100">
              {config.promos.ownerImageUrl && (
                <img
                  src={config.promos.ownerImageUrl}
                  alt="Ahmedabad PG property exterior"
                  width={224}
                  height={192}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </section>

        {/* 10. ORU ASSISTANCE BANNER */}
        <section className="mt-7 overflow-hidden rounded-3xl bg-gradient-to-r from-[#084A29] via-[#0F6B3E] to-[#15803D] px-5 py-6 text-white shadow-lg shadow-emerald-950/15 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-md space-y-3">
              <h2 className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                {config.assistanceBanner.titleLine1}
                <br />
                {config.assistanceBanner.titleLine2}
              </h2>
              <Link
                to={config.assistanceBanner.ctaHref || '/assistance'}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0F6B3E] shadow-sm transition hover:bg-emerald-50"
              >
                {config.assistanceBanner.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <OruMascot variant="search" className="h-28 w-28 shrink-0 sm:h-36 sm:w-36" />
          </div>
        </section>
      </div>

      {visitPg && <BookVisitModal pg={visitPg} onClose={() => setVisitPg(null)} />}
    </div>
  );
}

// Keep unused icon imports cleanly avoided — quick helper icons
export { CalendarClock, Crown, UserCheck };
