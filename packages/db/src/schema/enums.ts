import { pgEnum } from 'drizzle-orm/pg-core';

export const roleNameEnum = pgEnum('role_name', [
  'user',
  'owner',
  'caretaker',
  'admin',
  'super_admin',
]);

export const clientPlatformEnum = pgEnum('client_platform', ['web', 'ios', 'android']);

export const kycStatusEnum = pgEnum('kyc_status', ['pending', 'verified', 'rejected']);

export const ahmedabadZoneEnum = pgEnum('ahmedabad_zone', [
  'West',
  'North-West',
  'East',
  'North',
  'Central',
  'South',
]);

export const genderPolicyEnum = pgEnum('gender_policy', ['boys', 'girls', 'co_living']);

export const sharingTypeEnum = pgEnum('sharing_type', ['single', 'double', 'triple', 'dorm']);

export const pgBadgeEnum = pgEnum('pg_badge', ['none', 'new', 'popular', 'premium']);

export const verificationStatusEnum = pgEnum('verification_status', [
  'draft',
  'pending',
  'verified',
  'rejected',
  'suspended',
]);

export const bedStatusEnum = pgEnum('bed_status', [
  'available',
  'reserved',
  'occupied',
  'maintenance',
]);

export const visitStatusEnum = pgEnum('visit_status', [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
]);

export const bookingStatusEnum = pgEnum('booking_status', [
  'pending_payment',
  'reserved',
  'checked_in',
  'checked_out',
  'cancelled',
  'refunded',
]);

export const paymentKindEnum = pgEnum('payment_kind', [
  'reservation',
  'deposit',
  'monthly_rent',
  'refund',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'initiated',
  'captured',
  'failed',
  'refunded',
]);

export const payoutStatusEnum = pgEnum('payout_status', [
  'pending',
  'approved',
  'paid',
  'on_hold',
]);

export const disputeStatusEnum = pgEnum('dispute_status', [
  'open',
  'investigating',
  'resolved',
  'rejected',
]);

export const ticketStatusEnum = pgEnum('ticket_status', [
  'new',
  'assigned',
  'contacted',
  'matched',
  'closed',
]);

export const moderationStatusEnum = pgEnum('moderation_status', [
  'published',
  'hidden',
  'flagged',
]);

export const cmsPlacementEnum = pgEnum('cms_placement', ['hero', 'promo_strip', 'announcement']);
