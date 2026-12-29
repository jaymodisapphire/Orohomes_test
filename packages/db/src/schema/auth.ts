import { sql } from 'drizzle-orm';
import {
  boolean,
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
import { clientPlatformEnum, kycStatusEnum, roleNameEnum } from './enums.ts';

export const roles = pgTable('roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: roleNameEnum('name').notNull().unique(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    email: varchar('email', { length: 160 }).notNull(),
    phone: varchar('phone', { length: 20 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    avatarUrl: text('avatar_url'),
    isActive: boolean('is_active').default(true).notNull(),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    phoneVerifiedAt: timestamp('phone_verified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('users_email_active_uniq')
      .on(table.email)
      .where(sql`${table.deletedAt} IS NULL`),
    uniqueIndex('users_phone_active_uniq')
      .on(table.phone)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'restrict' }),
    grantedBy: uuid('granted_by').references(() => users.id, { onDelete: 'set null' }),
    grantedAt: timestamp('granted_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.roleId] })],
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').notNull(),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    platform: clientPlatformEnum('platform').default('web').notNull(),
    userAgent: text('user_agent'),
    ipAddress: varchar('ip_address', { length: 64 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    replacedById: uuid('replaced_by_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('refresh_tokens_hash_uniq').on(table.tokenHash),
    index('refresh_tokens_user_active_idx').on(table.userId, table.revokedAt),
    index('refresh_tokens_family_idx').on(table.familyId),
  ],
);

export const ownerProfiles = pgTable(
  'owner_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    businessName: varchar('business_name', { length: 140 }).notNull(),
    panMasked: varchar('pan_masked', { length: 16 }),
    gstNumber: varchar('gst_number', { length: 20 }),
    kycStatus: kycStatusEnum('kyc_status').default('pending').notNull(),
    kycDocKey: text('kyc_doc_key'),
    payoutAccountRef: varchar('payout_account_ref', { length: 120 }),
    commissionBps: integer('commission_bps').default(1000).notNull(),
    verifiedBy: uuid('verified_by').references(() => users.id, { onDelete: 'set null' }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('owner_profiles_kyc_idx').on(table.kycStatus)],
);

export interface CaretakerPermissionsJson {
  can_approve_visits?: boolean;
  can_toggle_occupancy?: boolean;
  can_checkin?: boolean;
  can_update_mess_menu?: boolean;
}

export const pgCaretakers = pgTable(
  'pg_caretakers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pgId: uuid('pg_id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    permissionsJson: jsonb('permissions_json').$type<CaretakerPermissionsJson>().notNull().default({}),
    isActive: boolean('is_active').default(true).notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('pg_caretakers_pg_user_uniq').on(table.pgId, table.userId)],
);
