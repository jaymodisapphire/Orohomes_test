# Changelog — ORO HOME

All notable changes to this project are documented in this file following [Semantic Versioning](https://semver.org/).

## [v0.3.0] — 2026-12-31

### Added
- **Cross-Browser SEO**: Full meta tags (keywords, geo-location `IN-GJ` Ahmedabad, canonical, robots), Open Graph (`en_IN` for WhatsApp/LinkedIn/Facebook), Twitter/X Cards, Apple/Microsoft web-app meta, **JSON-LD structured data** (`Organization` + `WebSite` + `SearchAction`), `sitemap.xml`, updated `robots.txt` (linking sitemap & disallowing `/QA`, `/Edit`, `/admin`, `/owner`), and per-route dynamic `<SeoHead />`.
- **Optional Installable PWA (Android, iOS Safari & Desktop Chrome/Edge)**:
  - Generated crisp app icons: `icon.svg`, `apple-touch-icon.png` (180×180), `icon-192.png`, and `icon-512.png`.
  - Upgraded `manifest.webmanifest` with shortcuts (`Search`, `Wishlist`, `Help`), maskable icons, `display: standalone`, and `en-IN`.
  - Minimal security-first Service Worker (`sw.js`): never caches `/api/*`, network-first for HTML navigations, stale-while-revalidate for static assets/icons.
  - Non-intrusive, **optional** `InstallAppPrompt` banner (native `beforeinstallprompt` + iOS Safari Share → Add to Home Screen guide, dismissible for 7 days, auto-hidden when installed) wired directly to the Home Page **Download Now** button.
- **Responsive UI Polish**: Added `viewport-fit=cover`, safe-area inset padding, `touch-action: manipulation`, and consistent cross-browser text sizing.

---

## [v0.2.1] — 2026-12-30

### Added
- **Gmail SMTPS Workers Adapter (`GmailSmtpWorkersAdapter`)**: Zero-dependency implicit-TLS SMTPS client (`smtp.gmail.com:465` via `cloudflare:sockets`) sending Email OTP Forgot Password messages with sender display name **`Orohomes`**, CRLF header-injection protection, and base64 MIME encoding.
- Added server-only `GMAIL_USER` & `GMAIL_APP_PASSWORD` env bindings (never committed; configure strictly inside Cloudflare Workers encrypted secrets).

---

## [v0.2.0] — 2026-12-30

### Security
- **Removed** `Instant UI Preview Roles` (`User / Owner / Admin`) buttons from `/auth` and `Preview as Student` from `/account` on the live site.
- **Added** server-only `ADMIN_EMAIL` & `ADMIN_PASSWORD` support (Cloudflare Workers encrypted secrets — never exposed in `VITE_*` or frontend bundles) with constant-time comparison (`safeEqualStrings`).
- **Added** `POST /api/v1/admin/unlock-editor` brute-force protected gate (5 req/min) returning a short-lived in-memory Admin JWT for `/Edit`.
- **Added** Email-based **6-digit OTP Forgot Password** (`POST /api/v1/auth/forgot-password/request` & `/verify`) backed by new `password_reset_otps` table (SHA-256 hashed OTP, 10-min expiry, max 5 attempts, single-use, non-enumerating responses, automatic revocation of all active refresh tokens on reset, Resend REST `EmailAdapter`).
- **Added** `robots.txt` disallow rules and `noindex, nofollow` meta tags on unlisted `/QA` and `/Edit` routes.

### Added
- **Unlisted `/QA` Sandbox Clone** (`QaSandboxPage.tsx`): 100% isolated in-memory clone of User, Owner, and Admin flows with single-click sandbox logins (`User`, `Owner`, `Admin`), zero live API calls, zero live DB mutations, and no links anywhere on the public site.
- **Unlisted `/Edit` Live Visual CMS** (`SiteEditorPage.tsx` + `site_config` DB table + `GET /api/v1/site-config` + `PATCH /api/v1/admin/site-config`): Password-protected editor to customize brand words/colors, hero copy/bullets/ORU mascot text, search labels & popular localities, stats strip, section headings & why-choose points, promo cards, ORU assistance banner, and footer links — validated with strict Zod `siteConfigSchema` (hex color + safe URL checks preventing XSS).
- **Database Migration `0001_great_moon_knight.sql`**: Added `password_reset_otps` and `site_config` tables (total: 26 tables on Neon PostgreSQL).
- **Integration Tests**: Added tests for Email OTP Forgot Password reset/session revocation and `/Edit` `ADMIN_PASSWORD` unlock + XSS URL rejection.

### Changed
- **Renamed** `"Co-Living"` display label to **`"Unisex"`** across Header, Footer, Home search card & categories, Search filters, Assistance form, and PG Detail page (keeping `co_living` DB enum backward-compatible with zero destructive migration).
- **Live Site Config**: `Header`, `Footer`, `OroLogo`, and `HomePage` now read live editable copy and brand theme colors from `SiteConfigProvider`.

---

## [v0.1.0] — 2026-12-29

### Added
- Initial production monorepo: `apps/web` (Vite 8.4 + React 19 + Tailwind v4 + React Router v7 + TanStack Query v5), `apps/api` (Hono `/api/v1` + OpenAPI 3.1 + Node/Cloudflare Workers dual runtime), `packages/db` (Drizzle ORM + 24 PostgreSQL tables enforcing `city = 'Ahmedabad'`), `packages/shared` (Zod schemas + integer-paise pricing/payout math + RBAC guards).
- Live deployments: Vercel Free frontend (`https://orohomes-test.vercel.app/`), Cloudflare Workers Free backend (`https://orohomes-test.jaymodisapphire-1a8.workers.dev`), Neon Serverless PostgreSQL (`empty-haze-22676343`).
- Automated tests (unit, PGlite integration, Playwright E2E mobile/desktop), k6 load test, backup/restore runbook, GitHub Actions CI/CD, and stale-chunk auto-recovery (`lazyWithRetry` + `RouteErrorBoundary`).
