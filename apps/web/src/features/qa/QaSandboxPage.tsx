import { calculateBookingQuote, calculateOwnerPayout, formatGenderLabel, formatINR } from '@oro/shared';
import {
  BadgeCheck,
  BedDouble,
  Building2,
  Check,
  FlaskConical,
  Heart,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { OroLogo } from '@/components/shared/Brand';
import { cn } from '@/lib/cn';
import { CATALOG_FALLBACK_PGS, type PgCardDto } from '@/lib/mock-catalog';

type QaRole = 'user' | 'owner' | 'admin';

interface SandboxVisit {
  id: string;
  pgName: string;
  visitor: string;
  date: string;
  slot: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

interface SandboxBed {
  id: string;
  pgName: string;
  room: string;
  code: string;
  rentPaise: number;
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
}

interface SandboxPg extends PgCardDto {
  verificationStatus: 'pending' | 'verified' | 'rejected';
}

const INITIAL_PGS: SandboxPg[] = [
  ...CATALOG_FALLBACK_PGS.map((p) => ({ ...p, verificationStatus: 'verified' as const })),
  {
    ...CATALOG_FALLBACK_PGS[0]!,
    id: 'qa-pending-bodakdev',
    slug: 'bodakdev-luxe-suites',
    name: 'Bodakdev Luxe Suites',
    localityName: 'Bodakdev',
    localitySlug: 'bodakdev',
    startingRentPaise: 2_300_000,
    isFeatured: false,
    verificationStatus: 'pending',
  },
];

const INITIAL_BEDS: SandboxBed[] = [
  { id: 'sb1', pgName: 'Urban Stay PG', room: '101', code: 'A', rentPaise: 1_850_000, status: 'available' },
  { id: 'sb2', pgName: 'Urban Stay PG', room: '102', code: 'A', rentPaise: 1_850_000, status: 'occupied' },
  { id: 'sb3', pgName: 'Sunrise Boys PG', room: '201', code: 'A', rentPaise: 1_000_000, status: 'available' },
];

/**
 * Unlisted /QA Sandbox Clone.
 * SECURITY INVARIANT:
 * - Zero API requests made (100% isolated React state).
 * - Zero writes to live Neon database.
 * - Single-click role switchers ONLY change local sandbox UI state — NEVER mint real JWTs.
 * - Not linked anywhere on the live site; robots set to noindex,nofollow.
 */
export default function QaSandboxPage() {
  const [role, setRole] = useState<QaRole>('user');
  const [pgs, setPgs] = useState<SandboxPg[]>(INITIAL_PGS);
  const [beds, setBeds] = useState<SandboxBed[]>(INITIAL_BEDS);
  const [visits, setVisits] = useState<SandboxVisit[]>([
    { id: 'qv1', pgName: 'Urban Stay PG', visitor: 'Rohan Desai', date: '2027-01-05', slot: '11:00-13:00', status: 'pending' },
  ]);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set(['pg-urban-stay']));
  const [audit, setAudit] = useState<string[]>(['[Sandbox initialized] Isolated clone ready — live DB untouched.']);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('any');
  const [newRoom, setNewRoom] = useState('301');
  const [newBedCode, setNewBedCode] = useState('A');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const log = (msg: string) => setAudit((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev]);

  const resetAll = () => {
    setPgs(INITIAL_PGS);
    setBeds(INITIAL_BEDS);
    setVisits([{ id: 'qv1', pgName: 'Urban Stay PG', visitor: 'Rohan Desai', date: '2027-01-05', slot: '11:00-13:00', status: 'pending' }]);
    setWishlist(new Set(['pg-urban-stay']));
    setSearch('');
    setGenderFilter('any');
    setAudit(['[Sandbox reset] All in-memory test state cleared.']);
  };

  const filteredPgs = pgs.filter((pg) => {
    if (role === 'user' && pg.verificationStatus !== 'verified') return false;
    if (genderFilter !== 'any' && pg.genderPolicy !== genderFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${pg.name} ${pg.localityName}`.toLowerCase().includes(q);
    }
    return true;
  });

  const payout = calculateOwnerPayout({ grossPaise: 12_500_000, commissionBps: 1000, tdsBps: 100 });
  const sampleQuote = calculateBookingQuote({ monthlyRentPaise: 1_250_000, securityDepositPaise: 1_250_000 });

  return (
    <div className="min-h-screen bg-[#F6FAF7]">
      {/* Sticky QA Sandbox Toolbar */}
      <div className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2.5 shadow-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
              <FlaskConical className="h-3.5 w-3.5" /> QA SANDBOX
            </span>
            <span className="text-xs font-semibold text-amber-950">
              Isolated Clone · Zero Live Database Changes
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-amber-900">1-Click Login:</span>
            {([
              { key: 'user', label: 'User', Icon: User },
              { key: 'owner', label: 'Owner', Icon: Building2 },
              { key: 'admin', label: 'Admin', Icon: ShieldCheck },
            ] as const).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRole(key);
                  log(`Switched sandbox session to ${label.toUpperCase()} (mock only — no live auth)`);
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition',
                  role === key
                    ? 'bg-[#0F6B3E] text-white shadow-xs'
                    : 'border border-amber-300 bg-white text-slate-800 hover:bg-emerald-50',
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Clone Header */}
      <header className="border-b border-emerald-950/5 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <OroLogo />
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-[#0F6B3E]">
            Active Sandbox Role: {role}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* USER SANDBOX */}
        {role === 'user' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="relative sm:col-span-2">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Ahmedabad PG or locality..."
                    className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#0F6B3E]"
                  />
                </label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-[#0F6B3E]"
                >
                  <option value="any">All (Boys / Girls / Unisex)</option>
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="co_living">Unisex</option>
                </select>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Sample reservation quote math: Rent {formatINR(sampleQuote.monthlyRentPaise)} + Deposit {formatINR(sampleQuote.securityDepositPaise)} → Hold Token {formatINR(sampleQuote.reservationTokenPaise)}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPgs.map((pg) => {
                const liked = wishlist.has(pg.id);
                return (
                  <div key={pg.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="relative aspect-[16/10] bg-emerald-900">
                      <img src={pg.coverImageUrl} alt={pg.name} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          const next = new Set(wishlist);
                          if (next.has(pg.id)) next.delete(pg.id);
                          else next.add(pg.id);
                          setWishlist(next);
                          log(`User toggled wishlist for ${pg.name}`);
                        }}
                        className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm"
                      >
                        <Heart className={cn('h-4 w-4', liked ? 'fill-rose-500 text-rose-500' : 'text-slate-600')} />
                      </button>
                      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {formatGenderLabel(pg.genderPolicy)}
                      </span>
                    </div>
                    <div className="space-y-2 p-3.5">
                      <p className="font-display text-sm font-bold text-slate-900">{pg.name}</p>
                      <p className="text-xs text-slate-500">{pg.localityName}, Ahmedabad</p>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                        <span className="font-display text-base font-extrabold text-[#0F6B3E]">
                          {formatINR(pg.startingRentPaise)}<span className="text-[11px] font-medium text-slate-500">/mo</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setVisits((prev) => [
                              { id: `qv-${Date.now()}`, pgName: pg.name, visitor: 'QA Tester', date: '2027-01-10', slot: '16:00-18:00', status: 'pending' },
                              ...prev,
                            ]);
                            log(`User booked sandbox visit at ${pg.name}`);
                          }}
                          className="rounded-lg bg-[#0F6B3E] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Book Visit
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* OWNER SANDBOX */}
        {role === 'owner' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-4 shadow-xs border border-emerald-100">
                <p className="text-xs text-slate-500">Available Sandbox Beds</p>
                <p className="font-display text-2xl font-extrabold text-[#0F6B3E]">
                  {beds.filter((b) => b.status === 'available').length}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-xs border border-emerald-100">
                <p className="text-xs text-slate-500">Pending Visit Requests</p>
                <p className="font-display text-2xl font-extrabold text-amber-700">
                  {visits.filter((v) => v.status === 'pending').length}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-xs border border-emerald-100">
                <p className="text-xs text-slate-500">Sample Net Payout</p>
                <p className="font-display text-2xl font-extrabold text-slate-900">{formatINR(payout.netPaise)}</p>
              </div>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-base font-bold"><BedDouble className="h-5 w-5 text-[#0F6B3E]" /> Beds (Click to Toggle Status)</h2>
                <div className="flex gap-2">
                  <input value={newRoom} onChange={(e) => setNewRoom(e.target.value)} className="w-16 rounded-lg border px-2 py-1 text-xs" />
                  <input value={newBedCode} onChange={(e) => setNewBedCode(e.target.value)} className="w-12 rounded-lg border px-2 py-1 text-xs" />
                  <button
                    type="button"
                    onClick={() => {
                      setBeds((prev) => [{ id: `sb-${Date.now()}`, pgName: 'Urban Stay PG', room: newRoom, code: newBedCode.toUpperCase(), rentPaise: 1_250_000, status: 'available' }, ...prev]);
                      log(`Owner added Room ${newRoom}-${newBedCode.toUpperCase()}`);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F6B3E] px-3 py-1 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Bed
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {beds.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      const order: SandboxBed['status'][] = ['available', 'occupied', 'reserved', 'maintenance'];
                      const next = order[(order.indexOf(b.status) + 1) % order.length]!;
                      setBeds((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: next } : x)));
                      log(`Owner toggled ${b.pgName} ${b.room}-${b.code} -> ${next}`);
                    }}
                    className="flex items-center justify-between rounded-xl border p-3 text-xs hover:border-emerald-300"
                  >
                    <span className="font-bold">{b.pgName} {b.room}-{b.code}</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold capitalize text-[#0F6B3E]">{b.status}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="font-display text-base font-bold">Visit Approvals Queue</h2>
              {visits.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F6FAF7] p-3 text-xs">
                  <span><strong>{v.visitor}</strong> → {v.pgName} ({v.date}, {v.slot})</span>
                  {v.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { setVisits((p) => p.map((x) => x.id === v.id ? { ...x, status: 'confirmed' } : x)); log(`Owner approved visit for ${v.visitor}`); }} className="inline-flex items-center gap-1 rounded-lg bg-[#0F6B3E] px-2.5 py-1 font-bold text-white"><Check className="h-3.5 w-3.5" /> Approve</button>
                      <button type="button" onClick={() => { setVisits((p) => p.map((x) => x.id === v.id ? { ...x, status: 'cancelled' } : x)); log(`Owner declined visit for ${v.visitor}`); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-bold text-rose-600"><X className="h-3.5 w-3.5" /> Decline</button>
                    </div>
                  ) : (
                    <span className="font-bold capitalize text-[#0F6B3E]">{v.status}</span>
                  )}
                </div>
              ))}
            </section>
          </div>
        )}

        {/* ADMIN SANDBOX */}
        {role === 'admin' && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-base font-bold"><BadgeCheck className="h-5 w-5 text-[#0F6B3E]" /> Admin PG Verification (Sandbox)</h2>
            </div>
            <div className="divide-y">
              {pgs.map((pg) => (
                <div key={pg.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{pg.name} <span className="font-normal text-slate-500">({formatGenderLabel(pg.genderPolicy)})</span></p>
                    <p className="text-slate-500">{pg.localityName}, Ahmedabad</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('rounded-full px-2.5 py-0.5 font-bold capitalize', pg.verificationStatus === 'verified' ? 'bg-emerald-100 text-[#0F6B3E]' : pg.verificationStatus === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')}>
                      {pg.verificationStatus}
                    </span>
                    <button type="button" onClick={() => { setPgs((p) => p.map((x) => x.id === pg.id ? { ...x, verificationStatus: 'verified' } : x)); log(`Admin verified ${pg.name}`); }} className="rounded-lg bg-[#0F6B3E] px-2.5 py-1 font-bold text-white">Verify</button>
                    <button type="button" onClick={() => { setPgs((p) => p.map((x) => x.id === pg.id ? { ...x, verificationStatus: 'rejected' } : x)); log(`Admin rejected ${pg.name}`); }} className="rounded-lg border border-rose-200 px-2.5 py-1 font-bold text-rose-600">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Sandbox Activity Log */}
        <section className="rounded-2xl border border-amber-200 bg-white p-4">
          <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-amber-800">Sandbox Event Log (Local Only)</h3>
          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto font-mono text-[11px] text-slate-600">
            {audit.map((line, i) => <li key={i}>{line}</li>)}
          </ul>
        </section>
      </main>
    </div>
  );
}
