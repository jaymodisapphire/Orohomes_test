import { Calendar, CheckCircle2, SearchX, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '@/lib/api-client';
import type { PgCardDto } from '@/lib/mock-catalog';

export function EmptyState({
  title,
  description,
  ctaLabel,
  ctaTo,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaTo?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#0F6B3E]">
        <SearchX className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{description}</p>
      {ctaLabel && ctaTo && (
        <Link
          to={ctaTo}
          className="mt-4 inline-flex items-center rounded-xl bg-[#0F6B3E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0D5934]"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}

const SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00', '18:00-20:00'] as const;

export function BookVisitModal({
  pg,
  onClose,
}: {
  pg: PgCardDto;
  onClose: () => void;
}) {
  const [date, setDate] = useState('2027-01-05');
  const [slot, setSlot] = useState<string>(SLOTS[1]);
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/visits', {
        method: 'POST',
        body: { pgId: pg.id, preferredDate: date, timeSlot: slot, visitorNote: note || undefined },
      });
    } catch {
      // Offline preview stores confirmation gracefully
    } finally {
      const existing = JSON.parse(window.localStorage.getItem('oro_visits') ?? '[]') as unknown[];
      existing.unshift({
        id: `visit-${Date.now()}`,
        pgName: pg.name,
        locality: pg.localityName,
        preferredDate: date,
        timeSlot: slot,
        status: 'pending',
      });
      window.localStorage.setItem('oro_visits', JSON.stringify(existing.slice(0, 20)));
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-visit-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="book-visit-title" className="font-display text-lg font-bold text-slate-900">
              {submitted ? 'Visit Request Sent!' : 'Schedule a Free Visit'}
            </h2>
            <p className="text-xs text-slate-500">
              {pg.name} · {pg.localityName}, Ahmedabad
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 flex flex-col items-center py-4 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#0F6B3E]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="text-sm text-slate-700">
              Your visit for <strong>{date}</strong> ({slot}) is pending owner confirmation. Zero brokerage!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-[#0F6B3E] py-2.5 text-sm font-semibold text-white hover:bg-[#0D5934]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Preferred Date</span>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#0F6B3E]" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Time Slot</span>
              <div className="grid grid-cols-2 gap-2">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      slot === s
                        ? 'border-[#0F6B3E] bg-emerald-50 text-[#0F6B3E]'
                        : 'border-slate-200 text-slate-600 hover:border-emerald-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Note for Owner (Optional)</span>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Looking for AC twin sharing from next month"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white transition hover:bg-[#0D5934] disabled:opacity-60"
            >
              {submitting ? 'Scheduling...' : 'Confirm Free Visit'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
