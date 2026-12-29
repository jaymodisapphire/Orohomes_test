import { BadgeCheck, CheckCircle2, FileText, ShieldCheck, Star, Users } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';

interface QueuePg {
  id: string;
  name: string;
  locality: string;
  owner: string;
  status: 'pending' | 'verified' | 'rejected';
  featured: boolean;
}

const INITIAL_QUEUE: QueuePg[] = [
  { id: 'q1', name: 'Bodakdev Luxe Suites', locality: 'Bodakdev, Ahmedabad', owner: 'Patel Urban Living LLP', status: 'pending', featured: false },
  { id: 'q2', name: 'Naranpura Comfort Boys', locality: 'Naranpura, Ahmedabad', owner: 'Shreeji Stays Ahmedabad', status: 'pending', featured: false },
  { id: 'q3', name: 'Urban Stay PG', locality: 'Navrangpura, Ahmedabad', owner: 'Patel Urban Living LLP', status: 'verified', featured: true },
  { id: 'q4', name: 'Sunrise Boys PG', locality: 'Thaltej, Ahmedabad', owner: 'Patel Urban Living LLP', status: 'verified', featured: true },
];

export default function AdminPortalPage() {
  const [queue, setQueue] = useState<QueuePg[]>(INITIAL_QUEUE);
  const [auditLogs, setAuditLogs] = useState([
    { ts: 'Just now', actor: 'ops@orohome.in', action: 'pg.featured_updated', entity: 'Urban Stay PG (rank #1)' },
    { ts: '12m ago', actor: 'admin@orohome.in', action: 'payout.reconciled', entity: 'Patel Urban Living LLP' },
  ]);

  const setVerification = (id: string, status: QueuePg['status']) => {
    const target = queue.find((p) => p.id === id);
    setQueue((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    if (target) {
      setAuditLogs((prev) => [
        {
          ts: 'Just now',
          actor: 'ops@orohome.in',
          action: `pg.${status}`,
          entity: target.name,
        },
        ...prev,
      ]);
    }
  };

  const toggleFeatured = (id: string) => {
    setQueue((prev) => prev.map((p) => (p.id === id ? { ...p, featured: !p.featured } : p)));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#0F6B3E] px-2.5 py-0.5 text-xs font-bold text-white">
          <ShieldCheck className="h-3.5 w-3.5" /> Admin Governance Portal
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
          ORO HOME Operations · Ahmedabad
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Pending Verification', value: String(queue.filter((q) => q.status === 'pending').length), Icon: BadgeCheck },
          { label: 'Verified PGs', value: String(queue.filter((q) => q.status === 'verified').length), Icon: CheckCircle2 },
          { label: 'Featured Slots', value: String(queue.filter((q) => q.featured).length), Icon: Star },
          { label: 'Open Assistance Leads', value: '6', Icon: Users },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
            <kpi.Icon className="h-5 w-5 text-[#0F6B3E]" />
            <p className="mt-2 font-display text-xl font-extrabold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-slate-500">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Verification & Featured Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">PG Verification &amp; Featured Placement</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-[#F6FAF7] text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Property</th>
                <th className="px-5 py-3 font-semibold">Owner</th>
                <th className="px-5 py-3 font-semibold">Verification</th>
                <th className="px-5 py-3 font-semibold">Featured</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.map((pg) => (
                <tr key={pg.id} className="hover:bg-emerald-50/30">
                  <td className="px-5 py-3">
                    <p className="font-bold text-slate-900">{pg.name}</p>
                    <p className="text-slate-500">{pg.locality}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{pg.owner}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 font-bold capitalize',
                        pg.status === 'verified' && 'bg-emerald-100 text-[#0F6B3E]',
                        pg.status === 'pending' && 'bg-amber-100 text-amber-800',
                        pg.status === 'rejected' && 'bg-rose-100 text-rose-700',
                      )}
                    >
                      {pg.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleFeatured(pg.id)}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 font-semibold transition',
                        pg.featured
                          ? 'border-[#0F6B3E] bg-emerald-50 text-[#0F6B3E]'
                          : 'border-slate-200 text-slate-500',
                      )}
                    >
                      {pg.featured ? '★ Featured' : 'Set Featured'}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setVerification(pg.id, 'verified')}
                        className="rounded-lg bg-[#0F6B3E] px-2.5 py-1 font-bold text-white hover:bg-[#0D5934]"
                      >
                        Verify PG
                      </button>
                      {pg.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => setVerification(pg.id, 'rejected')}
                          className="rounded-lg border border-rose-200 px-2.5 py-1 font-bold text-rose-600 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Audit Logs */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
          <FileText className="h-4.5 w-4.5 text-[#0F6B3E]" /> Immutable Audit Log Feed
        </h2>
        <div className="mt-3 space-y-2">
          {auditLogs.map((log, i) => (
            <div key={`${log.entity}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F6FAF7] px-3.5 py-2.5 text-xs">
              <span className="font-mono font-semibold text-[#0F6B3E]">{log.action}</span>
              <span className="font-medium text-slate-800">{log.entity}</span>
              <span className="text-slate-500">{log.actor} · {log.ts}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
