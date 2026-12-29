import { z } from 'zod';
import {
  GENDER_POLICIES,
  SHARING_TYPES,
  TICKET_STATUSES,
  VISIT_STATUSES,
} from '../constants/status.ts';
import { indianPhoneSchema, isoDateSchema, uuidSchema } from './common.ts';

export const createVisitSchema = z.object({
  pgId: uuidSchema,
  preferredDate: isoDateSchema,
  timeSlot: z.enum(['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00', '18:00-20:00']),
  visitorNote: z.string().trim().max(300).optional(),
});
export type CreateVisitInput = z.infer<typeof createVisitSchema>;

export const updateVisitStatusSchema = z.object({
  status: z.enum(VISIT_STATUSES),
  ownerNote: z.string().trim().max(300).optional(),
});

export const createBookingSchema = z.object({
  bedId: uuidSchema,
  checkInDate: isoDateSchema,
  checkOutDate: isoDateSchema.optional(),
  paymentProvider: z.enum(['manual_upi', 'razorpay']).default('manual_upi'),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const createReviewSchema = z.object({
  bookingId: uuidSchema,
  rating: z.number().int().min(1).max(5),
  cleanliness: z.number().int().min(1).max(5).optional(),
  food: z.number().int().min(1).max(5).optional(),
  safety: z.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(5).max(1000),
});

export const createAssistanceTicketSchema = z.object({
  contactName: z.string().trim().min(2).max(100),
  contactPhone: indianPhoneSchema,
  preferredLocalityId: uuidSchema.optional(),
  budgetMaxPaise: z.number().int().min(100_000).max(10_000_000).optional(),
  genderPolicy: z.enum(GENDER_POLICIES).optional(),
  sharingType: z.enum(SHARING_TYPES).optional(),
  moveInDate: isoDateSchema.optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateAssistanceTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES),
  assignedAdminId: uuidSchema.nullable().optional(),
});
