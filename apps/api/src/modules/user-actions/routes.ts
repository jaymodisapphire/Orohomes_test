import { pgProperties, visits, wishlists } from '@oro/db';
import { createAssistanceTicketSchema, createVisitSchema } from '@oro/shared';
import { assistanceTickets } from '@oro/db';
import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { Errors } from '../../lib/errors.ts';
import { optionalAuth, requireAuth } from '../../middleware/auth.ts';
import type { AppBindings } from '../../types.ts';

export const userActionRoutes = new Hono<AppBindings>();

// Wishlist
userActionRoutes.get('/wishlist', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const rows = await c
    .get('deps')
    .db.select({ pgId: wishlists.pgId, createdAt: wishlists.createdAt })
    .from(wishlists)
    .where(eq(wishlists.userId, actor.userId))
    .orderBy(desc(wishlists.createdAt));
  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});

userActionRoutes.post('/wishlist/:pgId', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const pgId = c.req.param('pgId');
  const { db } = c.get('deps');
  const [pg] = await db.select({ id: pgProperties.id }).from(pgProperties).where(eq(pgProperties.id, pgId)).limit(1);
  if (!pg) throw Errors.notFound('PG not found');
  await db.insert(wishlists).values({ userId: actor.userId, pgId }).onConflictDoNothing();
  return c.json({ ok: true, data: { pgId, wishlisted: true }, meta: { correlationId: c.get('correlationId') } }, 201);
});

userActionRoutes.delete('/wishlist/:pgId', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const pgId = c.req.param('pgId');
  await c
    .get('deps')
    .db.delete(wishlists)
    .where(and(eq(wishlists.userId, actor.userId), eq(wishlists.pgId, pgId)));
  return c.json({ ok: true, data: { pgId, wishlisted: false }, meta: { correlationId: c.get('correlationId') } });
});

// Visits
userActionRoutes.get('/visits/me', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const rows = await c
    .get('deps')
    .db.select()
    .from(visits)
    .where(eq(visits.userId, actor.userId))
    .orderBy(desc(visits.createdAt));
  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});

userActionRoutes.post('/visits', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const body = await c.req.json().catch(() => null);
  const parsed = createVisitSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid visit request', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const { db } = c.get('deps');
  const [pg] = await db
    .select({ id: pgProperties.id })
    .from(pgProperties)
    .where(eq(pgProperties.id, parsed.data.pgId))
    .limit(1);
  if (!pg) throw Errors.notFound('PG not found');

  const [created] = await db
    .insert(visits)
    .values({
      userId: actor.userId,
      pgId: parsed.data.pgId,
      preferredDate: parsed.data.preferredDate,
      timeSlot: parsed.data.timeSlot,
      visitorNote: parsed.data.visitorNote ?? null,
      status: 'pending',
    })
    .returning();

  return c.json({ ok: true, data: created, meta: { correlationId: c.get('correlationId') } }, 201);
});

// Free Assistance ("Let ORU Find One For You") — guests allowed
userActionRoutes.post('/assistance-tickets', optionalAuth, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = createAssistanceTicketSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid assistance request', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const actor = c.get('actor');
  const [ticket] = await c
    .get('deps')
    .db.insert(assistanceTickets)
    .values({
      userId: actor?.userId ?? null,
      contactName: parsed.data.contactName,
      contactPhone: parsed.data.contactPhone,
      preferredLocalityId: parsed.data.preferredLocalityId ?? null,
      budgetMaxPaise: parsed.data.budgetMaxPaise ?? null,
      genderPolicy: parsed.data.genderPolicy ?? null,
      sharingType: parsed.data.sharingType ?? null,
      moveInDate: parsed.data.moveInDate ?? null,
      notes: parsed.data.notes ?? null,
      status: 'new',
    })
    .returning();

  return c.json({ ok: true, data: ticket, meta: { correlationId: c.get('correlationId') } }, 201);
});
