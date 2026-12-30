import { z } from 'zod';
import { CLIENT_PLATFORMS } from '../constants/status.ts';
import { ROLES } from '../constants/roles.ts';
import { emailSchema, indianPhoneSchema } from './common.ts';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one digit');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: indianPhoneSchema,
  password: passwordSchema,
  accountType: z.enum(['user', 'owner']).default('user'),
  platform: z.enum(CLIENT_PLATFORMS).default('web'),
  businessName: z.string().trim().min(2).max(120).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(128),
  platform: z.enum(CLIENT_PLATFORMS).default('web'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(512).optional(),
  platform: z.enum(CLIENT_PLATFORMS).default('web'),
});
export type RefreshInput = z.infer<typeof refreshSchema>;

export const otpRequestSchema = z.object({
  phone: indianPhoneSchema,
});

export const otpVerifySchema = z.object({
  phone: indianPhoneSchema,
  code: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  platform: z.enum(CLIENT_PLATFORMS).default('web'),
});

export const forgotPasswordRequestSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordVerifySchema = z.object({
  email: emailSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email'),
  newPassword: passwordSchema,
});

export const adminUnlockSchema = z.object({
  email: emailSchema.optional(),
  password: z.string().min(1, 'Admin password is required').max(128),
});

export const userSummarySchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  email: z.string().email(),
  phone: z.string(),
  roles: z.array(z.enum(ROLES)),
  ownerProfileId: z.string().uuid().nullable(),
});
export type UserSummaryDto = z.infer<typeof userSummarySchema>;
