import { z } from 'zod';
import { LOCKED_CITY } from '../constants/city.ts';
import {
  BED_STATUSES,
  GENDER_POLICIES,
  PG_BADGES,
  PG_CATEGORY_TAGS,
  SHARING_TYPES,
  VERIFICATION_STATUSES,
} from '../constants/status.ts';
import { ahmedabadCitySchema, uuidSchema } from './common.ts';

export const ahmedabadPincodeSchema = z
  .string()
  .trim()
  .regex(/^38[0-2]\d{3}$/, 'Enter a valid Ahmedabad pincode (380xxx–382xxx)');

export const pgSearchQuerySchema = z
  .object({
    city: ahmedabadCitySchema.optional(),
    q: z.string().trim().max(80).optional(),
    locality: z.string().trim().max(64).optional(),
    gender: z.enum([...GENDER_POLICIES, 'any']).optional(),
    sharing: z.enum([...SHARING_TYPES, 'any']).optional(),
    category: z.enum(PG_CATEGORY_TAGS).optional(),
    minRentPaise: z.coerce.number().int().min(0).optional(),
    maxRentPaise: z.coerce.number().int().min(0).optional(),
    amenities: z.string().max(300).optional(),
    featured: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    sort: z.enum(['featured', 'price_asc', 'price_desc', 'rating_desc', 'newest']).default('featured'),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    cursor: z.string().max(512).optional(),
  })
  .refine(
    (v) => v.city === undefined || v.city === LOCKED_CITY,
    { message: `Only ${LOCKED_CITY} listings are supported in v1`, path: ['city'] },
  );
export type PgSearchQuery = z.infer<typeof pgSearchQuerySchema>;

export const foodMenuDaySchema = z.object({
  day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
  breakfast: z.string().max(120).optional(),
  lunch: z.string().max(160).optional(),
  dinner: z.string().max(160).optional(),
});

export const nearbyLandmarkSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(['college', 'metro', 'it_park', 'hospital', 'market', 'bus_stop']),
  distanceKm: z.number().min(0).max(30),
});

export const createPgSchema = z.object({
  city: ahmedabadCitySchema,
  localityId: uuidSchema,
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(2000),
  addressLine: z.string().trim().min(5).max(240),
  pincode: ahmedabadPincodeSchema,
  latitude: z.number().min(22.85).max(23.25).optional(),
  longitude: z.number().min(72.4).max(72.8).optional(),
  genderPolicy: z.enum(GENDER_POLICIES),
  categoryTags: z.array(z.enum(PG_CATEGORY_TAGS)).max(5).default([]),
  foodAvailable: z.boolean().default(true),
  foodMenu: z.array(foodMenuDaySchema).max(7).default([]),
  houseRules: z.array(z.string().trim().min(2).max(160)).max(20).default([]),
  nearbyLandmarks: z.array(nearbyLandmarkSchema).max(15).default([]),
  amenityIds: z.array(uuidSchema).max(25).default([]),
});
export type CreatePgInput = z.infer<typeof createPgSchema>;

export const updatePgSchema = createPgSchema.partial().omit({ city: true }).extend({
  city: ahmedabadCitySchema.optional(),
  isActive: z.boolean().optional(),
});

export const createRoomTypeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  sharingType: z.enum(SHARING_TYPES),
  monthlyRentPaise: z.number().int().min(100_000).max(10_000_000),
  securityDepositPaise: z.number().int().min(0).max(30_000_000),
  acIncluded: z.boolean().default(false),
  foodIncluded: z.boolean().default(true),
  attachedBath: z.boolean().default(true),
  lockInMonths: z.number().int().min(0).max(24).default(1),
  noticePeriodDays: z.number().int().min(0).max(90).default(30),
});

export const createBedSchema = z.object({
  roomTypeId: uuidSchema,
  roomNumber: z.string().trim().min(1).max(20),
  bedCode: z.string().trim().min(1).max(20),
  floorNumber: z.number().int().min(0).max(40).default(1),
});

export const updateBedStatusSchema = z.object({
  status: z.enum(BED_STATUSES),
});

export const adminVerifyPgSchema = z.object({
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  badge: z.enum(PG_BADGES).optional(),
  note: z.string().trim().max(500).optional(),
});

export const adminFeaturePgSchema = z.object({
  isFeatured: z.boolean(),
  featuredRank: z.number().int().min(0).max(999).default(100),
});
