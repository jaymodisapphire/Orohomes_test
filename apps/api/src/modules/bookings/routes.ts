import { randomBytes } from 'node:crypto';
import {
  beds,
  bookings,
  idempotencyKeys,
  payments,
  pgProperties,
  roomTypes,
} from '@oro/db';
import { calculateBookingQuote, createBookingSchema } from '@oro/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { writeAuditLog } from '../../lib/audit.ts';
import { stableRequestHash } from '../../lib/crypto.ts';
import { Errors } from '../../lib/errors.ts';
import { requireAuth } from '../../middleware/auth.ts';
import type { AppBindings } from '../../types.ts';

function generateBookingCode(): string {
  return `ORO-AMD-${randomBytes(3).toString('hex').toUpperCase()}`;
}

export const bookingRoutes = new Hono<AppBindings>();

bookingRoutes.use('*', requireAuth);

bookingRoutes.get('/me', async (c) => {
  const actor = c.get('actor')!;
  const rows = await c
    .get('deps')
    .db.select()
    .from(bookings)
    .where(eq(bookings.userId, actor.userId))
    .orderBy(desc(bookings.createdAt));

  return c.json({
    ok: true,
    data: rows,
    meta: { correlationId: c.get('correlationId') },
  });
});

bookingRoutes.post('/', async (c) => {
  const actor = c.get('actor')!;
  const idempotencyKey = c.req.header('idempotency-key')?.trim();
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw Errors.badRequest(
      'Idempotency-Key header (8–128 chars) is required for booking creation',
      undefined,
      'IDEMPOTENCY_KEY_REQUIRED',
    );
  }

  const body = await c.req.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid booking request', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const input = parsed.data;
  const requestHash = stableRequestHash(input);
  const { db, cache } = c.get('deps');
  const method = 'POST';
  const path = '/api/v1/bookings';

  // Fast idempotency replay check
  const [existingKey] = await db
    .select()
    .from(idempotencyKeys)
    .where(
      and(
        eq(idempotencyKeys.userId, actor.userId),
        eq(idempotencyKeys.key, idempotencyKey),
        eq(idempotencyKeys.method, method),
        eq(idempotencyKeys.path, path),
      ),
    )
    .limit(1);

  if (existingKey && existingKey.responseJson) {
    if (existingKey.requestHash !== requestHash) {
      throw Errors.conflict(
        'Idempotency-Key was already used with a different request payload',
        'IDEMPOTENCY_PAYLOAD_MISMATCH',
      );
    }
    c.header('X-Idempotent-Replay', 'true');
    return c.json(existingKey.responseJson, (existingKey.statusCode ?? 201) as 201);
  }

  let resultPayload: Record<string, unknown>;
  try {
    resultPayload = await db.transaction(async (tx) => {
      // Lock the bed row for the duration of the transaction (prevents concurrent double-booking)
      const locked = await tx.execute(
        sql`SELECT id, pg_id, room_type_id, status, version FROM beds WHERE id = ${input.bedId} FOR UPDATE`,
      );
      const bedRow = (locked.rows as Record<string, unknown>[])[0];
      if (!bedRow) {
        throw Errors.notFound('Bed not found', 'BED_NOT_FOUND');
      }
      if (bedRow.status !== 'available') {
        throw Errors.conflict('This bed has already been reserved or occupied', 'BED_UNAVAILABLE');
      }

      const pgId = String(bedRow.pg_id);
      const roomTypeId = String(bedRow.room_type_id);

      const [room] = await tx
        .select()
        .from(roomTypes)
        .where(eq(roomTypes.id, roomTypeId))
        .limit(1);
      if (!room) throw Errors.notFound('Room type not found');

      const quote = calculateBookingQuote({
        monthlyRentPaise: room.monthlyRentPaise,
        securityDepositPaise: room.securityDepositPaise,
        checkInDate: input.checkInDate,
      });

      const [updatedBed] = await tx
        .update(beds)
        .set({
          status: 'reserved',
          version: Number(bedRow.version) + 1,
          updatedAt: new Date(),
        })
        .where(and(eq(beds.id, input.bedId), eq(beds.status, 'available')))
        .returning({ id: beds.id });

      if (!updatedBed) {
        throw Errors.conflict('Bed could not be reserved', 'BED_UNAVAILABLE');
      }

      const [booking] = await tx
        .insert(bookings)
        .values({
          bookingCode: generateBookingCode(),
          userId: actor.userId,
          pgId,
          roomTypeId,
          bedId: input.bedId,
          checkInDate: input.checkInDate,
          checkOutDate: input.checkOutDate ?? null,
          monthlyRentPaise: quote.monthlyRentPaise,
          depositPaise: quote.securityDepositPaise,
          discountPaise: quote.discountPaise,
          payableNowPaise: quote.reservationTokenPaise,
          status: 'reserved',
          holdExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          idempotencyKey,
        })
        .returning();

      const [payment] = await tx
        .insert(payments)
        .values({
          bookingId: booking!.id,
          userId: actor.userId,
          kind: 'reservation',
          amountPaise: quote.reservationTokenPaise,
          currency: 'INR',
          provider: input.paymentProvider,
          status: 'initiated',
          idempotencyKey,
        })
        .returning();

      await tx
        .update(pgProperties)
        .set({
          availableBedsCount: sql`GREATEST(${pgProperties.availableBedsCount} - 1, 0)`,
          updatedAt: new Date(),
        })
        .where(eq(pgProperties.id, pgId));

      await writeAuditLog(
        c,
        {
          action: 'booking.created',
          entityType: 'booking',
          entityId: booking!.id,
          afterJson: { bedId: input.bedId, bookingCode: booking!.bookingCode, payableNowPaise: quote.reservationTokenPaise },
        },
        tx,
      );

      const responseBody = {
        ok: true,
        data: { booking, payment, quote },
        meta: { correlationId: c.get('correlationId') },
      };

      await tx
        .insert(idempotencyKeys)
        .values({
          userId: actor.userId,
          key: idempotencyKey,
          method,
          path,
          requestHash,
          statusCode: 201,
          responseJson: responseBody,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        })
        .onConflictDoNothing();

      return responseBody;
    });
  } catch (err: unknown) {
    // Handle PostgreSQL unique violation (bookings_active_bed_uniq) under extreme concurrency
    const pgErr = err as { code?: string; cause?: { code?: string } };
    const code = pgErr.code ?? pgErr.cause?.code;
    if (code === '23505') {
      throw Errors.conflict('This bed has already been reserved or occupied', 'BED_UNAVAILABLE');
    }
    throw err;
  }

  await cache.delByPrefix('pgs:search:');
  return c.json(resultPayload, 201);
});
