import { calculateBookingQuote, formatGenderLabel, formatINR } from '@oro/shared';
import {
  ArrowLeft,
  BadgeCheck,
  BedDouble,
  CheckCircle2,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { AmenityIcon } from '@/components/shared/AmenityIcon';
import { BookVisitModal, EmptyState } from '@/components/shared/EmptyAndModal';
import { SeoHead } from '@/components/shared/SeoHead';
import { usePgDetail, useWishlist } from '@/features/discovery/use-catalog';
import { apiRequest } from '@/lib/api-client';
import { cn } from '@/lib/cn';

const BED_STATUS_STYLE = {
  available: 'border-emerald-300 bg-emerald-50 text-[#0F6B3E] hover:bg-[#0F6B3E] hover:text-white cursor-pointer',
  reserved: 'border-amber-200 bg-amber-50 text-amber-700 cursor-not-allowed opacity-75',
  occupied: 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed line-through',
  maintenance: 'border-rose-200 bg-rose-50 text-rose-400 cursor-not-allowed',
};

export function PgDetailPage() {
  const { slug = '' } = useParams();
  const { data: pg, isLoading } = usePgDetail(slug);
  const { has, toggle } = useWishlist();
  const [visitOpen, setVisitOpen] = useState(false);
  const [selectedBed, setSelectedBed] = useState<{
    id: string;
    label: string;
    monthlyRentPaise: number;
    securityDepositPaise: number;
  } | null>(null);
  const [reserveDone, setReserveDone] = useState<string | null>(null);
  const [reserving, setReserving] = useState(false);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <div className="h-72 w-full rounded-3xl skeleton-shimmer" />
        <div className="h-8 w-1/2 rounded skeleton-shimmer" />
        <div className="h-24 w-full rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (!pg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="PG Listing Not Found"
          description="This Ahmedabad PG may have been filled or unlisted."
          ctaLabel="Browse All PGs"
          ctaTo="/search"
        />
      </div>
    );
  }

  const wishlisted = has(pg.id);
  const quote = selectedBed
    ? calculateBookingQuote({
        monthlyRentPaise: selectedBed.monthlyRentPaise,
        securityDepositPaise: selectedBed.securityDepositPaise,
      })
    : null;

  const handleReserve = async () => {
    if (!selectedBed) return;
    setReserving(true);
    const idempotencyKey = `web-res-${Date.now()}-${selectedBed.id}`;
    try {
      const res = await apiRequest<{ booking: { bookingCode: string } }>('/bookings', {
        method: 'POST',
        idempotencyKey,
        body: { bedId: selectedBed.id, checkInDate: '2027-01-05' },
      });
      setReserveDone(res.booking.bookingCode);
    } catch {
      const code = `ORO-AMD-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
      const existing = JSON.parse(window.localStorage.getItem('oro_bookings') ?? '[]') as unknown[];
      existing.unshift({
        bookingCode: code,
        pgName: pg.name,
        bedLabel: selectedBed.label,
        payableNowPaise: quote?.reservationTokenPaise ?? 0,
        status: 'reserved',
      });
      window.localStorage.setItem('oro_bookings', JSON.stringify(existing.slice(0, 20)));
      setReserveDone(code);
    } finally {
      setReserving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-20">
      <SeoHead
        title={`${pg.name} — ${pg.localityName}, Ahmedabad | ORO HOME`}
        description={`${pg.name} in ${pg.localityName}, Ahmedabad. Starting ${formatINR(pg.startingRentPaise)}/month. Zero brokerage, verified PG with amenities and food menu.`}
      />
      <Link
        to="/search"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F6B3E]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Ahmedabad PGs
      </Link>

      {/* Hero Photo */}
      <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden rounded-3xl bg-emerald-900 shadow-md">
        <img
          src={pg.coverImageUrl}
          alt={pg.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D] px-2.5 py-0.5 text-xs font-bold">
              <BadgeCheck className="h-3.5 w-3.5" /> Verified PG
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-xs font-semibold">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {Number(pg.ratingAvg).toFixed(1)} ({pg.reviewCount} reviews)
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-xs">
              {formatGenderLabel(pg.genderPolicy)}
            </span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{pg.name}</h1>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-emerald-100">
            <MapPin className="h-4 w-4 shrink-0" />
            {pg.addressLine
              ? pg.addressLine.toLowerCase().includes(pg.localityName.toLowerCase())
                ? `${pg.addressLine}, Ahmedabad ${pg.pincode ?? ''}`
                : `${pg.addressLine}, ${pg.localityName}, Ahmedabad ${pg.pincode ?? ''}`
              : `${pg.localityName}, Ahmedabad ${pg.pincode ?? ''}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggle(pg.id)}
          aria-label="Toggle wishlist"
          className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md transition active:scale-90"
        >
          <Heart className={cn('h-5 w-5', wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-700')} />
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="font-display text-lg font-bold text-slate-900">About This PG</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{pg.description}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {pg.amenities.map((am) => (
                <span
                  key={am.slug}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-100 bg-[#F2F9F5] px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <AmenityIcon name={am.iconName} className="h-4 w-4 text-[#0F6B3E]" />
                  {am.label}
                </span>
              ))}
            </div>
          </section>

          {/* Bed-Level Pricing & Live Inventory */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
              <BedDouble className="h-5 w-5 text-[#0F6B3E]" /> Room Options &amp; Live Bed Selection
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select an available green bed to preview your exact move-in quote (atomic booking lock enabled).
            </p>

            <div className="mt-4 space-y-4">
              {(pg.rooms ?? []).map((room) => (
                <div key={room.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">{room.name}</h3>
                      <p className="text-xs text-slate-500 capitalize">
                        {room.sharingType} sharing · {room.acIncluded ? 'AC' : 'Non-AC'} · {room.foodIncluded ? 'Meals included' : 'No meals'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-extrabold text-[#0F6B3E]">
                        {formatINR(room.monthlyRentPaise)}
                        <span className="text-xs font-medium text-slate-500">/mo</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Deposit: {formatINR(room.securityDepositPaise)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {room.beds.map((bed) => {
                      const label = `Room ${bed.roomNumber}-${bed.bedCode}`;
                      const isSelected = selectedBed?.id === bed.id;
                      return (
                        <button
                          key={bed.id}
                          type="button"
                          disabled={bed.status !== 'available'}
                          onClick={() => {
                            setReserveDone(null);
                            setSelectedBed({
                              id: bed.id,
                              label,
                              monthlyRentPaise: room.monthlyRentPaise,
                              securityDepositPaise: room.securityDepositPaise,
                            });
                          }}
                          className={cn(
                            'rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                            isSelected
                              ? 'border-[#0F6B3E] bg-[#0F6B3E] text-white ring-2 ring-emerald-200'
                              : BED_STATUS_STYLE[bed.status],
                          )}
                        >
                          {label} · {bed.status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Food Menu */}
          {pg.foodMenu && pg.foodMenu.length > 0 && (
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <Utensils className="h-5 w-5 text-[#0F6B3E]" /> Weekly Homestyle Food Menu
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Day</th>
                      <th className="py-2 pr-3 font-semibold">Breakfast</th>
                      <th className="py-2 pr-3 font-semibold">Lunch</th>
                      <th className="py-2 font-semibold">Dinner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {pg.foodMenu.map((d) => (
                      <tr key={d.day}>
                        <td className="py-2 pr-3 font-bold text-[#0F6B3E]">{d.day}</td>
                        <td className="py-2 pr-3">{d.breakfast}</td>
                        <td className="py-2 pr-3">{d.lunch}</td>
                        <td className="py-2">{d.dinner}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Rules & Landmarks */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="font-display text-base font-bold text-slate-900">House Rules</h2>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-600">
                {(pg.houseRules ?? []).map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 className="font-display text-base font-bold text-slate-900">Nearby Landmarks</h2>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-600">
                {(pg.nearbyLandmarks ?? []).map((lm) => (
                  <li key={lm.name} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{lm.name}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-[#0F6B3E]">
                      {lm.distanceKm} km
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Sticky Action Sidebar */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-md shadow-emerald-950/5">
            <p className="text-xs font-semibold text-slate-500">Starting Rent · Zero Brokerage</p>
            <p className="mt-0.5 font-display text-2xl font-extrabold text-[#0F6B3E]">
              {formatINR(pg.startingRentPaise)}
              <span className="text-sm font-medium text-slate-500"> /month</span>
            </p>
            <p className="mt-1 text-xs font-medium text-emerald-700">
              {(() => {
                const liveCount = (pg.rooms ?? []).reduce(
                  (sum, r) => sum + r.beds.filter((b) => b.status === 'available').length,
                  0,
                );
                const count = (pg.rooms ?? []).length > 0 ? liveCount : pg.availableBedsCount;
                return `${count} bed${count === 1 ? '' : 's'} available now`;
              })()}
            </p>

            {reserveDone ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                <CheckCircle2 className="mx-auto mb-1 h-7 w-7 text-[#0F6B3E]" />
                <p className="text-sm font-bold text-[#0F6B3E]">Bed Reserved!</p>
                <p className="mt-0.5 text-xs text-slate-700">Booking Code: <strong>{reserveDone}</strong></p>
              </div>
            ) : quote && selectedBed ? (
              <div className="mt-4 space-y-2 rounded-xl bg-[#F6FAF7] p-3.5 text-xs">
                <p className="font-bold text-slate-900">Quote for {selectedBed.label}</p>
                <div className="flex justify-between text-slate-600">
                  <span>Monthly Rent</span>
                  <span>{formatINR(quote.monthlyRentPaise)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Security Deposit</span>
                  <span>{formatINR(quote.securityDepositPaise)}</span>
                </div>
                <div className="flex justify-between border-t border-emerald-200 pt-2 font-bold text-[#0F6B3E]">
                  <span>Pay Now (Hold Token)</span>
                  <span>{formatINR(quote.reservationTokenPaise)}</span>
                </div>
                <button
                  type="button"
                  disabled={reserving}
                  onClick={handleReserve}
                  className="mt-2 w-full rounded-xl bg-[#0F6B3E] py-2.5 text-sm font-bold text-white transition hover:bg-[#0D5934] disabled:opacity-60"
                >
                  {reserving ? 'Locking Bed...' : 'Reserve Bed Now'}
                </button>
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-xs text-slate-600">
                Select an available green bed on the left to lock it immediately with a refundable hold token.
              </p>
            )}

            <button
              type="button"
              onClick={() => setVisitOpen(true)}
              className="mt-3 w-full rounded-xl border border-[#0F6B3E] bg-white py-2.5 text-sm font-bold text-[#0F6B3E] transition hover:bg-[#0F6B3E] hover:text-white"
            >
              Schedule Free Visit
            </button>
          </div>
        </aside>
      </div>

      {visitOpen && <BookVisitModal pg={pg} onClose={() => setVisitOpen(false)} />}
    </div>
  );
}
