import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { ownerProfiles, users } from './auth.ts';
import {
  ahmedabadZoneEnum,
  bedStatusEnum,
  genderPolicyEnum,
  pgBadgeEnum,
  sharingTypeEnum,
  verificationStatusEnum,
} from './enums.ts';

export interface FoodMenuDay {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  breakfast?: string;
  lunch?: string;
  dinner?: string;
}

export interface NearbyLandmark {
  name: string;
  category: 'college' | 'metro' | 'it_park' | 'hospital' | 'market' | 'bus_stop';
  distanceKm: number;
}

export const ahmedabadLocalities = pgTable(
  'ahmedabad_localities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    city: varchar('city', { length: 32 }).default('Ahmedabad').notNull(),
    name: varchar('name', { length: 80 }).notNull(),
    slug: varchar('slug', { length: 80 }).notNull(),
    zone: ahmedabadZoneEnum('zone').notNull(),
    pincode: varchar('pincode', { length: 6 }).notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    isPopular: boolean('is_popular').default(false).notNull(),
    displayOrder: integer('display_order').default(100).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('ahmedabad_localities_city_check', sql`${table.city} = 'Ahmedabad'`),
    uniqueIndex('ahmedabad_localities_slug_uniq').on(table.slug),
    index('ahmedabad_localities_popular_idx').on(table.isPopular, table.displayOrder),
  ],
);

export const amenities = pgTable(
  'amenities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 60 }).notNull(),
    label: varchar('label', { length: 80 }).notNull(),
    iconName: varchar('icon_name', { length: 60 }).notNull(),
    isTop: boolean('is_top').default(false).notNull(),
    sortOrder: integer('sort_order').default(100).notNull(),
  },
  (table) => [uniqueIndex('amenities_slug_uniq').on(table.slug)],
);

export const pgProperties = pgTable(
  'pg_properties',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => ownerProfiles.id, { onDelete: 'restrict' }),
    localityId: uuid('locality_id')
      .notNull()
      .references(() => ahmedabadLocalities.id, { onDelete: 'restrict' }),
    city: varchar('city', { length: 32 }).default('Ahmedabad').notNull(),
    name: varchar('name', { length: 140 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull(),
    description: text('description').notNull(),
    addressLine: varchar('address_line', { length: 240 }).notNull(),
    pincode: varchar('pincode', { length: 6 }).notNull(),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    genderPolicy: genderPolicyEnum('gender_policy').notNull(),
    categoryTags: text('category_tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    badge: pgBadgeEnum('badge').default('none').notNull(),
    startingRentPaise: integer('starting_rent_paise').default(0).notNull(),
    availableBedsCount: integer('available_beds_count').default(0).notNull(),
    foodAvailable: boolean('food_available').default(true).notNull(),
    foodMenuJson: jsonb('food_menu_json').$type<FoodMenuDay[]>().notNull().default([]),
    houseRulesJson: jsonb('house_rules_json').$type<string[]>().notNull().default([]),
    nearbyLandmarksJson: jsonb('nearby_landmarks_json')
      .$type<NearbyLandmark[]>()
      .notNull()
      .default([]),
    verificationStatus: verificationStatusEnum('verification_status').default('pending').notNull(),
    verifiedBy: uuid('verified_by').references(() => users.id, { onDelete: 'set null' }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    isFeatured: boolean('is_featured').default(false).notNull(),
    featuredRank: integer('featured_rank').default(100).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }).default('0.00').notNull(),
    reviewCount: integer('review_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    // HARD INVARIANT: ORO HOME v1 is exclusively Ahmedabad, Gujarat.
    check('pg_properties_city_ahmedabad_check', sql`${table.city} = 'Ahmedabad'`),
    check('pg_properties_rent_non_negative_check', sql`${table.startingRentPaise} >= 0`),
    check('pg_properties_beds_non_negative_check', sql`${table.availableBedsCount} >= 0`),
    uniqueIndex('pg_properties_slug_uniq').on(table.slug),
    index('pg_properties_search_idx').on(
      table.verificationStatus,
      table.isActive,
      table.localityId,
      table.genderPolicy,
      table.startingRentPaise,
    ),
    index('pg_properties_featured_idx')
      .on(table.isFeatured, table.featuredRank)
      .where(
        sql`${table.verificationStatus} = 'verified' AND ${table.isActive} = true AND ${table.deletedAt} IS NULL`,
      ),
    index('pg_properties_owner_idx').on(table.ownerId),
  ],
);

export const pgImages = pgTable(
  'pg_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    storageKey: text('storage_key').notNull(),
    cdnUrl: text('cdn_url').notNull(),
    altText: varchar('alt_text', { length: 160 }).notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    blurhash: varchar('blurhash', { length: 64 }),
    isCover: boolean('is_cover').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
  },
  (table) => [index('pg_images_pg_sort_idx').on(table.pgId, table.sortOrder)],
);

export const pgAmenities = pgTable(
  'pg_amenities',
  {
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    amenityId: uuid('amenity_id')
      .notNull()
      .references(() => amenities.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.pgId, table.amenityId] }),
    index('pg_amenities_amenity_idx').on(table.amenityId, table.pgId),
  ],
);

export const roomTypes = pgTable(
  'room_types',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 80 }).notNull(),
    sharingType: sharingTypeEnum('sharing_type').notNull(),
    monthlyRentPaise: integer('monthly_rent_paise').notNull(),
    securityDepositPaise: integer('security_deposit_paise').notNull(),
    acIncluded: boolean('ac_included').default(false).notNull(),
    foodIncluded: boolean('food_included').default(true).notNull(),
    attachedBath: boolean('attached_bath').default(true).notNull(),
    lockInMonths: integer('lock_in_months').default(1).notNull(),
    noticePeriodDays: integer('notice_period_days').default(30).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('room_types_rent_positive_check', sql`${table.monthlyRentPaise} > 0`),
    check('room_types_deposit_non_negative_check', sql`${table.securityDepositPaise} >= 0`),
    index('room_types_pg_sharing_idx').on(table.pgId, table.sharingType, table.isActive),
  ],
);

export const beds = pgTable(
  'beds',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roomTypeId: uuid('room_type_id')
      .notNull()
      .references(() => roomTypes.id, { onDelete: 'cascade' }),
    pgId: uuid('pg_id')
      .notNull()
      .references(() => pgProperties.id, { onDelete: 'cascade' }),
    roomNumber: varchar('room_number', { length: 20 }).notNull(),
    bedCode: varchar('bed_code', { length: 20 }).notNull(),
    floorNumber: integer('floor_number').default(1).notNull(),
    status: bedStatusEnum('status').default('available').notNull(),
    version: integer('version').default(1).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('beds_pg_room_code_uniq').on(table.pgId, table.roomNumber, table.bedCode),
    index('beds_pg_room_status_idx').on(table.pgId, table.roomTypeId, table.status),
  ],
);
