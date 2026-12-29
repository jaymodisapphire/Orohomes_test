export const GENDER_POLICIES = ['boys', 'girls', 'co_living'] as const;
export type GenderPolicy = (typeof GENDER_POLICIES)[number];

export const SHARING_TYPES = ['single', 'double', 'triple', 'dorm'] as const;
export type SharingType = (typeof SHARING_TYPES)[number];

export const PG_BADGES = ['none', 'new', 'popular', 'premium'] as const;
export type PgBadge = (typeof PG_BADGES)[number];

export const VERIFICATION_STATUSES = [
  'draft',
  'pending',
  'verified',
  'rejected',
  'suspended',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const KYC_STATUSES = ['pending', 'verified', 'rejected'] as const;
export type KycStatus = (typeof KYC_STATUSES)[number];

export const BED_STATUSES = ['available', 'reserved', 'occupied', 'maintenance'] as const;
export type BedStatus = (typeof BED_STATUSES)[number];

export const VISIT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const BOOKING_STATUSES = [
  'pending_payment',
  'reserved',
  'checked_in',
  'checked_out',
  'cancelled',
  'refunded',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_KINDS = ['reservation', 'deposit', 'monthly_rent', 'refund'] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const PAYMENT_STATUSES = ['initiated', 'captured', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYOUT_STATUSES = ['pending', 'approved', 'paid', 'on_hold'] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const DISPUTE_STATUSES = ['open', 'investigating', 'resolved', 'rejected'] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export const TICKET_STATUSES = ['new', 'assigned', 'contacted', 'matched', 'closed'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const MODERATION_STATUSES = ['published', 'hidden', 'flagged'] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const CLIENT_PLATFORMS = ['web', 'ios', 'android'] as const;
export type ClientPlatform = (typeof CLIENT_PLATFORMS)[number];

export const PG_CATEGORY_TAGS = ['boys', 'girls', 'co_living', 'luxury', 'short_stay'] as const;
export type PgCategoryTag = (typeof PG_CATEGORY_TAGS)[number];
