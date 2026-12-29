# ORO HOME — Ahmedabad PG Booking & Management Platform

> **Verified, Zero-Brokerage Paying Guest (PG) Booking & Operations Platform — Exclusively for Ahmedabad, Gujarat, India (`city = 'Ahmedabad'`).**

One versioned `/api/v1` backend serves the **User**, **PG Owner / Caretaker**, and **Admin** SPAs today and is designed so future **Android & iOS apps (Flutter / React Native)** reuse the exact same authentication, PostgreSQL schema, and business logic with zero rewrites.

---

## Table of Contents

1. [Key Features & Portals](#1-key-features--portals)
2. [Tech Stack](#2-tech-stack)
3. [Architecture Overview](#3-architecture-overview)
4. [Monorepo Structure](#4-monorepo-structure)
5. [Prerequisites & Local Quickstart](#5-prerequisites--local-quickstart)
6. [Environment Variables](#6-environment-variables)
7. [Database Setup (Neon PostgreSQL + Drizzle ORM)](#7-database-setup-neon-postgresql--drizzle-orm)
8. [API Surface (`/api/v1`)](#8-api-surface-apiv1)
9. [Security, Reliability & Scale Standards](#9-security-reliability--scale-standards)
10. [Testing & Quality Verification](#10-testing--quality-verification)
11. [Backup & Restore](#11-backup--restore)
12. [Deployment & CI/CD](#12-deployment--cicd)
13. [Contributing & Roadmap](#13-contributing--roadmap)

---

## 1. Key Features & Portals

### User Portal (`/`, `/search`, `/pg/:slug`, `/wishlist`, `/account`, `/assistance`)
- Mobile-first UI matching the ORO HOME emerald design system (`#0F6B3E` / `#15803D`, crisp white cards, mint accents, inline SVG ORU mascot).
- Unified Search Card locked to **Ahmedabad** with locality dropdown (16 seeded localities), budget brackets, gender policy (`Boys` / `Girls` / `Co-Living`), and sharing type (`Single` / `Double` / `Triple` / `Dorm`).
- Popular locality chips (`Navrangpura`, `Vastrapur`, `Satellite`, `Gota`, `Thaltej`, `Prahlad Nagar`, `SG Highway`, `Bopal`), 300ms debounced search, skeleton loaders, empty states, and **optimistic wishlist toggle**.
- PG detail page with **bed-level selection**, live integer-paise move-in quote (`calculateBookingQuote`), idempotent bed reservation, weekly Gujarati food menu, house rules, nearby Ahmedabad landmarks, and free **Book Visit** scheduling.
- **Let ORU Find One For You** free assistance lead form (`react-hook-form` + `zod`).

### PG Owner & Caretaker Portal (`/owner/*` — Lazy Code-Split)
- KPI dashboard (Active Properties, Available Beds, Occupied/Held, Net Monthly Payout).
- Live **bed occupancy toggle** (`Available` → `Occupied` → `Reserved` → `Maintenance`) and **Add Bed** workflow.
- Visit approvals queue (`Approve` / `Decline`), payout ledger breakdown (Gross − Commission − TDS = Net in integer paise), and Ahmedabad-only PG onboarding form.
- Scoped **Caretaker RBAC**: caretakers can act only on assigned properties and granted permission flags (`can_approve_visits`, `can_toggle_occupancy`, `can_checkin`, `can_update_mess_menu`).

### Admin Governance Portal (`/admin/*` — Lazy Code-Split)
- PG verification workflow (`Verified PG` / `Reject` badges) and featured placement toggles.
- Live **immutable audit log feed** capturing every sensitive mutation with correlation ID, actor, role, entity, before/after state, and IP.
- Ready schema & endpoints for owner KYC, payouts reconciliation, disputes/refunds, assistance leads, CMS banners, and RBAC.

---

## 2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend SPAs** | **Vite 8.4 (Rolldown)** · React 19 · TypeScript (strict) · Tailwind CSS v4 (`@tailwindcss/vite`) · Lucide Icons |
| **Routing & State** | React Router v7 (lazy code-split per portal) · TanStack Query v5 (caching, optimistic UI) · React Hook Form + Zod |
| **Backend API** | **Hono (TypeScript)** · OpenAPI 3.1 JSON (`/api/v1/openapi.json`) · Argon2id (`@node-rs/argon2`) · JWT (`jose`) |
| **Database & ORM** | **PostgreSQL (Neon Serverless)** · Drizzle ORM · `postgres.js` (pooled runtime + direct unpooled migrations) |
| **Testing** | Vitest (unit + real-PG integration via `@electric-sql/pglite`) · Playwright E2E (Mobile & Desktop Chrome) · k6 load test |
| **Hosting / CI** | Vercel (SPA rewrites, immutable asset caching, security headers) · GitHub Actions CI + scheduled `pg_dump` backup |

---

## 3. Architecture Overview

```text
  Web User / Owner / Admin SPAs (Vite 8)    Future Flutter / React Native Apps
                 │                                        │
                 └──────────────────┬─────────────────────┘
                                    ▼
                    Hono API Server (/api/v1)
       ┌──────────────────────────────────────────────────────┐
       │ Correlation ID · Security Headers · CORS · 1MB Limit │
       │ Timeout (15s) · Sliding-Window 429 Rate Limiter      │
       │ JWT Bearer + Rotating HttpOnly Cookie (Reuse Guard)  │
       │ RBAC & Caretaker Scope · Idempotency-Key Interceptor │
       │ Cache · Queue · Circuit Breaker · Metrics (p95)      │
       └────────────────────────────┬─────────────────────────┘
                                    ▼
            PostgreSQL (Neon — Pooled Runtime / Direct DDL)
       ┌──────────────────────────────────────────────────────┐
       │ 24 Normalized Tables · CHECK (city = 'Ahmedabad')    │
       │ SELECT ... FOR UPDATE + bookings_active_bed_uniq     │
       │ Integer Paise Math · Append-Only audit_logs          │
       └──────────────────────────────────────────────────────┘
```

### Core Architectural Guarantees
- **3-Layer Ahmedabad Lock:** Enforced simultaneously by (1) Zod schemas (`city = 'Ahmedabad'`, pincode `380xxx–382xxx`), (2) API locality check, and (3) PostgreSQL `CHECK (city = 'Ahmedabad')` + FK to `ahmedabad_localities`.
- **Zero Floating-Point Currency Drift:** All rents, deposits, discounts, commissions, TDS, and payouts are stored and computed in **integer paise** (`₹1 = 100 paise`).
- **Double-Booking Prevention:** Atomic PostgreSQL transaction using `SELECT ... FOR UPDATE` on `beds`, optimistic `version` increment, partial unique index `bookings_active_bed_uniq`, and `Idempotency-Key` replay protection.
- **Zero-CLS Media:** Fixed `aspect-[16/10]` containers, lazy loading, width/height metadata, and graceful emerald-gradient fallbacks on image error.
- **Free-Tier Adapter Pattern:** Plug-in interfaces for `CacheAdapter` (LRU → Upstash Redis), `RateLimitAdapter`, `QueueAdapter` (in-process → Upstash QStash/BullMQ), `OtpAdapter` (stub → MSG91/Twilio/Firebase), and `CircuitBreaker`.

---

## 4. Monorepo Structure

```text
oro-home/
├── .github/workflows/
│   ├── ci.yml                     # Typecheck, unit, integration, Vite 8 build, smoke gate
│   └── db-backup.yml              # Daily compressed pg_dump + SHA-256 artifact (14d retention)
├── apps/
│   ├── web/                       # Vite 8 + React 19 + Tailwind v4 SPA (User / Owner / Admin)
│   │   ├── public/manifest.webmanifest
│   │   ├── src/app/               # main.tsx, query-client.ts, router.tsx (lazy routes)
│   │   ├── src/components/        # layout/ (Header, Footer), shared/ (Brand, PgCard, Modals)
│   │   ├── src/features/          # discovery/, pg-detail/, account/, auth/, owner/, admin/
│   │   ├── src/lib/               # api-client.ts, debounce.ts, env.ts, mock-catalog.ts
│   │   ├── vercel.json            # SPA rewrites, immutable cache & security headers
│   │   └── vite.config.ts         # Rolldown bundler + manual vendor chunks
│   └── api/                       # Hono /api/v1 backend
│       ├── src/adapters/          # cache, rate-limit, queue, circuit-breaker, metrics, otp, telemetry
│       ├── src/config/env.ts      # Server-only Zod env schema
│       ├── src/lib/               # crypto (Argon2id + JWT), errors, audit
│       ├── src/middleware/        # correlation-id, security, rate-limit, auth/RBAC
│       ├── src/modules/           # health, auth, pgs, bookings, owner, admin, user-actions, openapi
│       └── tests/integration/     # api.test.ts (real PostgreSQL via PGlite)
├── packages/
│   ├── db/                        # Drizzle ORM schema (24 tables), migrations, seed & verify scripts
│   │   ├── migrations/            # Versioned SQL migrations (0000_skinny_spacker_dave.sql)
│   │   └── src/                   # schema/, seed/, bootstrap-sql.ts, migrate.ts, verify.ts
│   └── shared/                    # Shared DTOs, Zod schemas & pure domain logic
│       ├── src/                   # constants/, domain/ (pricing, filters, rbac), schemas/
│       └── tests/unit/            # Vitest unit tests (19 tests)
├── tests/
│   ├── e2e/                       # Playwright config + User, Owner & Admin specs (8 tests)
│   └── load/                      # k6 search p95 & cache-hit load test
├── infra/backups/                 # backup.sh, backup.ps1, RESTORE_RUNBOOK.md
├── docker-compose.yml             # Optional local PostgreSQL 16
├── neon.ts                        # Neon project configuration
├── tsconfig.base.json             # Strict TypeScript baseline
└── .env.example                   # Documented env vars (server vs VITE_ clearly separated)
```

---

## 5. Prerequisites & Local Quickstart

- **Node.js:** `>= 22.0.0` (tested on `v26.13.1`)
- **npm:** `>= 10.0.0` (npm workspaces; no pnpm/yarn required)
- **Database:** Linked **Neon PostgreSQL** project (or optional local Postgres via `docker compose up -d`)

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy environment template (never commit .env or .env.local!)
cp .env.example .env.local

# 3. Typecheck all 4 workspaces
npm run typecheck

# 4. Run frontend dev server (http://localhost:5173)
npm run dev:web

# 5. Run API server (http://localhost:4000) — requires DATABASE_URL in .env.local
node --env-file=.env.local --import tsx apps/api/src/index.ts

# 6. Build Vite 8 production SPA
npm run build --workspace=@oro/web
```

> **Offline Preview Mode:** If the API server is not running locally, the frontend gracefully falls back to a curated Ahmedabad PG catalog (including **Urban Stay PG** and **Sunrise Boys PG**) and persists wishlist/visit previews in `localStorage` so UI development and demos work immediately.

---

## 6. Environment Variables

See [.env.example](.env.example) for the complete template.

> **Security Rule:** Server secrets (`DATABASE_URL*`, `JWT_ACCESS_SECRET`, `R2_*`, `RAZORPAY_*`) must **never** be prefixed with `VITE_`.

### Server-Only (`@oro/api` & `@oro/db`)
| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | Pooled PostgreSQL connection string for runtime queries (Neon `-pooler`) |
| `DATABASE_URL_UNPOOLED` | Direct non-pooled connection string for Drizzle migrations & `pg_dump` |
| `JWT_ACCESS_SECRET` | Random secret (`>= 32` chars) for HS256 JWT access tokens (prod rejects dev default) |
| `JWT_ACCESS_TTL_SECONDS` | Access token TTL (default `900` = 15 min) |
| `REFRESH_TOKEN_TTL_DAYS` | Rotating refresh token TTL (default `30` days) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed web origins |
| `ARGON2_MEMORY_KIB` / `TIME_COST` | OWASP Argon2id cost parameters (default `65536` KiB, `3` iterations) |
| `RATE_LIMIT_*_PER_MIN` | Global (`120`), Auth (`15`), and Search (`60`) per-minute limits |
| `UPSTASH_REDIS_REST_*` | Optional Redis adapter credentials (falls back to bounded in-memory LRU) |
| `RAZORPAY_*` / `R2_*` / `OTP_PROVIDER` | Optional payment, storage, and SMS OTP adapters |

### Public-Only (`@oro/web`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_BASE_URL` | API v1 base URL (default `/api/v1` via Vite dev proxy, or deployed API URL) |
| `VITE_APP_NAME` | Brand display name (`ORO HOME`) |
| `VITE_LOCKED_CITY` | Locked city invariant (`Ahmedabad`) |

---

## 7. Database Setup (Neon PostgreSQL + Drizzle ORM)

The repository is configured for **Neon Serverless PostgreSQL** with `neon.ts` and versioned SQL migrations in `packages/db/migrations/`.

### Common Database Commands
```bash
# Generate a new SQL migration from Drizzle schema changes
npm run db:generate

# Apply pending migrations using Neon's DIRECT (unpooled) connection
cd packages/db
node --env-file=../../.env.local --import tsx src/migrate.ts

# Seed Ahmedabad localities, amenities, roles, accounts, PGs, rooms, beds & banners (idempotent)
node --env-file=../../.env.local --import tsx src/seed/index.ts

# Verify all 24 tables, exact row counts & zero non-Ahmedabad rows
node --env-file=../../.env.local --import tsx src/verify.ts
```

### Seeded Schema Overview (24 Tables)
- **Identity & RBAC:** `roles` (5), `users` (7), `user_roles` (7), `refresh_tokens`, `owner_profiles` (2), `pg_caretakers` (1)
- **Ahmedabad Catalog:** `ahmedabad_localities` (16), `amenities` (12), `pg_properties` (9), `pg_images` (9), `pg_amenities` (62), `room_types` (16), `beds` (72)
- **Transactions:** `wishlists`, `visits`, `bookings`, `payments`, `payouts`, `disputes`
- **Operations & Governance:** `reviews`, `assistance_tickets`, `cms_banners` (2), `audit_logs`, `idempotency_keys`

### Seeded Dev Accounts (override password with `SEED_DEFAULT_PASSWORD`)
| Role | Email |
| :--- | :--- |
| `super_admin` | `admin@orohome.in` |
| `admin` | `ops@orohome.in` |
| `owner` | `owner1@orohome.in`, `owner2@orohome.in` |
| `caretaker` | `caretaker1@orohome.in` *(scoped to Urban Stay PG)* |
| `user` | `student1@orohome.in`, `student2@orohome.in` |

> **Safety:** `src/seed/index.ts` refuses to run when `NODE_ENV=production` unless `ALLOW_PROD_SEED=true` is explicitly set.

---

## 8. API Surface (`/api/v1`)

Machine-readable OpenAPI 3.1 spec is served at **`GET /api/v1/openapi.json`**.

| Group | Method & Path | Auth / Scope | Description |
| :--- | :--- | :--- | :--- |
| **Health / Ops** | `GET /healthz`, `GET /readyz`, `GET /metrics` | Public | Liveness, DB readiness, rolling `p50`/`p95`/`p99` latency & cache-hit ratio |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/otp/request` | Public / Auth | Argon2id hashing, Bearer JWT + rotating `HttpOnly` refresh cookie (`platform: 'web'` / `'ios'` / `'android'`), reuse family revocation, OTP stub |
| **Discovery** | `GET /localities`, `GET /amenities`, `GET /cms/banners`, `GET /pgs`, `GET /pgs/:slugOrId` | Public | Cached facets & search, cursor pagination, zero-N+1 batch loading, Ahmedabad-locked |
| **User Actions** | `GET/POST/DELETE /wishlist/:pgId`, `GET /visits/me`, `POST /visits`, `POST /assistance-tickets` | Auth (`assistance` allows guests) | Optimistic wishlist sync, visit booking, ORU lead capture |
| **Bookings** | `GET /bookings/me`, `POST /bookings` | Auth + `Idempotency-Key` | Atomic bed lock (`FOR UPDATE`), quote snapshot, replay-safe idempotency |
| **Owner / Caretaker** | `GET/POST /owner/pgs`, `POST /owner/pgs/:id/rooms`, `POST /owner/pgs/:id/beds`, `PATCH /owner/beds/:bedId`, `GET /owner/pgs/:id/visits`, `PATCH /owner/visits/:id` | `owner` / scoped `caretaker` | Property onboarding, room/bed inventory, live occupancy toggle, visit approval |
| **Admin** | `GET /admin/pgs`, `PATCH /admin/pgs/:id/verify`, `PATCH /admin/pgs/:id/feature`, `GET /admin/audit-logs` | `admin` / `super_admin` | Verification workflow, featured ranking, immutable audit log viewer |

---

## 9. Security, Reliability & Scale Standards

- **Password Security:** Argon2id (`memoryCost: 65536 KiB`, `timeCost: 3`, `parallelism: 1`).
- **Token Security:** Short-lived JWT access tokens + opaque CSPRNG refresh tokens stored as SHA-256 hashes. Replaying any rotated refresh token immediately revokes the entire token `family_id`.
- **RBAC Enforcement:** Role hierarchy (`user` < `caretaker` < `owner` < `admin` < `super_admin`), ownership checks, and per-PG caretaker permission flags.
- **HTTP Hardening:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `HSTS`, `Permissions-Policy`, strict CORS allowlist, 1 MB JSON body limit, 15s request timeout, and `429` rate limiting with `Retry-After`.
- **SQLi / XSS Safety:** Parameterized Drizzle queries, LIKE wildcard escaping, strict Zod schemas, and safe error envelopes (zero stack traces leaked in production).
- **Observability:** Structured JSON logs with `X-Correlation-Id`, `X-Response-Time-Ms`, `X-Cache` (`HIT`/`MISS`), rolling `p50`/`p95`/`p99` metrics, and OpenTelemetry `startSpan` hook points.

---

## 10. Testing & Quality Verification

All **36 automated tests** are green locally:

| Suite | Command | Coverage | Status |
| :--- | :--- | :--- | :--- |
| **Typecheck** | `npm run typecheck` | Strict TS across `@oro/shared`, `@oro/db`, `@oro/api`, `@oro/web` | 0 errors |
| **Unit Tests** | `npm run test:unit` | Integer-paise pricing/deposit/pro-rata/payout math, filter builder, RBAC guards, Zod Ahmedabad schemas | **19 / 19 passed** |
| **Integration Tests** | `npm run test:integration` | Real PostgreSQL via PGlite: security headers, Argon2id + token rotation & replay revocation, API + DB `city='Ahmedabad'` CHECK, search cache & SQLi, `403` RBAC/caretaker scoping, concurrent bed-booking race (`[201, 409]`), idempotency replay & mismatch `409`, admin verify + audit log, `429` rate limit, `/metrics` | **9 / 9 passed** |
| **E2E Tests** | `npx playwright test --config tests/e2e/playwright.config.ts` | Mobile (`390×844`) & Desktop (`1440×900`): User search (`Navrangpura`) → optimistic wishlist → Book Visit & empty state; Owner add bed → toggle occupancy → approve visit; Admin verify PG → audit log | **8 / 8 passed** |
| **Load / Perf Sanity** | `k6 run -e API_BASE_URL=http://localhost:4000/api/v1 tests/load/search-p95.k6.js` | Thresholds: `p(95) < 250ms` search latency, `> 70%` cache-hit ratio, `< 1%` error rate | Ready |

> **First-time Playwright setup:** run `npx playwright install chromium`.

---

## 11. Backup & Restore

- **Linux / CI:** [infra/backups/backup.sh](infra/backups/backup.sh) — runs compressed custom-format `pg_dump`, writes SHA-256 checksum sidecar (`.sha256`), and enforces 14-day retention.
- **Windows PowerShell:** [infra/backups/backup.ps1](infra/backups/backup.ps1)
- **Full Restore Procedure & Post-Restore Smoke Checks:** [infra/backups/RESTORE_RUNBOOK.md](infra/backups/RESTORE_RUNBOOK.md)
- **Scheduled Automation:** [.github/workflows/db-backup.yml](.github/workflows/db-backup.yml) runs daily at **02:00 IST** (`20:30 UTC`) when `DATABASE_URL_UNPOOLED` is set as a GitHub secret.

---

## 12. Deployment & CI/CD

### Frontend (`apps/web` → Vercel Free Tier)
- Root directory: `apps/web`
- Build command: `npm run build`
- Output directory: `dist`
- Env var: `VITE_API_BASE_URL=https://<your-api-domain>/api/v1`
- SPA rewrites, immutable asset caching, and security headers are pre-configured in [apps/web/vercel.json](apps/web/vercel.json).

### Backend (`apps/api` → Cloudflare Workers Free)
- Entrypoint: [apps/api/src/worker.ts](apps/api/src/worker.ts) (`@neondatabase/serverless` WebSocket `Pool` + `drizzle-orm/neon-serverless` so interactive `db.transaction()` and `SELECT ... FOR UPDATE` bed locks run natively on Workers).
- Password hashing is runtime-portable: **Argon2id** on Node.js ([argon2-node.ts](apps/api/src/lib/argon2-node.ts)) and **Web Crypto PBKDF2-SHA256 (100k iterations)** on Cloudflare Workers ([crypto.ts](apps/api/src/lib/crypto.ts)).
- Config: [apps/api/wrangler.toml](apps/api/wrangler.toml) (`compatibility_flags = ["nodejs_compat"]`).

### GitHub-Managed Auto-Deployments (Zero Local CLI Required)
Every push to `main` automatically deploys via GitHub Actions once you add these secrets in **GitHub → Settings → Secrets and variables → Actions**:

| Secret / Variable | Used By | Purpose |
| :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | `deploy-cloudflare-workers.yml` | Cloudflare API token with *Edit Cloudflare Workers* permission |
| `CLOUDFLARE_ACCOUNT_ID` | `deploy-cloudflare-workers.yml` | Your Cloudflare Account ID |
| `DATABASE_URL` | `deploy-cloudflare-workers.yml` | Pooled Neon PostgreSQL connection string (`-pooler`) |
| `JWT_ACCESS_SECRET` | `deploy-cloudflare-workers.yml` | Random secret (`>= 32` chars) for HS256 JWT tokens |
| `CORS_ALLOWED_ORIGINS` | `deploy-cloudflare-workers.yml` | Your live Vercel URL (e.g., `https://oro-home.vercel.app`) |
| `PROD_API_HEALTH_URL` | `ci.yml` & Worker workflow | `https://oro-home-api.<subdomain>.workers.dev/healthz` |
| `VERCEL_TOKEN` | `deploy-vercel.yml` | Vercel Personal Access Token |
| `VERCEL_ORG_ID` | `deploy-vercel.yml` | Vercel Team / Org ID |
| `VERCEL_PROJECT_ID` | `deploy-vercel.yml` | Vercel Project ID (Root dir: `apps/web`) |
| `VITE_API_BASE_URL` *(repo variable)* | `deploy-vercel.yml` | `https://oro-home-api.<subdomain>.workers.dev/api/v1` |

> **Note:** Until those secrets are configured, both deploy workflows exit cleanly with a `::notice::` message so CI stays green.

### GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml))
1. `quality-gate`: `npm install` → strict `typecheck` → `test:unit` → `test:integration` → Vite 8 `build`.
2. `deploy-safety-gate`: on `main`, probes `PROD_API_HEALTH_URL` and confirms `"city":"Ahmedabad"` before promotion.

---

## 13. Contributing & Roadmap

1. Branch from `main` (never commit `.env`, `.env.local`, `.neon`, or `*.dump` files).
2. Make sure `npm run typecheck`, `npm test`, and `npm run build --workspace=@oro/web` pass before opening a PR.
3. For schema changes, edit `packages/db/src/schema/*`, run `npm run db:generate`, test on a Neon branch first (`neon checkout dev --create`), then promote.

**Planned Next Milestones**
- Flutter / React Native mobile apps consuming `/api/v1` + shared DTO codegen from `packages/shared`.
- Live Razorpay UPI checkout + webhook signature verification via `PaymentGatewayAdapter`.
- Cloudflare R2 / Supabase Storage signed URL uploads for KYC, agreements, and WebP/AVIF PG galleries.
- SMS OTP login via `OtpAdapter` (MSG91 / Twilio / Firebase Auth).
- Upstash Redis drop-in replacement for distributed rate limiting, caching, and QStash queues.

---

© 2026 **ORO HOME** — *Your Home. Our Responsibility.* · Exclusively for Ahmedabad, Gujarat.
