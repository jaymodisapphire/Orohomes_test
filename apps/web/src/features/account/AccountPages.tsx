import { zodResolver } from '@hookform/resolvers/zod';
import {
  forgotPasswordRequestSchema,
  forgotPasswordVerifySchema,
  formatINR,
  loginSchema,
} from '@oro/shared';
import { ArrowLeft, Calendar, CheckCircle2, FileUp, Heart, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { OruMascot } from '@/components/shared/Brand';
import { EmptyState } from '@/components/shared/EmptyAndModal';
import { PgCard } from '@/components/shared/PgCard';
import { useAuth } from '@/features/auth/use-auth';
import { useLocalities, useWishlist } from '@/features/discovery/use-catalog';
import { apiRequest } from '@/lib/api-client';
import { CATALOG_FALLBACK_PGS } from '@/lib/mock-catalog';

export function WishlistPage() {
  const { ids } = useWishlist();
  const savedPgs = CATALOG_FALLBACK_PGS.filter((pg) => ids.has(pg.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-slate-900">
        <Heart className="h-6 w-6 fill-rose-500 text-rose-500" /> Saved Wishlist
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Your favourite verified PGs in Ahmedabad ({savedPgs.length}).
      </p>

      <div className="mt-6">
        {savedPgs.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any PG card to save and compare options in Ahmedabad."
            ctaLabel="Explore PGs"
            ctaTo="/search"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedPgs.map((pg) => <PgCard key={pg.id} pg={pg} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export function AccountPage() {
  const { user, logout } = useAuth();
  const visits = JSON.parse(window.localStorage.getItem('oro_visits') ?? '[]') as {
    id: string; pgName: string; locality: string; preferredDate: string; timeSlot: string; status: string;
  }[];
  const bookings = JSON.parse(window.localStorage.getItem('oro_bookings') ?? '[]') as {
    bookingCode: string; pgName: string; bedLabel: string; payableNowPaise: number; status: string;
  }[];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5">
        <div>
          <h1 className="font-display text-xl font-extrabold text-slate-900">
            {user ? `Welcome, ${user.fullName}` : 'My ORO HOME Account'}
          </h1>
          <p className="text-xs text-slate-500">
            {user ? `${user.email} · Role: ${user.roles.join(', ')}` : 'Sign in to sync visits, bookings & KYC across web and mobile.'}
          </p>
        </div>
        <div className="flex gap-2">
          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          ) : (
            <Link to="/auth" className="rounded-xl bg-[#0F6B3E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5934]">
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Visits */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
          <Calendar className="h-4.5 w-4.5 text-[#0F6B3E]" /> Scheduled Visits ({visits.length})
        </h2>
        {visits.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No visits scheduled yet. Tap &ldquo;Book Visit&rdquo; on any Ahmedabad PG.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {visits.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F6FAF7] p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{v.pgName} ({v.locality})</p>
                  <p className="text-slate-600">{v.preferredDate} · {v.timeSlot}</p>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800 capitalize">{v.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bookings */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
          <ShieldCheck className="h-4.5 w-4.5 text-[#0F6B3E]" /> Bed Reservations ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No bed reservations yet.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {bookings.map((b) => (
              <div key={b.bookingCode} className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{b.pgName} · {b.bedLabel}</p>
                  <p className="text-slate-600">Code: {b.bookingCode} · Hold Token: {formatINR(b.payableNowPaise)}</p>
                </div>
                <span className="rounded-full bg-[#0F6B3E] px-2.5 py-0.5 font-semibold text-white capitalize">{b.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* KYC Upload readiness */}
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-5">
        <div>
          <h2 className="font-display text-sm font-bold text-slate-900">KYC &amp; Rental Agreement Vault</h2>
          <p className="text-xs text-slate-600">Upload Aadhaar/College ID securely via signed object-storage URLs once connected.</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#0F6B3E] shadow-xs">
          <FileUp className="h-4 w-4" /> Ready
        </span>
      </section>
    </div>
  );
}

const assistSchema = z.object({
  contactName: z.string().min(2, 'Enter your name'),
  contactPhone: z.string().regex(/^(\+91)?[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number'),
  localitySlug: z.string().optional(),
  budget: z.string().optional(),
  genderPolicy: z.enum(['boys', 'girls', 'co_living']).default('boys'),
  notes: z.string().max(400).optional(),
});

export function AssistancePage() {
  const { data: localities = [] } = useLocalities();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<
    z.input<typeof assistSchema>,
    unknown,
    z.output<typeof assistSchema>
  >({
    resolver: zodResolver(assistSchema),
    defaultValues: { genderPolicy: 'boys' },
  });

  const onSubmit = async (values: z.output<typeof assistSchema>) => {
    try {
      await apiRequest('/assistance-tickets', {
        method: 'POST',
        body: {
          contactName: values.contactName,
          contactPhone: values.contactPhone,
          genderPolicy: values.genderPolicy,
          notes: `${values.localitySlug ? `Locality: ${values.localitySlug}. ` : ''}${values.budget ? `Budget: ${values.budget}. ` : ''}${values.notes ?? ''}`.trim() || undefined,
        },
      });
    } catch {
      // Offline preview confirmation
    } finally {
      setDone(true);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
        <div className="flex items-center justify-between bg-gradient-to-r from-[#084A29] to-[#15803D] p-5 text-white">
          <div>
            <h1 className="font-display text-xl font-extrabold">Let ORU Find Your PG!</h1>
            <p className="mt-1 text-xs text-emerald-100">
              100% free personal assistance exclusively for Ahmedabad localities.
            </p>
          </div>
          <OruMascot variant="search" className="h-20 w-20 shrink-0" />
        </div>

        <div className="p-6">
          {done ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-[#0F6B3E]" />
              <h2 className="font-display text-lg font-bold text-slate-900">Request Received!</h2>
              <p className="mt-1 text-sm text-slate-600">
                An ORO HOME Ahmedabad advisor will call you shortly with verified zero-brokerage matches.
              </p>
              <Link to="/" className="mt-5 inline-flex rounded-xl bg-[#0F6B3E] px-5 py-2.5 text-sm font-bold text-white">
                Back to Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Full Name</span>
                  <input {...register('contactName')} placeholder="e.g., Aarav Mehta" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]" />
                  {errors.contactName && <p className="text-xs text-rose-600">{errors.contactName.message}</p>}
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Mobile Number</span>
                  <input {...register('contactPhone')} placeholder="9825012345" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]" />
                  {errors.contactPhone && <p className="text-xs text-rose-600">{errors.contactPhone.message}</p>}
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Preferred Ahmedabad Locality</span>
                  <select {...register('localitySlug')} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]">
                    <option value="">Any locality</option>
                    {localities.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Looking For</span>
                  <select {...register('genderPolicy')} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]">
                    <option value="boys">Boys PG</option>
                    <option value="girls">Girls PG</option>
                    <option value="co_living">Unisex PG</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Budget &amp; Preferences</span>
                <textarea {...register('notes')} rows={3} placeholder="e.g., Under ₹12,000, AC twin near CEPT / SG Highway" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F6B3E]" />
              </label>

              <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white hover:bg-[#0D5934] disabled:opacity-60">
                {isSubmitting ? 'Submitting...' : 'Request Free Assistance'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Production Auth Page:
 * - Standard Sign In (strict server-side password check; NO preview/demo bypass buttons!)
 * - Email-based 6-digit OTP Forgot Password recovery (2-step flow)
 */
export function AuthPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState<'login' | 'forgot_request' | 'forgot_verify' | 'forgot_done'>('login');
  const [resetEmail, setResetEmail] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginForm = useForm<
    z.input<typeof loginSchema>,
    unknown,
    z.output<typeof loginSchema>
  >({
    resolver: zodResolver(loginSchema),
    defaultValues: { platform: 'web' },
  });

  const reqForm = useForm<z.infer<typeof forgotPasswordRequestSchema>>({
    resolver: zodResolver(forgotPasswordRequestSchema),
  });

  const verifyForm = useForm<z.infer<typeof forgotPasswordVerifySchema>>({
    resolver: zodResolver(forgotPasswordVerifySchema),
  });

  const onLogin = async (values: z.output<typeof loginSchema>) => {
    setErrorMsg(null);
    try {
      const user = await login(values.email, values.password);
      if (user.roles.includes('super_admin') || user.roles.includes('admin')) {
        navigate('/admin');
      } else if (user.roles.includes('owner') || user.roles.includes('caretaker')) {
        navigate('/owner');
      } else {
        navigate('/account');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid email or password');
    }
  };

  const onRequestOtp = async (values: z.infer<typeof forgotPasswordRequestSchema>) => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await apiRequest<{ message: string }>('/auth/forgot-password/request', {
        method: 'POST',
        body: { email: values.email },
      });
      setResetEmail(values.email);
      verifyForm.setValue('email', values.email);
      setInfoMsg(res.message);
      setMode('forgot_verify');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send OTP right now');
    }
  };

  const onVerifyReset = async (values: z.infer<typeof forgotPasswordVerifySchema>) => {
    setErrorMsg(null);
    try {
      await apiRequest('/auth/forgot-password/verify', {
        method: 'POST',
        body: values,
      });
      setMode('forgot_done');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid or expired OTP');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
        {mode === 'login' && (
          <>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">Sign In to ORO HOME</h1>
            <p className="mt-1 text-xs text-slate-500">
              Secured with encrypted hashing · JWT Bearer + rotating HttpOnly session
            </p>

            <form onSubmit={loginForm.handleSubmit(onLogin)} className="mt-5 space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  {...loginForm.register('email')}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('forgot_request');
                    }}
                    className="text-xs font-semibold text-[#0F6B3E] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  autoComplete="current-password"
                  {...loginForm.register('password')}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              {errorMsg && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>}
              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white transition hover:bg-[#0D5934] disabled:opacity-60"
              >
                {loginForm.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </>
        )}

        {mode === 'forgot_request' && (
          <>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode('login');
              }}
              className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0F6B3E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </button>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-[#0F6B3E]">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">Reset Password via Email OTP</h1>
            <p className="mt-1 text-xs text-slate-500">
              We&apos;ll send a single-use 6-digit OTP valid for 10 minutes.
            </p>
            <form onSubmit={reqForm.handleSubmit(onRequestOtp)} className="mt-4 space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Registered Email</span>
                <input
                  type="email"
                  {...reqForm.register('email')}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]"
                />
                {reqForm.formState.errors.email && (
                  <p className="text-xs text-rose-600">{reqForm.formState.errors.email.message}</p>
                )}
              </label>
              {errorMsg && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>}
              <button
                type="submit"
                disabled={reqForm.formState.isSubmitting}
                className="w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white hover:bg-[#0D5934] disabled:opacity-60"
              >
                {reqForm.formState.isSubmitting ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              </button>
            </form>
          </>
        )}

        {mode === 'forgot_verify' && (
          <>
            <h1 className="font-display text-xl font-extrabold text-slate-900">Enter Email OTP</h1>
            {infoMsg && <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-[#0F6B3E]">{infoMsg}</p>}
            <form onSubmit={verifyForm.handleSubmit(onVerifyReset)} className="mt-4 space-y-4">
              <input type="hidden" value={resetEmail} {...verifyForm.register('email')} />
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">6-Digit OTP Code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  {...verifyForm.register('otp')}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-center font-mono text-lg font-bold tracking-[0.4em] outline-none focus:border-[#0F6B3E]"
                />
                {verifyForm.formState.errors.otp && (
                  <p className="text-xs text-rose-600">{verifyForm.formState.errors.otp.message}</p>
                )}
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">New Strong Password</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  {...verifyForm.register('newPassword')}
                  placeholder="Min 8 chars, upper, lower & digit"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E]"
                />
                {verifyForm.formState.errors.newPassword && (
                  <p className="text-xs text-rose-600">{verifyForm.formState.errors.newPassword.message}</p>
                )}
              </label>
              {errorMsg && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>}
              <button
                type="submit"
                disabled={verifyForm.formState.isSubmitting}
                className="w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white hover:bg-[#0D5934] disabled:opacity-60"
              >
                {verifyForm.formState.isSubmitting ? 'Resetting...' : 'Verify OTP & Reset Password'}
              </button>
            </form>
          </>
        )}

        {mode === 'forgot_done' && (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-[#0F6B3E]" />
            <h1 className="font-display text-xl font-extrabold text-slate-900">Password Updated!</h1>
            <p className="mt-1 text-xs text-slate-600">
              All previous sessions were signed out for your security.
            </p>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode('login');
              }}
              className="mt-5 w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white"
            >
              Sign In Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
