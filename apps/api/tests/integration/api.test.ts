import { PGlite } from '@electric-sql/pglite';
import * as schema from '@oro/db/schema';
import { DEV_SEED_PASSWORD, seedDatabase } from '../../../../packages/db/src/seed/runner.ts';
import { ORO_HOME_SCHEMA_SQL } from '@oro/db';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { InMemoryCacheAdapter } from '../../src/adapters/cache.ts';
import { StubOtpAdapter } from '../../src/adapters/otp.ts';
import { InMemoryRateLimitAdapter } from '../../src/adapters/rate-limit.ts';
import { createStructuredLogger } from '../../src/adapters/telemetry.ts';
import { createApp } from '../../src/app.ts';
import { loadApiEnv } from '../../src/config/env.ts';
import { argon2PasswordHasher } from '../../src/lib/argon2-node.ts';
import { setPasswordHasher } from '../../src/lib/crypto.ts';

setPasswordHasher(argon2PasswordHasher);

let pglite: PGlite;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
let app: ReturnType<typeof createApp>;
let rateLimiter: InMemoryRateLimitAdapter;
let cache: InMemoryCacheAdapter;
let capturedOtp = '';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readJson(res: Response): Promise<any> {
  return res.json();
}

async function loginAs(email: string, platform: 'web' | 'android' = 'android') {
  const res = await app.request('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: DEV_SEED_PASSWORD, platform }),
  });
  const json = await readJson(res);
  return { res, json };
}

beforeAll(async () => {
  pglite = new PGlite();
  await pglite.exec(ORO_HOME_SCHEMA_SQL);
  db = drizzle(pglite, { schema });
  await seedDatabase(db);

  cache = new InMemoryCacheAdapter(500);
  rateLimiter = new InMemoryRateLimitAdapter();

  const env = loadApiEnv({
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: 'test_secret_oro_home_super_secure_key_min_32_chars',
    ARGON2_MEMORY_KIB: '16384',
    ARGON2_TIME_COST: '2',
    ADMIN_EMAIL: 'envadmin@orohome.in',
    ADMIN_PASSWORD: 'EnvAdminStrongPassword!99',
    RATE_LIMIT_GLOBAL_PER_MIN: '500',
    RATE_LIMIT_AUTH_PER_MIN: '40',
    RATE_LIMIT_SEARCH_PER_MIN: '100',
  });

  app = createApp({
    db,
    env,
    cache,
    rateLimiter,
    otp: new StubOtpAdapter(),
    email: {
      async send(msg) {
        const m = msg.text.match(/\b(\d{6})\b/);
        if (m?.[1]) capturedOtp = m[1];
        return { sent: true, provider: 'test_capture' };
      },
    },
    logger: createStructuredLogger('oro-home-api-test', true),
  });
});

beforeEach(() => {
  rateLimiter.reset();
});

afterAll(async () => {
  await pglite.close();
});

describe('ORO HOME API v1 integration tests (real PostgreSQL via PGlite)', () => {
  it('serves healthz and sets security headers + correlation ID', async () => {
    const res = await app.request('/healthz');
    expect(res.status).toBe(200);
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-correlation-id')).toBeTruthy();
    const json = await readJson(res);
    expect(json.city).toBe('Ahmedabad');
  });

  it('registers with Argon2id, enforces uniqueness, rotates refresh tokens & detects replay', async () => {
    const reg = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Karan Desai',
        email: 'karan.test@orohome.in',
        phone: '9898012345',
        password: 'StrongPassword99',
        accountType: 'user',
        platform: 'android',
      }),
    });
    expect(reg.status).toBe(201);
    const regJson = await readJson(reg);
    expect(regJson.data.accessToken).toBeTruthy();
    expect(regJson.data.refreshToken).toBeTruthy();

    // Password stored as Argon2id hash, never plaintext
    const [storedUser] = await db
      .select({ passwordHash: schema.users.passwordHash })
      .from(schema.users)
      .where(eq(schema.users.email, 'karan.test@orohome.in'))
      .limit(1);
    expect(storedUser.passwordHash).toMatch(/^\$argon2id\$/);

    // Duplicate email rejected
    const dup = await app.request('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Karan Clone',
        email: 'karan.test@orohome.in',
        phone: '9898012346',
        password: 'StrongPassword99',
      }),
    });
    expect(dup.status).toBe(409);

    // Rotate refresh token
    const oldRefresh = regJson.data.refreshToken;
    const rot = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh, platform: 'android' }),
    });
    expect(rot.status).toBe(200);
    const rotJson = await readJson(rot);
    expect(rotJson.data.refreshToken).not.toBe(oldRefresh);

    // Replaying the old rotated token triggers TOKEN_REUSED & revokes the whole family
    const replay = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh, platform: 'android' }),
    });
    expect(replay.status).toBe(401);
    const replayJson = await readJson(replay);
    expect(replayJson.error.code).toBe('TOKEN_REUSED');

    // Even the newer token in that family is now revoked
    const afterRevoke = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: rotJson.data.refreshToken, platform: 'android' }),
    });
    expect(afterRevoke.status).toBe(401);
  });

  it('enforces Ahmedabad-only at BOTH API layer and PostgreSQL CHECK constraint', async () => {
    const apiRes = await app.request('/api/v1/pgs?city=Mumbai');
    expect(apiRes.status).toBe(400);

    const [owner] = await db.select().from(schema.ownerProfiles).limit(1);
    const [loc] = await db.select().from(schema.ahmedabadLocalities).limit(1);

    await expect(
      pglite.query(
        `INSERT INTO pg_properties (owner_id, locality_id, city, name, slug, description, address_line, pincode, gender_policy)
         VALUES ($1, $2, 'Surat', 'Bad PG', 'bad-pg-surat', 'Should fail DB check', 'Ring Road', '395002', 'boys')`,
        [owner.id, loc.id],
      ),
    ).rejects.toThrow();
  });

  it('caches search results, filters Navrangpura, and neutralizes SQLi payloads', async () => {
    await cache.delByPrefix('pgs:search:');

    const first = await app.request('/api/v1/pgs?locality=navrangpura');
    expect(first.status).toBe(200);
    expect(first.headers.get('x-cache')).toBe('MISS');
    const firstJson = await readJson(first);
    expect(firstJson.data.some((p: { name: string }) => p.name === 'Urban Stay PG')).toBe(true);
    expect(firstJson.data.every((p: { city: string }) => p.city === 'Ahmedabad')).toBe(true);

    const second = await app.request('/api/v1/pgs?locality=navrangpura');
    expect(second.headers.get('x-cache')).toBe('HIT');

    // SQLi attempt in search query returns safe empty or literal result, never 500 or dump
    const sqli = await app.request(`/api/v1/pgs?q=${encodeURIComponent("' OR 1=1; DROP TABLE users;--")}`);
    expect(sqli.status).toBe(200);
    const sqliJson = await readJson(sqli);
    expect(sqliJson.data.length).toBe(0);
  });

  it('enforces strict RBAC (403 checks across user, caretaker, owner & admin)', async () => {
    const student = await loginAs('student1@orohome.in');
    const studentToken = student.json.data.accessToken;

    // Student cannot access admin or owner endpoints
    const adminAttempt = await app.request('/api/v1/admin/pgs', {
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(adminAttempt.status).toBe(403);

    const ownerAttempt = await app.request('/api/v1/owner/pgs', {
      headers: { authorization: `Bearer ${studentToken}` },
    });
    expect(ownerAttempt.status).toBe(403);

    // Caretaker1 is assigned to Urban Stay PG, NOT Sunrise Boys PG
    const caretaker = await loginAs('caretaker1@orohome.in');
    const caretakerToken = caretaker.json.data.accessToken;

    const [urbanPg] = await db
      .select()
      .from(schema.pgProperties)
      .where(eq(schema.pgProperties.slug, 'urban-stay-pg-navrangpura'))
      .limit(1);
    const [sunrisePg] = await db
      .select()
      .from(schema.pgProperties)
      .where(eq(schema.pgProperties.slug, 'sunrise-boys-pg-thaltej'))
      .limit(1);

    const allowedVisits = await app.request(`/api/v1/owner/pgs/${urbanPg.id}/visits`, {
      headers: { authorization: `Bearer ${caretakerToken}` },
    });
    expect(allowedVisits.status).toBe(200);

    const deniedVisits = await app.request(`/api/v1/owner/pgs/${sunrisePg.id}/visits`, {
      headers: { authorization: `Bearer ${caretakerToken}` },
    });
    expect(deniedVisits.status).toBe(403);
  });

  it('allows only 1 winner for concurrent bed booking & supports idempotency replay', async () => {
    const s1 = await loginAs('student1@orohome.in');
    const s2 = await loginAs('student2@orohome.in');
    const t1 = s1.json.data.accessToken;
    const t2 = s2.json.data.accessToken;

    const [availableBed] = await db
      .select()
      .from(schema.beds)
      .where(eq(schema.beds.status, 'available'))
      .limit(1);

    const [res1, res2] = await Promise.all([
      app.request('/api/v1/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${t1}`,
          'idempotency-key': 'race-key-student-1',
        },
        body: JSON.stringify({ bedId: availableBed.id, checkInDate: '2027-01-01' }),
      }),
      app.request('/api/v1/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${t2}`,
          'idempotency-key': 'race-key-student-2',
        },
        body: JSON.stringify({ bedId: availableBed.id, checkInDate: '2027-01-01' }),
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winnerToken = res1.status === 201 ? t1 : t2;
    const winnerKey = res1.status === 201 ? 'race-key-student-1' : 'race-key-student-2';
    const winnerBody = res1.status === 201 ? await readJson(res1) : await readJson(res2);

    // Idempotent replay with exact same payload returns cached 201
    const replay = await app.request('/api/v1/bookings', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${winnerToken}`,
        'idempotency-key': winnerKey,
      },
      body: JSON.stringify({ bedId: availableBed.id, checkInDate: '2027-01-01' }),
    });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('x-idempotent-replay')).toBe('true');
    const replayJson = await readJson(replay);
    expect(replayJson.data.booking.id).toBe(winnerBody.data.booking.id);

    // Same idempotency key with DIFFERENT payload -> 409
    const mismatch = await app.request('/api/v1/bookings', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${winnerToken}`,
        'idempotency-key': winnerKey,
      },
      body: JSON.stringify({ bedId: availableBed.id, checkInDate: '2027-02-01' }),
    });
    expect(mismatch.status).toBe(409);
  });

  it('verifies a pending PG as admin and records an immutable audit log entry', async () => {
    const admin = await loginAs('ops@orohome.in');
    const adminToken = admin.json.data.accessToken;

    const [pendingPg] = await db
      .select()
      .from(schema.pgProperties)
      .where(eq(schema.pgProperties.slug, 'bodakdev-luxe-suites'))
      .limit(1);
    expect(pendingPg.verificationStatus).toBe('pending');

    const verifyRes = await app.request(`/api/v1/admin/pgs/${pendingPg.id}/verify`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        verificationStatus: 'verified',
        badge: 'premium',
        note: 'Physical inspection passed in Bodakdev',
      }),
    });
    expect(verifyRes.status).toBe(200);

    const auditRes = await app.request('/api/v1/admin/audit-logs', {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(auditRes.status).toBe(200);
    const auditJson = await readJson(auditRes);
    expect(
      auditJson.data.some(
        (l: { action: string; entityId: string }) =>
          l.action === 'pg.verification_updated' && l.entityId === pendingPg.id,
      ),
    ).toBe(true);
  });

  it('enforces 429 rate limiting on auth bucket', async () => {
    // Test env sets RATE_LIMIT_AUTH_PER_MIN=40; push past limit to assert 429 + Retry-After
    let hit429 = false;
    let retryAfter: string | null = null;

    for (let i = 0; i < 45; i++) {
      const res = await app.request('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
        body: JSON.stringify({ phone: '9825000099' }),
      });
      if (res.status === 429) {
        hit429 = true;
        retryAfter = res.headers.get('retry-after');
        break;
      }
    }

    expect(hit429).toBe(true);
    expect(retryAfter).toBeTruthy();
  });

  it('exposes /metrics with p95 latency and cache hit ratio', async () => {
    const res = await app.request('/metrics');
    expect(res.status).toBe(200);
    const json = await readJson(res);
    expect(json.ok).toBe(true);
    expect(json.data.totalRequests).toBeGreaterThan(0);
    expect(typeof json.data.latencyMs.p95).toBe('number');
    expect(json.data.cacheHits).toBeGreaterThanOrEqual(1);
  });

  it('supports email OTP forgot-password reset and revokes old sessions', async () => {
    capturedOtp = '';
    const loginBefore = await loginAs('student1@orohome.in');
    const oldRefresh = loginBefore.json.data.refreshToken;

    const reqOtp = await app.request('/api/v1/auth/forgot-password/request', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student1@orohome.in' }),
    });
    expect(reqOtp.status).toBe(200);
    expect(capturedOtp).toMatch(/^\d{6}$/);

    // Wrong OTP rejected
    const badOtp = await app.request('/api/v1/auth/forgot-password/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student1@orohome.in', otp: '000000', newPassword: 'NewStrongPassword99' }),
    });
    expect(badOtp.status).toBe(400);

    // Valid OTP resets password & kills old refresh token
    const okReset = await app.request('/api/v1/auth/forgot-password/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student1@orohome.in', otp: capturedOtp, newPassword: 'NewStrongPassword99' }),
    });
    expect(okReset.status).toBe(200);

    const oldSessionCheck = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh, platform: 'android' }),
    });
    expect(oldSessionCheck.status).toBe(401);

    const newLogin = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'student1@orohome.in', password: 'NewStrongPassword99', platform: 'android' }),
    });
    expect(newLogin.status).toBe(200);
  });

  it('unlocks /Edit CMS strictly via ADMIN_PASSWORD secret and blocks XSS URLs', async () => {
    const badUnlock = await app.request('/api/v1/admin/unlock-editor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'WrongAdminPassword' }),
    });
    expect(badUnlock.status).toBe(401);

    const okUnlock = await app.request('/api/v1/admin/unlock-editor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'EnvAdminStrongPassword!99' }),
    });
    expect(okUnlock.status).toBe(200);
    const unlockJson = await readJson(okUnlock);
    const adminToken = unlockJson.data.accessToken;

    const current = await readJson(await app.request('/api/v1/site-config'));
    const xssPayload = {
      ...current.data,
      assistanceBanner: { ...current.data.assistanceBanner, ctaHref: 'javascript:alert(1)' },
    };
    const xssRes = await app.request('/api/v1/admin/site-config', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(xssPayload),
    });
    expect(xssRes.status).toBe(400);

    const validPayload = {
      ...current.data,
      footer: { ...current.data.footer, col1Unisex: 'Unisex PG Ahmedabad' },
    };
    const saveRes = await app.request('/api/v1/admin/site-config', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(validPayload),
    });
    expect(saveRes.status).toBe(200);

    const after = await readJson(await app.request('/api/v1/site-config'));
    expect(after.data.footer.col1Unisex).toBe('Unisex PG Ahmedabad');
  });
});
