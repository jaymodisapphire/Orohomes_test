CREATE TYPE "public"."ahmedabad_zone" AS ENUM('West', 'North-West', 'East', 'North', 'Central', 'South');--> statement-breakpoint
CREATE TYPE "public"."bed_status" AS ENUM('available', 'reserved', 'occupied', 'maintenance');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('pending_payment', 'reserved', 'checked_in', 'checked_out', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."client_platform" AS ENUM('web', 'ios', 'android');--> statement-breakpoint
CREATE TYPE "public"."cms_placement" AS ENUM('hero', 'promo_strip', 'announcement');--> statement-breakpoint
CREATE TYPE "public"."dispute_status" AS ENUM('open', 'investigating', 'resolved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."gender_policy" AS ENUM('boys', 'girls', 'co_living');--> statement-breakpoint
CREATE TYPE "public"."kyc_status" AS ENUM('pending', 'verified', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."moderation_status" AS ENUM('published', 'hidden', 'flagged');--> statement-breakpoint
CREATE TYPE "public"."payment_kind" AS ENUM('reservation', 'deposit', 'monthly_rent', 'refund');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('initiated', 'captured', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."payout_status" AS ENUM('pending', 'approved', 'paid', 'on_hold');--> statement-breakpoint
CREATE TYPE "public"."pg_badge" AS ENUM('none', 'new', 'popular', 'premium');--> statement-breakpoint
CREATE TYPE "public"."role_name" AS ENUM('user', 'owner', 'caretaker', 'admin', 'super_admin');--> statement-breakpoint
CREATE TYPE "public"."sharing_type" AS ENUM('single', 'double', 'triple', 'dorm');--> statement-breakpoint
CREATE TYPE "public"."ticket_status" AS ENUM('new', 'assigned', 'contacted', 'matched', 'closed');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('draft', 'pending', 'verified', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."visit_status" AS ENUM('pending', 'confirmed', 'completed', 'cancelled', 'no_show');--> statement-breakpoint
CREATE TABLE "owner_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"business_name" varchar(140) NOT NULL,
	"pan_masked" varchar(16),
	"gst_number" varchar(20),
	"kyc_status" "kyc_status" DEFAULT 'pending' NOT NULL,
	"kyc_doc_key" text,
	"payout_account_ref" varchar(120),
	"commission_bps" integer DEFAULT 1000 NOT NULL,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "owner_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "pg_caretakers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pg_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"permissions_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"platform" "client_platform" DEFAULT 'web' NOT NULL,
	"user_agent" text,
	"ip_address" varchar(64),
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"replaced_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" "role_name" NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"user_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"granted_by" uuid,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_roles_user_id_role_id_pk" PRIMARY KEY("user_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"email" varchar(160) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"password_hash" text NOT NULL,
	"avatar_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"email_verified_at" timestamp with time zone,
	"phone_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ahmedabad_localities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city" varchar(32) DEFAULT 'Ahmedabad' NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"zone" "ahmedabad_zone" NOT NULL,
	"pincode" varchar(6) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"is_popular" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 100 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ahmedabad_localities_city_check" CHECK ("ahmedabad_localities"."city" = 'Ahmedabad')
);
--> statement-breakpoint
CREATE TABLE "amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(60) NOT NULL,
	"label" varchar(80) NOT NULL,
	"icon_name" varchar(60) NOT NULL,
	"is_top" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "beds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_type_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"room_number" varchar(20) NOT NULL,
	"bed_code" varchar(20) NOT NULL,
	"floor_number" integer DEFAULT 1 NOT NULL,
	"status" "bed_status" DEFAULT 'available' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pg_amenities" (
	"pg_id" uuid NOT NULL,
	"amenity_id" uuid NOT NULL,
	CONSTRAINT "pg_amenities_pg_id_amenity_id_pk" PRIMARY KEY("pg_id","amenity_id")
);
--> statement-breakpoint
CREATE TABLE "pg_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pg_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"cdn_url" text NOT NULL,
	"alt_text" varchar(160) NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"blurhash" varchar(64),
	"is_cover" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pg_properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"locality_id" uuid NOT NULL,
	"city" varchar(32) DEFAULT 'Ahmedabad' NOT NULL,
	"name" varchar(140) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"description" text NOT NULL,
	"address_line" varchar(240) NOT NULL,
	"pincode" varchar(6) NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"gender_policy" "gender_policy" NOT NULL,
	"category_tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"badge" "pg_badge" DEFAULT 'none' NOT NULL,
	"starting_rent_paise" integer DEFAULT 0 NOT NULL,
	"available_beds_count" integer DEFAULT 0 NOT NULL,
	"food_available" boolean DEFAULT true NOT NULL,
	"food_menu_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"house_rules_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"nearby_landmarks_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"verification_status" "verification_status" DEFAULT 'pending' NOT NULL,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"is_featured" boolean DEFAULT false NOT NULL,
	"featured_rank" integer DEFAULT 100 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"rating_avg" numeric(3, 2) DEFAULT '0.00' NOT NULL,
	"review_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "pg_properties_city_ahmedabad_check" CHECK ("pg_properties"."city" = 'Ahmedabad'),
	CONSTRAINT "pg_properties_rent_non_negative_check" CHECK ("pg_properties"."starting_rent_paise" >= 0),
	CONSTRAINT "pg_properties_beds_non_negative_check" CHECK ("pg_properties"."available_beds_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "room_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pg_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"sharing_type" "sharing_type" NOT NULL,
	"monthly_rent_paise" integer NOT NULL,
	"security_deposit_paise" integer NOT NULL,
	"ac_included" boolean DEFAULT false NOT NULL,
	"food_included" boolean DEFAULT true NOT NULL,
	"attached_bath" boolean DEFAULT true NOT NULL,
	"lock_in_months" integer DEFAULT 1 NOT NULL,
	"notice_period_days" integer DEFAULT 30 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_types_rent_positive_check" CHECK ("room_types"."monthly_rent_paise" > 0),
	CONSTRAINT "room_types_deposit_non_negative_check" CHECK ("room_types"."security_deposit_paise" >= 0)
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_code" varchar(32) NOT NULL,
	"user_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"room_type_id" uuid NOT NULL,
	"bed_id" uuid NOT NULL,
	"check_in_date" date NOT NULL,
	"check_out_date" date,
	"monthly_rent_paise" integer NOT NULL,
	"deposit_paise" integer NOT NULL,
	"discount_paise" integer DEFAULT 0 NOT NULL,
	"payable_now_paise" integer NOT NULL,
	"kyc_doc_key" text,
	"agreement_doc_key" text,
	"status" "booking_status" DEFAULT 'reserved' NOT NULL,
	"hold_expires_at" timestamp with time zone,
	"checked_in_at" timestamp with time zone,
	"checked_out_at" timestamp with time zone,
	"cancelled_reason" text,
	"idempotency_key" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disputes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"payment_id" uuid,
	"raised_by" uuid NOT NULL,
	"assigned_admin_id" uuid,
	"category" varchar(60) NOT NULL,
	"description" text NOT NULL,
	"resolution_note" text,
	"refund_amount_paise" integer DEFAULT 0 NOT NULL,
	"status" "dispute_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "payment_kind" NOT NULL,
	"amount_paise" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"provider" varchar(32) DEFAULT 'manual_upi' NOT NULL,
	"provider_order_id" varchar(120),
	"provider_payment_id" varchar(120),
	"status" "payment_status" DEFAULT 'initiated' NOT NULL,
	"idempotency_key" varchar(128),
	"meta_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_currency_inr_check" CHECK ("payments"."currency" = 'INR'),
	CONSTRAINT "payments_amount_positive_check" CHECK ("payments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"gross_paise" integer NOT NULL,
	"commission_paise" integer NOT NULL,
	"tds_paise" integer DEFAULT 0 NOT NULL,
	"adjustments_paise" integer DEFAULT 0 NOT NULL,
	"net_paise" integer NOT NULL,
	"status" "payout_status" DEFAULT 'pending' NOT NULL,
	"utr_reference" varchar(80),
	"reconciled_by" uuid,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payouts_net_reconcile_check" CHECK ("payouts"."net_paise" = "payouts"."gross_paise" - "payouts"."commission_paise" - "payouts"."tds_paise" + "payouts"."adjustments_paise")
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"preferred_date" date NOT NULL,
	"time_slot" varchar(20) NOT NULL,
	"visitor_note" text,
	"status" "visit_status" DEFAULT 'pending' NOT NULL,
	"handled_by" uuid,
	"owner_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wishlists" (
	"user_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlists_user_id_pg_id_pk" PRIMARY KEY("user_id","pg_id")
);
--> statement-breakpoint
CREATE TABLE "assistance_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"contact_name" varchar(120) NOT NULL,
	"contact_phone" varchar(20) NOT NULL,
	"preferred_locality_id" uuid,
	"budget_max_paise" integer,
	"gender_policy" "gender_policy",
	"sharing_type" "sharing_type",
	"move_in_date" date,
	"notes" text,
	"status" "ticket_status" DEFAULT 'new' NOT NULL,
	"assigned_admin_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"correlation_id" varchar(64) NOT NULL,
	"actor_id" uuid,
	"actor_role" varchar(40),
	"action" varchar(80) NOT NULL,
	"entity_type" varchar(60) NOT NULL,
	"entity_id" varchar(80) NOT NULL,
	"ip_address" varchar(64),
	"user_agent" text,
	"before_json" jsonb,
	"after_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_banners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"placement" "cms_placement" NOT NULL,
	"title" varchar(140) NOT NULL,
	"subtitle" varchar(240),
	"cta_label" varchar(60),
	"cta_href" varchar(240),
	"image_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "idempotency_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"key" varchar(128) NOT NULL,
	"method" varchar(12) NOT NULL,
	"path" varchar(240) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"status_code" integer,
	"response_json" jsonb,
	"locked_until" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pg_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"cleanliness" integer,
	"food" integer,
	"safety" integer,
	"comment" text NOT NULL,
	"moderation_status" "moderation_status" DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "reviews_rating_range_check" CHECK ("reviews"."rating" BETWEEN 1 AND 5)
);
--> statement-breakpoint
ALTER TABLE "owner_profiles" ADD CONSTRAINT "owner_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_profiles" ADD CONSTRAINT "owner_profiles_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_caretakers" ADD CONSTRAINT "pg_caretakers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beds" ADD CONSTRAINT "beds_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beds" ADD CONSTRAINT "beds_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_amenities" ADD CONSTRAINT "pg_amenities_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_amenities" ADD CONSTRAINT "pg_amenities_amenity_id_amenities_id_fk" FOREIGN KEY ("amenity_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_images" ADD CONSTRAINT "pg_images_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_properties" ADD CONSTRAINT "pg_properties_owner_id_owner_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."owner_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_properties" ADD CONSTRAINT "pg_properties_locality_id_ahmedabad_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."ahmedabad_localities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pg_properties" ADD CONSTRAINT "pg_properties_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_types" ADD CONSTRAINT "room_types_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_bed_id_beds_id_fk" FOREIGN KEY ("bed_id") REFERENCES "public"."beds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_raised_by_users_id_fk" FOREIGN KEY ("raised_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_assigned_admin_id_users_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_owner_id_owner_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."owner_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_reconciled_by_users_id_fk" FOREIGN KEY ("reconciled_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_handled_by_users_id_fk" FOREIGN KEY ("handled_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assistance_tickets" ADD CONSTRAINT "assistance_tickets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assistance_tickets" ADD CONSTRAINT "assistance_tickets_preferred_locality_id_ahmedabad_localities_id_fk" FOREIGN KEY ("preferred_locality_id") REFERENCES "public"."ahmedabad_localities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assistance_tickets" ADD CONSTRAINT "assistance_tickets_assigned_admin_id_users_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "owner_profiles_kyc_idx" ON "owner_profiles" USING btree ("kyc_status");--> statement-breakpoint
CREATE UNIQUE INDEX "pg_caretakers_pg_user_uniq" ON "pg_caretakers" USING btree ("pg_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "refresh_tokens_hash_uniq" ON "refresh_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_active_idx" ON "refresh_tokens" USING btree ("user_id","revoked_at");--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_idx" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_active_uniq" ON "users" USING btree ("email") WHERE "users"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "users_phone_active_uniq" ON "users" USING btree ("phone") WHERE "users"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "ahmedabad_localities_slug_uniq" ON "ahmedabad_localities" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "ahmedabad_localities_popular_idx" ON "ahmedabad_localities" USING btree ("is_popular","display_order");--> statement-breakpoint
CREATE UNIQUE INDEX "amenities_slug_uniq" ON "amenities" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "beds_pg_room_code_uniq" ON "beds" USING btree ("pg_id","room_number","bed_code");--> statement-breakpoint
CREATE INDEX "beds_pg_room_status_idx" ON "beds" USING btree ("pg_id","room_type_id","status");--> statement-breakpoint
CREATE INDEX "pg_amenities_amenity_idx" ON "pg_amenities" USING btree ("amenity_id","pg_id");--> statement-breakpoint
CREATE INDEX "pg_images_pg_sort_idx" ON "pg_images" USING btree ("pg_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "pg_properties_slug_uniq" ON "pg_properties" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "pg_properties_search_idx" ON "pg_properties" USING btree ("verification_status","is_active","locality_id","gender_policy","starting_rent_paise");--> statement-breakpoint
CREATE INDEX "pg_properties_featured_idx" ON "pg_properties" USING btree ("is_featured","featured_rank") WHERE "pg_properties"."verification_status" = 'verified' AND "pg_properties"."is_active" = true AND "pg_properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "pg_properties_owner_idx" ON "pg_properties" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "room_types_pg_sharing_idx" ON "room_types" USING btree ("pg_id","sharing_type","is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_code_uniq" ON "bookings" USING btree ("booking_code");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_active_bed_uniq" ON "bookings" USING btree ("bed_id") WHERE "bookings"."status" IN ('pending_payment', 'reserved', 'checked_in');--> statement-breakpoint
CREATE INDEX "bookings_user_created_idx" ON "bookings" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "bookings_pg_status_idx" ON "bookings" USING btree ("pg_id","status");--> statement-breakpoint
CREATE INDEX "disputes_status_created_idx" ON "disputes" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_payment_uniq" ON "payments" USING btree ("provider_payment_id") WHERE "payments"."provider_payment_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "payments_booking_status_idx" ON "payments" USING btree ("booking_id","status");--> statement-breakpoint
CREATE INDEX "payouts_owner_status_idx" ON "payouts" USING btree ("owner_id","status");--> statement-breakpoint
CREATE INDEX "visits_pg_status_date_idx" ON "visits" USING btree ("pg_id","status","preferred_date");--> statement-breakpoint
CREATE INDEX "visits_user_created_idx" ON "visits" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "assistance_tickets_status_admin_idx" ON "assistance_tickets" USING btree ("status","assigned_admin_id");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_created_idx" ON "audit_logs" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "cms_banners_active_idx" ON "cms_banners" USING btree ("placement","is_active","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_keys_scope_uniq" ON "idempotency_keys" USING btree ("user_id","key","method","path");--> statement-breakpoint
CREATE INDEX "idempotency_keys_expires_idx" ON "idempotency_keys" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "reviews_pg_status_created_idx" ON "reviews" USING btree ("pg_id","moderation_status","created_at");--> statement-breakpoint
ALTER TABLE "pg_caretakers" ADD CONSTRAINT "pg_caretakers_pg_id_pg_properties_id_fk" FOREIGN KEY ("pg_id") REFERENCES "public"."pg_properties"("id") ON DELETE cascade ON UPDATE no action;