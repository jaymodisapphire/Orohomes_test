import { useState } from 'react';
import { Building2, Heart, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, User, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '@/features/auth/use-auth';
import { useSiteConfig } from '@/features/cms/use-site-config';
import { useWishlist } from '@/features/discovery/use-catalog';
import { OroLogo } from '@/components/shared/Brand';
import { cn } from '@/lib/cn';

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user, logout } = useAuth();
  const { ids } = useWishlist();
  const { config } = useSiteConfig();
  const location = useLocation();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-emerald-950/5 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-800 transition hover:bg-emerald-50 hover:text-[#0F6B3E] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <Link to="/" className="flex items-center">
              <OroLogo primaryWord={config.brand.primaryWord} secondaryWord={config.brand.secondaryWord} />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {[
              { to: '/search', label: 'Find PGs' },
              { to: '/search?category=boys', label: 'Boys PG' },
              { to: '/search?category=girls', label: 'Girls PG' },
              { to: '/search?category=co_living', label: 'Unisex' },
              { to: '/assistance', label: 'Free Assistance' },
              { to: '/owner', label: 'List Your PG' },
              { to: '/admin', label: 'Admin' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-emerald-50 hover:text-[#0F6B3E]',
                  location.pathname === item.to ? 'text-[#0F6B3E] font-semibold' : 'text-slate-700',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-[#0F6B3E] sm:inline-flex"
              aria-label="Wishlist"
            >
              <Heart className="h-4.5 w-4.5" />
              {ids.size > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#0F6B3E] px-1 text-[10px] font-bold text-white">
                  {ids.size}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/auth'}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50"
              aria-label={user ? 'My account' : 'Sign in'}
            >
              <User className="h-4.5 w-4.5 text-[#0F6B3E]" />
              <span className="hidden sm:inline">{user ? user.fullName.split(' ')[0] : 'Account'}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          />
          <aside className="relative flex w-76 max-w-[84vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <OroLogo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1 p-3">
              {[
                { to: '/search', icon: Search, label: 'Search Ahmedabad PGs' },
                { to: '/wishlist', icon: Heart, label: `Saved Wishlist (${ids.size})` },
                { to: '/account', icon: User, label: 'My Visits & Bookings' },
                { to: '/owner', icon: Building2, label: 'PG Owner Portal' },
                { to: '/admin', icon: ShieldCheck, label: 'Admin Portal' },
                { to: '/assistance', icon: LayoutDashboard, label: 'Free ORU Assistance' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-[#0F6B3E]"
                >
                  <item.icon className="h-4.5 w-4.5 text-[#0F6B3E]" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="border-t border-slate-100 p-4">
              {user ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="text-xs text-slate-500">{user.roles.join(', ')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      setDrawerOpen(false);
                    }}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setDrawerOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-[#0F6B3E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D5934]"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
