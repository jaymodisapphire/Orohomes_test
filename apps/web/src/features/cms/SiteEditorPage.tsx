import { DEFAULT_SITE_CONFIG, siteConfigSchema, type SiteConfig } from '@oro/shared';
import { CheckCircle2, Lock, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useSiteConfig } from '@/features/cms/use-site-config';
import { apiRequest, setAccessToken } from '@/lib/api-client';
import { cn } from '@/lib/cn';

type EditorTab = 'brand' | 'hero' | 'search' | 'stats' | 'sections' | 'promos' | 'banner' | 'footer';

/**
 * Unlisted /Edit Full Visual Site Customizer.
 * SECURITY INVARIANT:
 * - Password is verified STRICTLY on the backend (`POST /api/v1/admin/unlock-editor`)
 *   against the Cloudflare secret `ADMIN_PASSWORD` (constant-time, 5/min brute-force rate limit).
 * - NO password or secret is ever stored in frontend code or VITE_* env vars.
 * - Admin Bearer JWT lives in memory only and is cleared on Lock / tab close.
 * - Every edit is validated by strict Zod `siteConfigSchema` (hex colors, safe URLs, length caps).
 * - Not linked anywhere on the live site; robots set to noindex,nofollow.
 */
export default function SiteEditorPage() {
  const { config, setLocalConfig, refreshConfig } = useSiteConfig();
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [draft, setDraft] = useState<SiteConfig>(config);
  const [tab, setTab] = useState<EditorTab>('brand');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setUnlocking(true);
    try {
      const res = await apiRequest<{ accessToken: string }>('/admin/unlock-editor', {
        method: 'POST',
        body: { password },
        skipAuthRetry: true,
      });
      setAccessToken(res.accessToken);
      setPassword('');
      setUnlocked(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid admin password');
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = () => {
    setAccessToken(null);
    setUnlocked(false);
    setStatusMsg(null);
  };

  const handleSave = async () => {
    setStatusMsg(null);
    setErrorMsg(null);
    const parsed = siteConfigSchema.safeParse(draft);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid field value');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ config: SiteConfig; version: number }>('/admin/site-config', {
        method: 'PATCH',
        body: parsed.data,
      });
      setLocalConfig(res.config);
      await refreshConfig();
      setStatusMsg(`Published live! (Config version v${res.version})`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed — please re-authenticate.');
    } finally {
      setSaving(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#072617] px-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-3xl border border-emerald-500/30 bg-white p-6 shadow-2xl"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-[#0F6B3E]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-slate-900">
            Admin Visual Editor
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Protected by server-side password verification (`ADMIN_PASSWORD` secret). Rate limited against brute-force attacks.
          </p>

          <label className="mt-5 block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Admin Password</span>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0F6B3E] focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          {authError && (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0" /> {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={unlocking}
            className="mt-4 w-full rounded-xl bg-[#0F6B3E] py-3 text-sm font-bold text-white transition hover:bg-[#0D5934] disabled:opacity-60"
          >
            {unlocking ? 'Verifying...' : 'Unlock Editor'}
          </button>
        </form>
      </div>
    );
  }

  const field = (label: string, value: string, onChange: (v: string) => void, type: 'text' | 'color' = 'text') => (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F6B3E]',
          type === 'color' && 'h-10 p-1 cursor-pointer',
        )}
      />
    </label>
  );

  return (
    <div className="min-h-screen bg-[#F6FAF7] pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-emerald-200 bg-white px-4 py-3 shadow-xs">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg font-extrabold text-slate-900">ORO HOME — Live Site Editor</h1>
            <p className="text-xs text-slate-500">Edit A-to-Z copy, colors, stats, promos &amp; footer. Changes publish globally via Neon DB.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/" target="_blank" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Preview Live ↗
            </Link>
            <button type="button" onClick={() => setDraft(DEFAULT_SITE_CONFIG)} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B3E] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D5934] disabled:opacity-60">
              <Save className="h-3.5 w-3.5" /> {saving ? 'Publishing...' : 'Save & Publish'}
            </button>
            <button type="button" onClick={handleLock} className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              <Lock className="h-3.5 w-3.5" /> Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {statusMsg && (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#0F6B3E]">
            <CheckCircle2 className="h-5 w-5" /> {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {([
            ['brand', 'Brand & Colors'],
            ['hero', 'Hero & ORU'],
            ['search', 'Search & Localities'],
            ['stats', 'Stats Strip'],
            ['sections', 'Headings & Why Us'],
            ['promos', 'App & List PG'],
            ['banner', 'Assistance Banner'],
            ['footer', 'Footer'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                tab === key ? 'bg-[#0F6B3E] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          {tab === 'brand' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('Logo Primary Word', draft.brand.primaryWord, (v) => setDraft({ ...draft, brand: { ...draft.brand, primaryWord: v } }))}
              {field('Logo Secondary Word', draft.brand.secondaryWord, (v) => setDraft({ ...draft, brand: { ...draft.brand, secondaryWord: v } }))}
              {field('Tagline', draft.brand.tagline, (v) => setDraft({ ...draft, brand: { ...draft.brand, tagline: v } }))}
              {field('Copyright Text', draft.brand.copyrightText, (v) => setDraft({ ...draft, brand: { ...draft.brand, copyrightText: v } }))}
              {field('Primary Color', draft.brand.primaryColor, (v) => setDraft({ ...draft, brand: { ...draft.brand, primaryColor: v } }), 'color')}
              {field('Accent Color', draft.brand.accentColor, (v) => setDraft({ ...draft, brand: { ...draft.brand, accentColor: v } }), 'color')}
              {field('Footer Background Color', draft.brand.footerBgColor, (v) => setDraft({ ...draft, brand: { ...draft.brand, footerBgColor: v } }), 'color')}
            </div>
          )}

          {tab === 'hero' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('Hero Badge', draft.hero.badge, (v) => setDraft({ ...draft, hero: { ...draft.hero, badge: v } }))}
              {field('Headline Prefix', draft.hero.headlinePrefix, (v) => setDraft({ ...draft, hero: { ...draft.hero, headlinePrefix: v } }))}
              {field('Headline Highlight (Green)', draft.hero.headlineHighlight, (v) => setDraft({ ...draft, hero: { ...draft.hero, headlineHighlight: v } }))}
              {field('Headline Suffix', draft.hero.headlineSuffix, (v) => setDraft({ ...draft, hero: { ...draft.hero, headlineSuffix: v } }))}
              {field('ORU Greeting', draft.hero.mascotGreeting, (v) => setDraft({ ...draft, hero: { ...draft.hero, mascotGreeting: v } }))}
              {field('ORU Subtext', draft.hero.mascotSubtext, (v) => setDraft({ ...draft, hero: { ...draft.hero, mascotSubtext: v } }))}
              <div className="sm:col-span-2">
                {field('Hero Backdrop Image URL (https://)', draft.hero.backdropUrl, (v) => setDraft({ ...draft, hero: { ...draft.hero, backdropUrl: v } }))}
              </div>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">Trust Checkmark Bullets (one per line)</span>
                <textarea
                  rows={3}
                  value={draft.hero.bullets.join('\n')}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, bullets: e.target.value.split('\n').filter(Boolean) } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F6B3E]"
                />
              </label>
            </div>
          )}

          {tab === 'search' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('Location Label', draft.search.locationLabel, (v) => setDraft({ ...draft, search: { ...draft.search, locationLabel: v } }))}
              {field('All Areas Default Option', draft.search.allAreasLabel, (v) => setDraft({ ...draft, search: { ...draft.search, allAreasLabel: v } }))}
              {field('Search Button Text', draft.search.ctaLabel, (v) => setDraft({ ...draft, search: { ...draft.search, ctaLabel: v } }))}
              {field('Popular Searches Label', draft.search.popularLabel, (v) => setDraft({ ...draft, search: { ...draft.search, popularLabel: v } }))}
              <div className="sm:col-span-2">
                {field('Popular Locality Slugs (comma-separated)', draft.search.popularSlugs.join(','), (v) => setDraft({ ...draft, search: { ...draft.search, popularSlugs: v.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) } }))}
              </div>
            </div>
          )}

          {tab === 'stats' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {draft.stats.map((st, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-[#F6FAF7] p-3">
                  {field(`Stat #${idx + 1} Value`, st.value, (v) => {
                    const next = [...draft.stats];
                    next[idx] = { ...st, value: v };
                    setDraft({ ...draft, stats: next });
                  })}
                  {field(`Stat #${idx + 1} Label`, st.label, (v) => {
                    const next = [...draft.stats];
                    next[idx] = { ...st, label: v };
                    setDraft({ ...draft, stats: next });
                  })}
                </div>
              ))}
            </div>
          )}

          {tab === 'sections' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('Categories Heading', draft.sections.categoriesTitle, (v) => setDraft({ ...draft, sections: { ...draft.sections, categoriesTitle: v } }))}
              {field('Featured PGs Heading', draft.sections.featuredTitle, (v) => setDraft({ ...draft, sections: { ...draft.sections, featuredTitle: v } }))}
              {field('Amenities Heading', draft.sections.amenitiesTitle, (v) => setDraft({ ...draft, sections: { ...draft.sections, amenitiesTitle: v } }))}
              {field('Why Choose Heading', draft.sections.whyTitle, (v) => setDraft({ ...draft, sections: { ...draft.sections, whyTitle: v } }))}
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">Why Choose Bullet Points (one per line)</span>
                <textarea
                  rows={5}
                  value={draft.sections.whyPoints.join('\n')}
                  onChange={(e) => setDraft({ ...draft, sections: { ...draft.sections, whyPoints: e.target.value.split('\n').filter(Boolean) } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0F6B3E]"
                />
              </label>
            </div>
          )}

          {tab === 'promos' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('App Card Title', draft.promos.appTitle, (v) => setDraft({ ...draft, promos: { ...draft.promos, appTitle: v } }))}
              {field('App Card Button', draft.promos.appCtaLabel, (v) => setDraft({ ...draft, promos: { ...draft.promos, appCtaLabel: v } }))}
              <div className="sm:col-span-2">
                {field('App Card Description', draft.promos.appDescription, (v) => setDraft({ ...draft, promos: { ...draft.promos, appDescription: v } }))}
              </div>
              {field('List PG Card Title', draft.promos.ownerTitle, (v) => setDraft({ ...draft, promos: { ...draft.promos, ownerTitle: v } }))}
              {field('List PG Button', draft.promos.ownerCtaLabel, (v) => setDraft({ ...draft, promos: { ...draft.promos, ownerCtaLabel: v } }))}
              <div className="sm:col-span-2">
                {field('List PG Description', draft.promos.ownerDescription, (v) => setDraft({ ...draft, promos: { ...draft.promos, ownerDescription: v } }))}
              </div>
              <div className="sm:col-span-2">
                {field('List PG Building Image URL', draft.promos.ownerImageUrl, (v) => setDraft({ ...draft, promos: { ...draft.promos, ownerImageUrl: v } }))}
              </div>
            </div>
          )}

          {tab === 'banner' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('Banner Line 1', draft.assistanceBanner.titleLine1, (v) => setDraft({ ...draft, assistanceBanner: { ...draft.assistanceBanner, titleLine1: v } }))}
              {field('Banner Line 2', draft.assistanceBanner.titleLine2, (v) => setDraft({ ...draft, assistanceBanner: { ...draft.assistanceBanner, titleLine2: v } }))}
              {field('Button Label', draft.assistanceBanner.ctaLabel, (v) => setDraft({ ...draft, assistanceBanner: { ...draft.assistanceBanner, ctaLabel: v } }))}
              {field('Button Link (/path or https://)', draft.assistanceBanner.ctaHref, (v) => setDraft({ ...draft, assistanceBanner: { ...draft.assistanceBanner, ctaHref: v } }))}
            </div>
          )}

          {tab === 'footer' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field('City Notice', draft.footer.cityNotice, (v) => setDraft({ ...draft, footer: { ...draft.footer, cityNotice: v } }))}
              {field('Col 1: Boys', draft.footer.col1Boys, (v) => setDraft({ ...draft, footer: { ...draft.footer, col1Boys: v } }))}
              {field('Col 1: Girls', draft.footer.col1Girls, (v) => setDraft({ ...draft, footer: { ...draft.footer, col1Girls: v } }))}
              {field('Col 1: Unisex', draft.footer.col1Unisex, (v) => setDraft({ ...draft, footer: { ...draft.footer, col1Unisex: v } }))}
              {field('Col 2: Assistance', draft.footer.col2Assist, (v) => setDraft({ ...draft, footer: { ...draft.footer, col2Assist: v } }))}
              {field('Col 2: Owner', draft.footer.col2Owner, (v) => setDraft({ ...draft, footer: { ...draft.footer, col2Owner: v } }))}
              {field('Col 2: Admin', draft.footer.col2Admin, (v) => setDraft({ ...draft, footer: { ...draft.footer, col2Admin: v } }))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
