import { auditLogs, pgProperties } from '@oro/db';
import { adminFeaturePgSchema, adminVerifyPgSchema } from '@oro/shared';
import { desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { writeAuditLog } from '../../lib/audit.ts';
import { Errors } from '../../lib/errors.ts';
import { requireAuth, requirePermission, requireRole } from '../../middleware/auth.ts';
import type { AppBindings } from '../../types.ts';

export const adminRoutes = new Hono<AppBindings>();

adminRoutes.use('*', requireAuth, requireRole('admin', 'super_admin'));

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
