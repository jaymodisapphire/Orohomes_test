/**
 * Complete PostgreSQL DDL mirroring packages/db/src/schema/*.ts.
 * Used for zero-dependency PGlite integration tests and fresh environment bootstrap.
 * Production migrations should be managed via `drizzle-kit generate` + `db:migrate`.
 */
export const ORO_HOME_SCHEMA_SQL = `
DO $$ BEGIN CREATE TYPE role_name AS ENUM ('user','owner','caretaker','admin','super_admin'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE client_platform AS ENUM ('web','ios','android'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE kyc_status AS ENUM ('pending','verified','rejected'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE ahmedabad_zone AS ENUM ('West','North-West','East','North','Central','South'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE gender_policy AS ENUM ('boys','girls','co_living'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE sharing_type AS ENUM ('single','double','triple','dorm'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE pg_badge AS ENUM ('none','new','popular','premium'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE verification_status AS ENUM ('draft','pending','verified','rejected','suspended'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE bed_status AS ENUM ('available','reserved','occupied','maintenance'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE visit_status AS ENUM ('pending','confirmed','completed','cancelled','no_show'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE booking_status AS ENUM ('pending_payment','reserved','checked_in','checked_out','cancelled','refunded'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_kind AS ENUM ('reservation','deposit','monthly_rent','refund'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_status AS ENUM ('initiated','captured','failed','refunded'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payout_status AS ENUM ('pending','approved','paid','on_hold'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE dispute_status AS ENUM ('open','investigating','resolved','rejected'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE ticket_status AS ENUM ('new','assigned','contacted','matched','closed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE moderation_status AS ENUM ('published','hidden','flagged'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE cms_placement AS ENUM ('hero','promo_strip','announcement'); EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name role_name NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(120) NOT NULL,
  email varchar(160) NOT NULL,
  phone varchar(20) NOT NULL,
  password_hash text NOT NULL,
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_active_uniq ON users(email) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_phone_active_uniq ON users(phone) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS user_roles (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  granted_by uuid REFERENCES users(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id uuid NOT NULL,
  token_hash varchar(64) NOT NULL,
  platform client_platform NOT NULL DEFAULT 'web',
  user_agent text,
  ip_address varchar(64),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  replaced_by_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS refresh_tokens_hash_uniq ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS refresh_tokens_user_active_idx ON refresh_tokens(user_id, revoked_at);
CREATE INDEX IF NOT EXISTS refresh_tokens_family_idx ON refresh_tokens(family_id);

CREATE TABLE IF NOT EXISTS owner_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name varchar(140) NOT NULL,
  pan_masked varchar(16),
  gst_number varchar(20),
  kyc_status kyc_status NOT NULL DEFAULT 'pending',
  kyc_doc_key text,
  payout_account_ref varchar(120),
  commission_bps integer NOT NULL DEFAULT 1000,
  verified_by uuid REFERENCES users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS owner_profiles_kyc_idx ON owner_profiles(kyc_status);

CREATE TABLE IF NOT EXISTS ahmedabad_localities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city varchar(32) NOT NULL DEFAULT 'Ahmedabad',
  name varchar(80) NOT NULL,
  slug varchar(80) NOT NULL,
  zone ahmedabad_zone NOT NULL,
  pincode varchar(6) NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  is_popular boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ahmedabad_localities_city_check CHECK (city = 'Ahmedabad')
);
CREATE UNIQUE INDEX IF NOT EXISTS ahmedabad_localities_slug_uniq ON ahmedabad_localities(slug);
CREATE INDEX IF NOT EXISTS ahmedabad_localities_popular_idx ON ahmedabad_localities(is_popular, display_order);

CREATE TABLE IF NOT EXISTS amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(60) NOT NULL,
  label varchar(80) NOT NULL,
  icon_name varchar(60) NOT NULL,
  is_top boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 100
);
CREATE UNIQUE INDEX IF NOT EXISTS amenities_slug_uniq ON amenities(slug);

CREATE TABLE IF NOT EXISTS pg_properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES owner_profiles(id) ON DELETE RESTRICT,
  locality_id uuid NOT NULL REFERENCES ahmedabad_localities(id) ON DELETE RESTRICT,
  city varchar(32) NOT NULL DEFAULT 'Ahmedabad',
  name varchar(140) NOT NULL,
  slug varchar(160) NOT NULL,
  description text NOT NULL,
  address_line varchar(240) NOT NULL,
  pincode varchar(6) NOT NULL,
  latitude double precision,
  longitude double precision,
  gender_policy gender_policy NOT NULL,
  category_tags text[] NOT NULL DEFAULT '{}'::text[],
  badge pg_badge NOT NULL DEFAULT 'none',
  starting_rent_paise integer NOT NULL DEFAULT 0,
  available_beds_count integer NOT NULL DEFAULT 0,
  food_available boolean NOT NULL DEFAULT true,
  food_menu_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  house_rules_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  nearby_landmarks_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verified_by uuid REFERENCES users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  featured_rank integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00,
  review_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT pg_properties_city_ahmedabad_check CHECK (city = 'Ahmedabad'),
  CONSTRAINT pg_properties_rent_non_negative_check CHECK (starting_rent_paise >= 0),
  CONSTRAINT pg_properties_beds_non_negative_check CHECK (available_beds_count >= 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS pg_properties_slug_uniq ON pg_properties(slug);
CREATE INDEX IF NOT EXISTS pg_properties_search_idx ON pg_properties(verification_status, is_active, locality_id, gender_policy, starting_rent_paise);
CREATE INDEX IF NOT EXISTS pg_properties_featured_idx ON pg_properties(is_featured, featured_rank) WHERE verification_status = 'verified' AND is_active = true AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS pg_properties_owner_idx ON pg_properties(owner_id);

CREATE TABLE IF NOT EXISTS pg_caretakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  permissions_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pg_caretakers_pg_user_uniq ON pg_caretakers(pg_id, user_id);

CREATE TABLE IF NOT EXISTS pg_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  cdn_url text NOT NULL,
  alt_text varchar(160) NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  blurhash varchar(64),
  is_cover boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pg_images_pg_sort_idx ON pg_images(pg_id, sort_order);

CREATE TABLE IF NOT EXISTS pg_amenities (
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  amenity_id uuid NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (pg_id, amenity_id)
);
CREATE INDEX IF NOT EXISTS pg_amenities_amenity_idx ON pg_amenities(amenity_id, pg_id);

CREATE TABLE IF NOT EXISTS room_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  name varchar(80) NOT NULL,
  sharing_type sharing_type NOT NULL,
  monthly_rent_paise integer NOT NULL,
  security_deposit_paise integer NOT NULL,
  ac_included boolean NOT NULL DEFAULT false,
  food_included boolean NOT NULL DEFAULT true,
  attached_bath boolean NOT NULL DEFAULT true,
  lock_in_months integer NOT NULL DEFAULT 1,
  notice_period_days integer NOT NULL DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT room_types_rent_positive_check CHECK (monthly_rent_paise > 0),
  CONSTRAINT room_types_deposit_non_negative_check CHECK (security_deposit_paise >= 0)
);
CREATE INDEX IF NOT EXISTS room_types_pg_sharing_idx ON room_types(pg_id, sharing_type, is_active);

CREATE TABLE IF NOT EXISTS beds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  room_number varchar(20) NOT NULL,
  bed_code varchar(20) NOT NULL,
  floor_number integer NOT NULL DEFAULT 1,
  status bed_status NOT NULL DEFAULT 'available',
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS beds_pg_room_code_uniq ON beds(pg_id, room_number, bed_code);
CREATE INDEX IF NOT EXISTS beds_pg_room_status_idx ON beds(pg_id, room_type_id, status);

CREATE TABLE IF NOT EXISTS wishlists (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, pg_id)
);

CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  preferred_date date NOT NULL,
  time_slot varchar(20) NOT NULL,
  visitor_note text,
  status visit_status NOT NULL DEFAULT 'pending',
  handled_by uuid REFERENCES users(id) ON DELETE SET NULL,
  owner_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS visits_pg_status_date_idx ON visits(pg_id, status, preferred_date);
CREATE INDEX IF NOT EXISTS visits_user_created_idx ON visits(user_id, created_at);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code varchar(32) NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE RESTRICT,
  room_type_id uuid NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
  bed_id uuid NOT NULL REFERENCES beds(id) ON DELETE RESTRICT,
  check_in_date date NOT NULL,
  check_out_date date,
  monthly_rent_paise integer NOT NULL,
  deposit_paise integer NOT NULL,
  discount_paise integer NOT NULL DEFAULT 0,
  payable_now_paise integer NOT NULL,
  kyc_doc_key text,
  agreement_doc_key text,
  status booking_status NOT NULL DEFAULT 'reserved',
  hold_expires_at timestamptz,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  cancelled_reason text,
  idempotency_key varchar(128),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_code_uniq ON bookings(booking_code);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_bed_uniq ON bookings(bed_id) WHERE status IN ('pending_payment','reserved','checked_in');
CREATE INDEX IF NOT EXISTS bookings_user_created_idx ON bookings(user_id, created_at);
CREATE INDEX IF NOT EXISTS bookings_pg_status_idx ON bookings(pg_id, status);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  kind payment_kind NOT NULL,
  amount_paise integer NOT NULL,
  currency varchar(3) NOT NULL DEFAULT 'INR',
  provider varchar(32) NOT NULL DEFAULT 'manual_upi',
  provider_order_id varchar(120),
  provider_payment_id varchar(120),
  status payment_status NOT NULL DEFAULT 'initiated',
  idempotency_key varchar(128),
  meta_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_currency_inr_check CHECK (currency = 'INR'),
  CONSTRAINT payments_amount_positive_check CHECK (amount_paise > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_payment_uniq ON payments(provider_payment_id) WHERE provider_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_booking_status_idx ON payments(booking_id, status);

CREATE TABLE IF NOT EXISTS payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES owner_profiles(id) ON DELETE RESTRICT,
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE RESTRICT,
  period_start date NOT NULL,
  period_end date NOT NULL,
  gross_paise integer NOT NULL,
  commission_paise integer NOT NULL,
  tds_paise integer NOT NULL DEFAULT 0,
  adjustments_paise integer NOT NULL DEFAULT 0,
  net_paise integer NOT NULL,
  status payout_status NOT NULL DEFAULT 'pending',
  utr_reference varchar(80),
  reconciled_by uuid REFERENCES users(id) ON DELETE SET NULL,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payouts_net_reconcile_check CHECK (net_paise = gross_paise - commission_paise - tds_paise + adjustments_paise)
);
CREATE INDEX IF NOT EXISTS payouts_owner_status_idx ON payouts(owner_id, status);

CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  raised_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_admin_id uuid REFERENCES users(id) ON DELETE SET NULL,
  category varchar(60) NOT NULL,
  description text NOT NULL,
  resolution_note text,
  refund_amount_paise integer NOT NULL DEFAULT 0,
  status dispute_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS disputes_status_created_idx ON disputes(status, created_at);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id uuid NOT NULL REFERENCES pg_properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  rating integer NOT NULL,
  cleanliness integer,
  food integer,
  safety integer,
  comment text NOT NULL,
  moderation_status moderation_status NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reviews_rating_range_check CHECK (rating BETWEEN 1 AND 5)
);
CREATE INDEX IF NOT EXISTS reviews_pg_status_created_idx ON reviews(pg_id, moderation_status, created_at);

CREATE TABLE IF NOT EXISTS assistance_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  contact_name varchar(120) NOT NULL,
  contact_phone varchar(20) NOT NULL,
  preferred_locality_id uuid REFERENCES ahmedabad_localities(id) ON DELETE SET NULL,
  budget_max_paise integer,
  gender_policy gender_policy,
  sharing_type sharing_type,
  move_in_date date,
  notes text,
  status ticket_status NOT NULL DEFAULT 'new',
  assigned_admin_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assistance_tickets_status_admin_idx ON assistance_tickets(status, assigned_admin_id);

CREATE TABLE IF NOT EXISTS cms_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement cms_placement NOT NULL,
  title varchar(140) NOT NULL,
  subtitle varchar(240),
  cta_label varchar(60),
  cta_href varchar(240),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_banners_active_idx ON cms_banners(placement, is_active, sort_order);

CREATE TABLE IF NOT EXISTS audit_logs (
  id bigserial PRIMARY KEY,
  correlation_id varchar(64) NOT NULL,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_role varchar(40),
  action varchar(80) NOT NULL,
  entity_type varchar(60) NOT NULL,
  entity_id varchar(80) NOT NULL,
  ip_address varchar(64),
  user_agent text,
  before_json jsonb,
  after_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_entity_created_idx ON audit_logs(entity_type, entity_id, created_at);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key varchar(128) NOT NULL,
  method varchar(12) NOT NULL,
  path varchar(240) NOT NULL,
  request_hash varchar(64) NOT NULL,
  status_code integer,
  response_json jsonb,
  locked_until timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idempotency_keys_scope_uniq ON idempotency_keys(user_id, key, method, path);
CREATE INDEX IF NOT EXISTS idempotency_keys_expires_idx ON idempotency_keys(expires_at);

CREATE TABLE IF NOT EXISTS password_reset_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email varchar(160) NOT NULL,
  otp_hash varchar(64) NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS password_reset_otps_email_created_idx ON password_reset_otps(email, created_at);
CREATE INDEX IF NOT EXISTS password_reset_otps_expires_idx ON password_reset_otps(expires_at);

CREATE TABLE IF NOT EXISTS site_config (
  id varchar(32) PRIMARY KEY DEFAULT 'default',
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
`;
