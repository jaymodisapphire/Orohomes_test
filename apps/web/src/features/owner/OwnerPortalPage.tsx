import { calculateOwnerPayout, formatINR } from '@oro/shared';
import {
  BedDouble,
  Building2,
  CalendarCheck,
  Check,
  Plus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useLocalities } from '@/features/discovery/use-catalog';
import { cn } from '@/lib/cn';

interface OwnerBed {
  id: string;
  pgName: string;
  roomNumber: string;
  bedCode: string;
  sharing: string;
  rentPaise: number;
  status: 'available' | 'reserved' | 'occupied' | 'maintenance';
}

interface OwnerVisit {
  id: string;
  visitorName: string;
  pgName: string;
  preferredDate: string;
  timeSlot: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

const INITIAL_BEDS: OwnerBed[] = [
  { id: 'b1', pgName: 'Urban Stay PG', roomNumber: '101', bedCode: 'A', sharing: 'Single AC', rentPaise: 1_850_000, status: 'available' },
  { id: 'b2', pgName: 'Urban Stay PG', roomNumber: '102', bedCode: 'A', sharing: 'Single AC', rentPaise: 1_850_000, status: 'occupied' },
  { id: 'b3', pgName: 'Urban Stay PG', roomNumber: '201', bedCode: 'A', sharing: 'Double AC', rentPaise: 1_250_000, status: 'available' },
  { id: 'b4', pgName: 'Urban Stay PG', roomNumber: '201', bedCode: 'B', sharing: 'Double AC', rentPaise: 1_250_000, status: 'reserved' },
  { id: 'b5', pgName: 'Sunrise Boys PG', roomNumber: '101', bedCode: 'A', sharing: 'Double', rentPaise: 1_000_000, status: 'available' },
  { id: 'b6', pgName: 'Sunrise Boys PG', roomNumber: '101', bedCode: 'B', sharing: 'Double', rentPaise: 1_000_000, status: 'occupied' },
];

const INITIAL_VISITS: OwnerVisit[] = [
  { id: 'v1', visitorName: 'Rohan Desai', pgName: 'Urban Stay PG', preferredDate: '2027-01-04', timeSlot: '11:00-13:00', status: 'pending' },
  { id: 'v2', visitorName: 'Pranav Shah', pgName: 'Sunrise Boys PG', preferredDate: '2027-01-05', timeSlot: '16:00-18:00', status: 'pending' },
  { id: 'v3', visitorName: 'Harsh Patel', pgName: 'Urban Stay PG', preferredDate: '2027-01-02', timeSlot: '09:00-11:00', status: 'confirmed' },
];

export default function OwnerPortalPage() {
  const { data: localities = [] } = useLocalities();
  const [tab, setTab] = useState<'inventory' | 'visits' | 'payouts' | 'onboard'>('inventory');
  const [beds, setBeds] = useState<OwnerBed[]>(INITIAL_BEDS);
  const [visits, setVisits] = useState<OwnerVisit[]>(INITIAL_VISITS);
  const [newRoom, setNewRoom] = useState('301');
  const [newCode, setNewCode] = useState('A');
  const [onboardSaved, setOnboardSaved] = useState(false);

  const cycleBedStatus = (id: string) => {
    const order: OwnerBed['status'][] = ['available', 'occupied', 'reserved', 'maintenance'];
    setBeds((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, status: order[(order.indexOf(b.status) + 1) % order.length]! } : b,
      ),
    );
  };

  const addBed = (e: React.FormEvent) => {
    e.preventDefault();
    setBeds((prev) => [
      {
        id: `b-${Date.now()}`,
        pgName: 'Urban Stay PG',
        roomNumber: newRoom,
        bedCode: newCode.toUpperCase(),
        sharing: 'Double AC',
        rentPaise: 1_250_000,
        status: 'available',
      },
      ...prev,
    ]);
    setNewCode((c) => (c === 'A' ? 'B' : 'A'));
  };

  const handleVisit = (id: string, status: OwnerVisit['status']) => {
    setVisits((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)));
  };

  const availableCount = beds.filter((b) => b.status === 'available').length;
  const occupiedCount = beds.filter((b) => b.status === 'occupied' || b.status === 'reserved').length;
  const payout = calculateOwnerPayout({ grossPaise: 12_500_000, commissionBps: 1000, tdsBps: 100 });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-[#0F6B3E]">
            <Building2 className="h-3.5 w-3.5" /> Owner &amp; Caretaker Portal
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
            Patel Urban Living LLP · Ahmedabad
          </h1>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Active Properties', value: '2', Icon: Building2 },
          { label: 'Available Beds', value: String(availableCount), Icon: BedDouble },
          { label: 'Occupied / Held', value: String(occupiedCount), Icon: Users },
          { label: 'Net Monthly Payout', value: formatINR(payout.netPaise), Icon: Wallet },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
            <kpi.Icon className="h-5 w-5 text-[#0F6B3E]" />
            <p className="mt-2 font-display text-xl font-extrabold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-slate-500">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { id: 'inventory', label: 'Room & Bed Inventory' },
          { id: 'visits', label: `Visit Approvals (${visits.filter((v) => v.status === 'pending').length})` },
          { id: 'payouts', label: 'Payout Ledger' },
          { id: 'onboard', label: 'Add Ahmedabad PG' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={cn(
              'shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition',
              tab === t.id
                ? 'bg-[#0F6B3E] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'inventory' && (
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Live Occupancy Toggle</h2>
              <p className="text-xs text-slate-500">Click any bed badge to toggle status (Available → Occupied → Reserved → Maintenance).</p>
            </div>
            <form onSubmit={addBed} className="flex items-center gap-2">
              <input value={newRoom} onChange={(e) => setNewRoom(e.target.value)} className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" placeholder="Room" aria-label="Room number" />
              <input value={newCode} onChange={(e) => setNewCode(e.target.value)} className="w-14 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" placeholder="Bed" aria-label="Bed code" />
              <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#0F6B3E] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0D5934]">
                <Plus className="h-3.5 w-3.5" /> Add Bed
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {beds.map((bed) => (
              <button
                key={bed.id}
                type="button"
                onClick={() => cycleBedStatus(bed.id)}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-emerald-300"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {bed.pgName} · Room {bed.roomNumber}-{bed.bedCode}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {bed.sharing} · {formatINR(bed.rentPaise)}/mo
                  </p>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize',
                    bed.status === 'available' && 'bg-emerald-100 text-[#0F6B3E]',
                    bed.status === 'occupied' && 'bg-slate-200 text-slate-700',
                    bed.status === 'reserved' && 'bg-amber-100 text-amber-800',
                    bed.status === 'maintenance' && 'bg-rose-100 text-rose-700',
                  )}
                >
                  {bed.status}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === 'visits' && (
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <CalendarCheck className="h-5 w-5 text-[#0F6B3E]" /> Incoming Visit Requests
          </h2>
          {visits.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#F6FAF7] p-3.5 text-xs">
              <div>
                <p className="font-bold text-slate-900">{v.visitorName} → {v.pgName}</p>
                <p className="text-slate-600">{v.preferredDate} · {v.timeSlot}</p>
              </div>
              {v.status === 'pending' ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleVisit(v.id, 'confirmed')} className="inline-flex items-center gap-1 rounded-lg bg-[#0F6B3E] px-3 py-1.5 font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button type="button" onClick={() => handleVisit(v.id, 'cancelled')} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-600">
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              ) : (
                <span className={cn('rounded-full px-2.5 py-0.5 font-bold capitalize', v.status === 'confirmed' ? 'bg-emerald-100 text-[#0F6B3E]' : 'bg-rose-100 text-rose-700')}>
                  {v.status}
                </span>
              )}
            </div>
          ))}
        </section>
      )}

      {tab === 'payouts' && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="font-display text-base font-bold text-slate-900">Settlement Breakdown (Integer Paise Math)</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-xl bg-[#F6FAF7] p-3">
              <p className="text-slate-500">Gross Rent Collected</p>
              <p className="mt-1 font-display text-lg font-extrabold text-slate-900">{formatINR(payout.grossPaise)}</p>
            </div>
            <div className="rounded-xl bg-[#F6FAF7] p-3">
              <p className="text-slate-500">Platform Commission (10%)</p>
              <p className="mt-1 font-display text-lg font-extrabold text-rose-600">−{formatINR(payout.commissionPaise)}</p>
            </div>
            <div className="rounded-xl bg-[#F6FAF7] p-3">
              <p className="text-slate-500">TDS (1%)</p>
              <p className="mt-1 font-display text-lg font-extrabold text-amber-700">−{formatINR(payout.tdsPaise)}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3">
              <p className="text-[#0F6B3E]">Net Settled Amount</p>
              <p className="mt-1 font-display text-lg font-extrabold text-[#0F6B3E]">{formatINR(payout.netPaise)}</p>
            </div>
          </div>
        </section>
      )}

      {tab === 'onboard' && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <h2 className="font-display text-base font-bold text-slate-900">Onboard New PG (Ahmedabad Only)</h2>
          {onboardSaved ? (
            <p className="mt-3 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-[#0F6B3E]">
              Submitted for Admin verification queue! Once approved, your PG receives the Verified PG badge.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOnboardSaved(true);
              }}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <input required placeholder="PG Name (e.g., Green Nest PG)" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]" />
              <select required className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]">
                {localities.map((l) => <option key={l.slug} value={l.slug}>{l.name}, Ahmedabad ({l.pincode})</option>)}
              </select>
              <input value="Ahmedabad, Gujarat (locked)" disabled className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-[#0F6B3E]" />
              <input required pattern="38[0-2]\d{3}" placeholder="Pincode (380xxx–382xxx)" className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]" />
              <button type="submit" className="rounded-xl bg-[#0F6B3E] py-2.5 text-sm font-bold text-white sm:col-span-2">
                Submit PG for Verification
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
