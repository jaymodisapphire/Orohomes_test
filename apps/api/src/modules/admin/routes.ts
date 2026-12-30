import { auditLogs, pgProperties, roles, siteConfig, userRoles, users } from '@oro/db';
import {
  adminFeaturePgSchema,
  adminUnlockSchema,
  adminVerifyPgSchema,
  DEFAULT_SITE_CONFIG,
  siteConfigSchema,
} from '@oro/shared';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { writeAuditLog } from '../../lib/audit.ts';
import { safeEqualStrings, signAccessToken, verifyPassword } from '../../lib/crypto.ts';
import { Errors } from '../../lib/errors.ts';
import { requireAuth, requirePermission, requireRole } from '../../middleware/auth.ts';
import { rateLimit } from '../../middleware/rate-limit.ts';
import type { AppBindings } from '../../types.ts';

export const adminUnlockRoutes = new Hono<AppBindings>();

/**
 * Password gate for the unlisted /Edit visual CMS.
 * Strictly server-side verified (constant-time against Cloudflare ADMIN_PASSWORD secret
 * or real DB admin account password) with aggressive brute-force rate limiting (5/min).
 */
adminUnlockRoutes.post(
  '/unlock-editor',
  rateLimit({ bucket: 'admin_unlock', limit: 5, windowMs: 60_000 }),
  async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = adminUnlockSchema.safeParse(body);
    if (!parsed.success) {
      throw Errors.badRequest('Admin password is required', parsed.error.flatten(), 'VALIDATION_ERROR');
    }

    const { db, env } = c.get('deps');
    const submittedEmail = parsed.data.email ?? env.ADMIN_EMAIL ?? 'admin@orohome.in';

    let matchedUserId: string | null = null;
    let matchedEmail = submittedEmail;

    if (env.ADMIN_PASSWORD && safeEqualStrings(parsed.data.password, env.ADMIN_PASSWORD)) {
      const [existing] = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(and(eq(users.email, env.ADMIN_EMAIL ?? submittedEmail), isNull(users.deletedAt)))
        .limit(1);
      if (existing) {
        matchedUserId = existing.id;
        matchedEmail = existing.email;
      } else {
        const [anyAdmin] = await db
          .select({ id: users.id, email: users.email })
          .from(users)
          .innerJoin(userRoles, eq(userRoles.userId, users.id))
          .innerJoin(roles, eq(roles.id, userRoles.roleId))
          .where(eq(roles.name, 'super_admin'))
          .limit(1);
        if (anyAdmin) {
          matchedUserId = anyAdmin.id;
          matchedEmail = anyAdmin.email;
        }
      }
    } else {
      const [dbUser] = await db
        .select({ id: users.id, email: users.email, passwordHash: users.passwordHash, isActive: users.isActive })
        .from(users)
        .where(and(eq(users.email, submittedEmail), isNull(users.deletedAt)))
        .limit(1);
      if (dbUser && dbUser.isActive) {
        const assigned = await db
          .select({ name: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, dbUser.id));
        const isAdm = assigned.some((r) => r.name === 'admin' || r.name === 'super_admin');
        if (isAdm && (await verifyPassword(dbUser.passwordHash, parsed.data.password))) {
          matchedUserId = dbUser.id;
          matchedEmail = dbUser.email;
        }
      }
    }

    if (!matchedUserId) {
      throw Errors.unauthorized('Invalid admin password', 'EDITOR_AUTH_FAILED');
    }

    const token = await signAccessToken(
      { sub: matchedUserId, roles: ['super_admin'], ownerProfileId: null },
      env,
    );

    await writeAuditLog(c, {
      action: 'admin.editor_unlocked',
      entityType: 'site_config',
      entityId: 'default',
      afterJson: { email: matchedEmail },
    });

    return c.json({
      ok: true,
      data: { accessToken: token, expiresIn: env.JWT_ACCESS_TTL_SECONDS, email: matchedEmail },
      meta: { correlationId: c.get('correlationId') },
    });
  },
);

export const adminRoutes = new Hono<AppBindings>();

adminRoutes.use('*', requireAuth, requireRole('admin', 'super_admin'));

adminRoutes.patch('/site-config', requirePermission('cms:manage'), async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = siteConfigSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid site configuration', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const { db, cache } = c.get('deps');
  const actor = c.get('actor')!;
  const [existing] = await db.select().from(siteConfig).where(eq(siteConfig.id, 'default')).limit(1);

  const nextVersion = (existing?.version ?? 0) + 1;
  if (existing) {
    await db
      .update(siteConfig)
      .set({
        configJson: parsed.data,
        version: nextVersion,
        updatedBy: actor.userId,
        updatedAt: new Date(),
      })
      .where(eq(siteConfig.id, 'default'));
  } else {
    await db.insert(siteConfig).values({
      id: 'default',
      configJson: parsed.data,
      version: nextVersion,
      updatedBy: actor.userId,
    });
  }

  await cache.del('site:config:default');
  await writeAuditLog(c, {
    action: 'site_config.updated',
    entityType: 'site_config',
    entityId: 'default',
    afterJson: { version: nextVersion },
  });

  return c.json({
    ok: true,
    data: { config: { ...DEFAULT_SITE_CONFIG, ...parsed.data }, version: nextVersion },
    meta: { correlationId: c.get('correlationId') },
  });
});

adminRoutes.get('/pgs', async (c) => {
  const status = c.req.query('status');
  const { db } = c.get('deps');
  const rows = status
    ? await db
        .select()
        .from(pgProperties)
        .where(eq(pgProperties.verificationStatus, status as 'pending' | 'verified' | 'rejected' | 'draft' | 'suspended'))
        .orderBy(desc(pgProperties.createdAt))
    : await db.select().from(pgProperties).orderBy(desc(pgProperties.createdAt));

  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});

adminRoutes.patch('/pgs/:pgId/verify', requirePermission('pg:verify'), async (c) => {
  const pgId = c.req.param('pgId');
  const body = await c.req.json().catch(() => null);
  const parsed = adminVerifyPgSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid verification payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const { db, cache } = c.get('deps');
  const actor = c.get('actor')!;
  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');

  const [updated] = await db
    .update(pgProperties)
    .set({
      verificationStatus: parsed.data.verificationStatus,
      badge: parsed.data.badge ?? pg.badge,
      verifiedBy: parsed.data.verificationStatus === 'verified' ? actor.userId : pg.verifiedBy,
      verifiedAt: parsed.data.verificationStatus === 'verified' ? new Date() : pg.verifiedAt,
      updatedAt: new Date(),
    })
    .where(eq(pgProperties.id, pgId))
    .returning();

  await writeAuditLog(c, {
    action: 'pg.verification_updated',
    entityType: 'pg_property',
    entityId: pgId,
    beforeJson: { verificationStatus: pg.verificationStatus, badge: pg.badge },
    afterJson: { verificationStatus: parsed.data.verificationStatus, badge: updated!.badge, note: parsed.data.note },
  });
  await cache.delByPrefix('pgs:search:');

  return c.json({ ok: true, data: updated, meta: { correlationId: c.get('correlationId') } });
});

adminRoutes.patch('/pgs/:pgId/feature', requirePermission('pg:feature'), async (c) => {
  const pgId = c.req.param('pgId');
  const body = await c.req.json().catch(() => null);
  const parsed = adminFeaturePgSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid featured payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const { db, cache } = c.get('deps');
  const [updated] = await db
    .update(pgProperties)
    .set({
      isFeatured: parsed.data.isFeatured,
      featuredRank: parsed.data.featuredRank,
      updatedAt: new Date(),
    })
    .where(eq(pgProperties.id, pgId))
    .returning();

  if (!updated) throw Errors.notFound('PG not found');

  await writeAuditLog(c, {
    action: 'pg.featured_updated',
    entityType: 'pg_property',
    entityId: pgId,
    afterJson: parsed.data,
  });
  await cache.delByPrefix('pgs:search:');

  return c.json({ ok: true, data: updated, meta: { correlationId: c.get('correlationId') } });
});

adminRoutes.get('/audit-logs', requirePermission('audit:read'), async (c) => {
  const rows = await c
    .get('deps')
    .db.select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});
