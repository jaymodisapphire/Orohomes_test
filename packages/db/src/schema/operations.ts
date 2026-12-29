import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './auth.ts';
import { ahmedabadLocalities, pgProperties } from './catalog.ts';
import {
  cmsPlacementEnum,
  genderPolicyEnum,
  moderationStatusEnum,
  sharingTypeEnum,
  ticketStatusEnum,
} from './enums.ts';
import { bookings } from './transactions.ts';

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookingId: uuid('booking_id')
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: 'restrict' }),
    rating: integer('rating').notNull(),
    cleanliness: integer('cleanliness'),
    food: integer('food'),
    safety: integer('safety'),
    comment: text('comment').notNull(),
    moderationStatus: moderationStatusEnum('moderation_status').default('published').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('reviews_rating_range_check', sql`${table.rating} BETWEEN 1 AND 5`),
    index('reviews_pg_status_created_idx').on(table.pgId, table.moderationStatus, table.createdAt),
  ],
);

export const assistanceTickets = pgTable(
  'assistance_tickets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    contactName: varchar('contact_name', { length: 120 }).notNull(),
    contactPhone: varchar('contact_phone', { length: 20 }).notNull(),
    preferredLocalityId: uuid('preferred_locality_id').references(() => ahmedabadLocalities.id, {
      onDelete: 'set null',
    }),
    budgetMaxPaise: integer('budget_max_paise'),
    genderPolicy: genderPolicyEnum('gender_policy'),
    sharingType: sharingTypeEnum('sharing_type'),
    moveInDate: date('move_in_date'),
    notes: text('notes'),
    status: ticketStatusEnum('status').default('new').notNull(),
    assignedAdminId: uuid('assigned_admin_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('assistance_tickets_status_admin_idx').on(table.status, table.assignedAdminId)],
);

export const cmsBanners = pgTable(
  'cms_banners',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    placement: cmsPlacementEnum('placement').notNull(),
    title: varchar('title', { length: 140 }).notNull(),
    subtitle: varchar('subtitle', { length: 240 }),
    ctaLabel: varchar('cta_label', { length: 60 }),
    ctaHref: varchar('cta_href', { length: 240 }),
    imageUrl: text('image_url'),
    isActive: boolean('is_active').default(true).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('cms_banners_active_idx').on(table.placement, table.isActive, table.sortOrder)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    correlationId: varchar('correlation_id', { length: 64 }).notNull(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    actorRole: varchar('actor_role', { length: 40 }),
    action: varchar('action', { length: 80 }).notNull(),
    entityType: varchar('entity_type', { length: 60 }).notNull(),
    entityId: varchar('entity_id', { length: 80 }).notNull(),
    ipAddress: varchar('ip_address', { length: 64 }),
    userAgent: text('user_agent'),
    beforeJson: jsonb('before_json').$type<Record<string, unknown> | null>(),
    afterJson: jsonb('after_json').$type<Record<string, unknown> | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('audit_logs_entity_created_idx').on(table.entityType, table.entityId, table.createdAt)],
);

export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    key: varchar('key', { length: 128 }).notNull(),
    method: varchar('method', { length: 12 }).notNull(),
    path: varchar('path', { length: 240 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    statusCode: integer('status_code'),
    responseJson: jsonb('response_json').$type<Record<string, unknown> | null>(),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idempotency_keys_scope_uniq').on(table.userId, table.key, table.method, table.path),
    index('idempotency_keys_expires_idx').on(table.expiresAt),
  ],
);
