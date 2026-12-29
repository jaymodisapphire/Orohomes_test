import {
  ahmedabadLocalities,
  beds,
  ownerProfiles,
  pgProperties,
  roomTypes,
  visits,
} from '@oro/db';
import {
  canActAsCaretakerOnPg,
  canManagePg,
  createBedSchema,
  createPgSchema,
  createRoomTypeSchema,
  LOCKED_CITY,
  updateBedStatusSchema,
  updateVisitStatusSchema,
} from '@oro/shared';
import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { writeAuditLog } from '../../lib/audit.ts';
import { Errors } from '../../lib/errors.ts';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import type { AppBindings } from '../../types.ts';

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export const ownerRoutes = new Hono<AppBindings>();

ownerRoutes.use('*', requireAuth);

ownerRoutes.get('/pgs', requireRole('owner', 'caretaker', 'admin', 'super_admin'), async (c) => {
  const actor = c.get('actor')!;
  const { db } = c.get('deps');
  const rows = actor.ownerProfileId
    ? await db.select().from(pgProperties).where(eq(pgProperties.ownerId, actor.ownerProfileId))
    : await db.select().from(pgProperties).limit(50);

  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});

ownerRoutes.post('/pgs', requireRole('owner', 'admin', 'super_admin'), async (c) => {
  const actor = c.get('actor')!;
  const body = await c.req.json().catch(() => null);
  const parsed = createPgSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid PG payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const input = parsed.data;
  const { db, cache } = c.get('deps');

  let ownerId = actor.ownerProfileId;
  if (!ownerId) {
    const [op] = await db
      .select({ id: ownerProfiles.id })
      .from(ownerProfiles)
      .where(eq(ownerProfiles.userId, actor.userId))
      .limit(1);
    ownerId = op?.id ?? null;
  }
  if (!ownerId) {
    throw Errors.forbidden('Owner profile required to create a PG property');
  }

  const [locality] = await db
    .select({ id: ahmedabadLocalities.id, city: ahmedabadLocalities.city })
    .from(ahmedabadLocalities)
    .where(eq(ahmedabadLocalities.id, input.localityId))
    .limit(1);
  if (!locality || locality.city !== LOCKED_CITY) {
    throw Errors.badRequest(`Locality must belong to ${LOCKED_CITY}, Gujarat`, undefined, 'CITY_LOCKED');
  }

  const [created] = await db
    .insert(pgProperties)
    .values({
      ownerId,
      localityId: input.localityId,
      city: LOCKED_CITY,
      name: input.name,
      slug: slugify(input.name),
      description: input.description,
      addressLine: input.addressLine,
      pincode: input.pincode,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      genderPolicy: input.genderPolicy,
      categoryTags: input.categoryTags,
      foodAvailable: input.foodAvailable,
      foodMenuJson: input.foodMenu,
      houseRulesJson: input.houseRules,
      nearbyLandmarksJson: input.nearbyLandmarks,
      verificationStatus: 'pending',
    })
    .returning();

  await writeAuditLog(c, {
    action: 'pg.created',
    entityType: 'pg_property',
    entityId: created!.id,
    afterJson: { name: created!.name, city: created!.city, localityId: created!.localityId },
  });
  await cache.delByPrefix('pgs:search:');

  return c.json({ ok: true, data: created, meta: { correlationId: c.get('correlationId') } }, 201);
});

ownerRoutes.post('/pgs/:pgId/rooms', requireRole('owner', 'admin', 'super_admin'), async (c) => {
  const pgId = c.req.param('pgId');
  const actor = c.get('actor')!;
  const { db } = c.get('deps');

  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');
  if (!canManagePg(actor, pg.ownerId)) throw Errors.forbidden();

  const body = await c.req.json().catch(() => null);
  const parsed = createRoomTypeSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid room type payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const [room] = await db
    .insert(roomTypes)
    .values({ pgId, ...parsed.data })
    .returning();

  return c.json({ ok: true, data: room, meta: { correlationId: c.get('correlationId') } }, 201);
});

ownerRoutes.post('/pgs/:pgId/beds', requireRole('owner', 'admin', 'super_admin'), async (c) => {
  const pgId = c.req.param('pgId');
  const actor = c.get('actor')!;
  const { db, cache } = c.get('deps');

  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');
  if (!canManagePg(actor, pg.ownerId)) throw Errors.forbidden();

  const body = await c.req.json().catch(() => null);
  const parsed = createBedSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid bed payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const [bed] = await db
    .insert(beds)
    .values({
      pgId,
      roomTypeId: parsed.data.roomTypeId,
      roomNumber: parsed.data.roomNumber,
      bedCode: parsed.data.bedCode,
      floorNumber: parsed.data.floorNumber,
      status: 'available',
    })
    .returning();

  await db
    .update(pgProperties)
    .set({ availableBedsCount: pg.availableBedsCount + 1, updatedAt: new Date() })
    .where(eq(pgProperties.id, pgId));

  await cache.delByPrefix('pgs:search:');
  return c.json({ ok: true, data: bed, meta: { correlationId: c.get('correlationId') } }, 201);
});

ownerRoutes.patch('/beds/:bedId', requireRole('owner', 'caretaker', 'admin', 'super_admin'), async (c) => {
  const bedId = c.req.param('bedId');
  const actor = c.get('actor')!;
  const { db, cache } = c.get('deps');

  const [bed] = await db.select().from(beds).where(eq(beds.id, bedId)).limit(1);
  if (!bed) throw Errors.notFound('Bed not found');
  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, bed.pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');

  if (!canActAsCaretakerOnPg(actor, pg.id, pg.ownerId, 'can_toggle_occupancy')) {
    throw Errors.forbidden('Not authorized to toggle occupancy for this PG');
  }

  const body = await c.req.json().catch(() => null);
  const parsed = updateBedStatusSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid bed status', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const [updated] = await db
    .update(beds)
    .set({ status: parsed.data.status, version: bed.version + 1, updatedAt: new Date() })
    .where(eq(beds.id, bedId))
    .returning();

  await writeAuditLog(c, {
    action: 'bed.status_updated',
    entityType: 'bed',
    entityId: bedId,
    beforeJson: { status: bed.status },
    afterJson: { status: parsed.data.status },
  });
  await cache.delByPrefix('pgs:search:');

  return c.json({ ok: true, data: updated, meta: { correlationId: c.get('correlationId') } });
});

ownerRoutes.patch('/visits/:visitId', requireRole('owner', 'caretaker', 'admin', 'super_admin'), async (c) => {
  const visitId = c.req.param('visitId');
  const actor = c.get('actor')!;
  const { db } = c.get('deps');

  const [visit] = await db.select().from(visits).where(eq(visits.id, visitId)).limit(1);
  if (!visit) throw Errors.notFound('Visit request not found');

  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, visit.pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');

  if (!canActAsCaretakerOnPg(actor, pg.id, pg.ownerId, 'can_approve_visits')) {
    throw Errors.forbidden('Not authorized to manage visits for this PG');
  }

  const body = await c.req.json().catch(() => null);
  const parsed = updateVisitStatusSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid visit update', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const [updated] = await db
    .update(visits)
    .set({
      status: parsed.data.status,
      ownerNote: parsed.data.ownerNote ?? visit.ownerNote,
      handledBy: actor.userId,
      updatedAt: new Date(),
    })
    .where(eq(visits.id, visitId))
    .returning();

  await writeAuditLog(c, {
    action: 'visit.status_updated',
    entityType: 'visit',
    entityId: visitId,
    beforeJson: { status: visit.status },
    afterJson: { status: parsed.data.status },
  });

  return c.json({ ok: true, data: updated, meta: { correlationId: c.get('correlationId') } });
});

ownerRoutes.get('/pgs/:pgId/visits', requireRole('owner', 'caretaker', 'admin', 'super_admin'), async (c) => {
  const pgId = c.req.param('pgId');
  const actor = c.get('actor')!;
  const { db } = c.get('deps');

  const [pg] = await db.select().from(pgProperties).where(eq(pgProperties.id, pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');
  if (!canActAsCaretakerOnPg(actor, pg.id, pg.ownerId, 'can_approve_visits')) {
    throw Errors.forbidden();
  }

  const rows = await db
    .select()
    .from(visits)
    .where(eq(visits.pgId, pgId))
    .orderBy(desc(visits.createdAt));

  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});
