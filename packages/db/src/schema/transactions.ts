import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { ownerProfiles, users } from './auth.ts';
import { beds, pgProperties, roomTypes } from './catalog.ts';
import {
  bookingStatusEnum,
  disputeStatusEnum,
  paymentKindEnum,
  paymentStatusEnum,
  payoutStatusEnum,
  visitStatusEnum,
} from './enums.ts';

export const wishlists = pgTable(
  'wishlists',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.pgId] })],
);

export const visits = pgTable(
  'visits',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    preferredDate: date('preferred_date').notNull(),
    timeSlot: varchar('time_slot', { length: 20 }).notNull(),
    visitorNote: text('visitor_note'),
    status: visitStatusEnum('status').default('pending').notNull(),
    handledBy: uuid('handled_by').references(() => users.id, { onDelete: 'set null' }),
    ownerNote: text('owner_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('visits_pg_status_date_idx').on(table.pgId, table.status, table.preferredDate),
    index('visits_user_created_idx').on(table.userId, table.createdAt),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingCode: varchar('booking_code', { length: 32 }).notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'restrict' }),
    roomTypeId: uuid('room_type_id')
      .notNull()
      .references(() => roomTypes.id, { onDelete: 'restrict' }),
    bedId: uuid('bed_id')
      .notNull()
      .references(() => beds.id, { onDelete: 'restrict' }),
    checkInDate: date('check_in_date').notNull(),
    checkOutDate: date('check_out_date'),
    monthlyRentPaise: integer('monthly_rent_paise').notNull(),
    depositPaise: integer('deposit_paise').notNull(),
    discountPaise: integer('discount_paise').default(0).notNull(),
    payableNowPaise: integer('payable_now_paise').notNull(),
    kycDocKey: text('kyc_doc_key'),
    agreementDocKey: text('agreement_doc_key'),
    status: bookingStatusEnum('status').default('reserved').notNull(),
    holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    checkedOutAt: timestamp('checked_out_at', { withTimezone: true }),
    cancelledReason: text('cancelled_reason'),
    idempotencyKey: varchar('idempotency_key', { length: 128 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('bookings_code_uniq').on(table.bookingCode),
    // SECOND LINE OF DEFENSE against double-booking alongside SELECT ... FOR UPDATE
    uniqueIndex('bookings_active_bed_uniq')
      .on(table.bedId)
      .where(sql`${table.status} IN ('pending_payment', 'reserved', 'checked_in')`),
    index('bookings_user_created_idx').on(table.userId, table.createdAt),
    index('bookings_pg_status_idx').on(table.pgId, table.status),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'restrict' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    kind: paymentKindEnum('kind').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    currency: varchar('currency', { length: 3 }).default('INR').notNull(),
    provider: varchar('provider', { length: 32 }).default('manual_upi').notNull(),
    providerOrderId: varchar('provider_order_id', { length: 120 }),
    providerPaymentId: varchar('provider_payment_id', { length: 120 }),
    status: paymentStatusEnum('status').default('initiated').notNull(),
    idempotencyKey: varchar('idempotency_key', { length: 128 }),
    metaJson: jsonb('meta_json').$type<Record<string, unknown>>().notNull().default({}),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('payments_currency_inr_check', sql`${table.currency} = 'INR'`),
    check('payments_amount_positive_check', sql`${table.amountPaise} > 0`),
    uniqueIndex('payments_provider_payment_uniq')
      .on(table.providerPaymentId)
      .where(sql`${table.providerPaymentId} IS NOT NULL`),
    index('payments_booking_status_idx').on(table.bookingId, table.status),
  ],
);

export const payouts = pgTable(
  'payouts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => ownerProfiles.id, { onDelete: 'restrict' }),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'restrict' }),
    periodStart: date('period_start').notNull(),
    periodEnd: date('period_end').notNull(),
    grossPaise: integer('gross_paise').notNull(),
    commissionPaise: integer('commission_paise').notNull(),
    tdsPaise: integer('tds_paise').default(0).notNull(),
    adjustmentsPaise: integer('adjustments_paise').default(0).notNull(),
    netPaise: integer('net_paise').notNull(),
    status: payoutStatusEnum('status').default('pending').notNull(),
    utrReference: varchar('utr_reference', { length: 80 }),
    reconciledBy: uuid('reconciled_by').references(() => users.id, { onDelete: 'set null' }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'payouts_net_reconcile_check',
      sql`${table.netPaise} = ${table.grossPaise} - ${table.commissionPaise} - ${table.tdsPaise} + ${table.adjustmentsPaise}`,
    ),
    index('payouts_owner_status_idx').on(table.ownerId, table.status),
  ],
);

export const disputes = pgTable(
  'disputes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'restrict' }),
    paymentId: uuid('payment_id').references(() => payments.id, { onDelete: 'set null' }),
    raisedBy: uuid('raised_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    assignedAdminId: uuid('assigned_admin_id').references(() => users.id, { onDelete: 'set null' }),
    category: varchar('category', { length: 60 }).notNull(),
    description: text('description').notNull(),
    resolutionNote: text('resolution_note'),
    refundAmountPaise: integer('refund_amount_paise').default(0).notNull(),
    status: disputeStatusEnum('status').default('open').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('disputes_status_created_idx').on(table.status, table.createdAt)],
);
