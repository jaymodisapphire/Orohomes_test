import { z } from 'zod';
import { LOCKED_CITY } from '../constants/city.ts';

export const uuidSchema = z.string().uuid('Invalid UUID identifier');

export const ahmedabadCitySchema = z
  .literal(LOCKED_CITY, {
    errorMap: () => ({
      message: `ORO HOME operates exclusively in ${LOCKED_CITY}, Gujarat.`,
    }),
  })
  .default(LOCKED_CITY);

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
  .transform((val) => (val.startsWith('+91') ? val : `+91${val}`));

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(160);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(12),
  cursor: z.string().max(512).optional(),
});

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
  meta?: {
    correlationId: string;
    nextCursor?: string | null;
    cache?: 'HIT' | 'MISS' | 'BYPASS';
    total?: number;
  };
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    correlationId: string;
  };
}
