import {
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './auth.ts';

/**
 * Hashed single-use email OTP tokens for Forgot Password recovery.
 * Plaintext 6-digit OTP is NEVER stored in the database.
 */
export const passwordResetOtps = pgTable(
  'password_reset_otps',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 160 }).notNull(),
    otpHash: varchar('otp_hash', { length: 64 }).notNull(),
    attempts: integer('attempts').default(0).notNull(),
    maxAttempts: integer('max_attempts').default(5).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('password_reset_otps_email_created_idx').on(table.email, table.createdAt),
    index('password_reset_otps_expires_idx').on(table.expiresAt),
  ],
);

/**
 * Server-persisted frontend CMS configuration for /Edit visual customizer.
 * Strict Zod schema validates every text field, hex color, and safe URL.
 */
export const siteConfig = pgTable('site_config', {
  id: varchar('id', { length: 32 }).primaryKey().default('default'),
  configJson: jsonb('config_json').$type<Record<string, unknown>>().notNull().default({}),
  version: integer('version').default(1).notNull(),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
