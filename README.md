# ORO HOME — Ahmedabad PG Booking & Management Platform

Production-grade, mobile-first Paying Guest (PG) booking and management platform **exclusively for Ahmedabad, Gujarat, India** (`city = 'Ahmedabad'`, zero multi-city expansion in v1). One versioned `/api/v1` backend serves Web, Owner, and Admin SPAs today and future Android / iOS apps (Flutter or React Native) without rewrites.

## Architecture & Monorepo Layout

| Workspace | Stack | Purpose |
| :--- | :--- | :--- |
| `apps/web` | **Vite 8 (Rolldown)** + React 19 + TS strict + Tailwind CSS v4 + React Router v7 + TanStack Query v5 + React Hook Form + Zod | Mobile-first User Portal (`/`), Search (`/search`), PG Detail (`/pg/:slug`), lazy-loaded Owner (`/owner/*`) & Admin (`/admin/*`) portals |
| `apps/api` | **Hono (TS)** + OpenAPI 3.1 + Argon2id + JWT Bearer + rotating HttpOnly cookies + RBAC | Versioned `/api/v1` API with security headers, CORS, sliding-window 429 rate limits, LRU cache, circuit breaker, queue adapter, correlation IDs & `/metrics` (p95) |
| `packages/db` | **PostgreSQL (Neon)** + Drizzle ORM + SQL DDL & Ahmedabad seed | Normalized schema enforcing `CHECK (city = 'Ahmedabad')`, partial unique `bookings_active_bed_uniq`, immutable `audit_logs`, `idempotency_keys` |
| `packages/shared` | TypeScript + Zod | Shared DTOs, integer-paise pricing/deposit/commission/TDS math, SQL-safe filter builder & RBAC guards |
| `tests/e2e` | Playwright | Mobile (`390×844`) & Desktop (`1440×900`) journeys for User, Owner & Admin portals |
| `tests/load` | k6 | Search p95 latency & cache-hit ratio sanity test |
| `infra/backups` | `backup.sh` / `backup.ps1` + Runbook | Automated compressed `pg_dump` with SHA-256 checksum & restore runbook |

## Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Typecheck all 4 workspaces
npm run typecheck

# 3. Run unit tests (@oro/shared) & real-Postgres integration tests (@oro/api via PGlite)
npm test

# 4. Run frontend dev server (http://localhost:5173)
npm run dev:web

# 5. Build Vite 8 production bundle
npm run build --workspace=@oro/web

# 6. Run API server (requires DATABASE_URL in .env / .env.local)
npm run dev:api
```

## Database (Neon PostgreSQL)
- Project linked locally via `neon init` (`neon.ts` + gitignored `.env.local` / `.neon`).
- Never commit `.env.local`, `.neon`, or any connection string.
- Apply schema & seed:
  ```bash
  npm run db:generate
  npm run db:migrate
  npm run db:seed
  ```

## Security Standards
- **Zero `VITE_` secrets** — server secrets live exclusively in `apps/api/src/config/env.ts`.
- **Argon2id** password hashing + short-lived JWT Bearer + rotating `HttpOnly; Secure; SameSite` refresh cookies with **reuse family revocation**.
- **3-layer Ahmedabad lock:** DB `CHECK (city = 'Ahmedabad')` + FK to `ahmedabad_localities` + Zod/API guard.
- **Atomic bed allocation:** `SELECT ... FOR UPDATE` inside DB transaction + `bookings_active_bed_uniq` partial unique index + `Idempotency-Key` replay protection.
- **Structured JSON logs** with `X-Correlation-Id`, `/healthz`, `/readyz`, and `/metrics` (p50/p95/p99 + cache-hit ratio).

## Verification Suite
- Unit tests: `npm run test:unit`
- Integration tests (real PostgreSQL via PGlite): `npm run test:integration`
- Playwright E2E: `npx playwright test --config tests/e2e/playwright.config.ts`
- k6 Load Sanity: `k6 run tests/load/search-p95.k6.js`
