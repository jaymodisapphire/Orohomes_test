import { hash } from '@node-rs/argon2';
import { ROLES } from '@oro/shared';
import { eq } from 'drizzle-orm';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import {
  ahmedabadLocalities,
  amenities,
  beds,
  cmsBanners,
  ownerProfiles,
  pgAmenities,
  pgCaretakers,
  pgImages,
  pgProperties,
  roles,
  roomTypes,
  userRoles,
  users,
} from '../schema/index.ts';
import { AHMEDABAD_LOCALITIES } from './ahmedabad-localities.ts';
import { AMENITIES } from './amenities.ts';
import { SEED_PGS, SEED_USERS } from './sample-data.ts';

export const DEV_SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD ?? 'OroHome@2026!';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seedDatabase(db: PgDatabase<any, any, any>, options?: { password?: string }) {
  const passwordHash = await hash(options?.password ?? DEV_SEED_PASSWORD, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    algorithm: 2, // Argon2id
  });

  // 1. Roles
  const roleMap = new Map<string, string>();
  for (const name of ROLES) {
    await db
      .insert(roles)
      .values({ name, description: `ORO HOME ${name} role` })
      .onConflictDoNothing({ target: roles.name });
    const [row] = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, name)).limit(1);
    if (row) roleMap.set(name, row.id);
  }

  // 2. Ahmedabad Localities
  const localityMap = new Map<string, string>();
  for (const loc of AHMEDABAD_LOCALITIES) {
    await db
      .insert(ahmedabadLocalities)
      .values({
        city: 'Ahmedabad',
        name: loc.name,
        slug: loc.slug,
        zone: loc.zone,
        pincode: loc.pincode,
        latitude: loc.latitude,
        longitude: loc.longitude,
        isPopular: loc.isPopular,
        displayOrder: loc.displayOrder,
      })
      .onConflictDoNothing({ target: ahmedabadLocalities.slug });
    const [row] = await db
      .select({ id: ahmedabadLocalities.id })
      .from(ahmedabadLocalities)
      .where(eq(ahmedabadLocalities.slug, loc.slug))
      .limit(1);
    if (row) localityMap.set(loc.slug, row.id);
  }

  // 3. Amenities
  const amenityMap = new Map<string, string>();
  for (const am of AMENITIES) {
    await db
      .insert(amenities)
      .values(am)
      .onConflictDoNothing({ target: amenities.slug });
    const [row] = await db
      .select({ id: amenities.id })
      .from(amenities)
      .where(eq(amenities.slug, am.slug))
      .limit(1);
    if (row) amenityMap.set(am.slug, row.id);
  }

  // 4. Users + Owner Profiles
  const userIdByEmail = new Map<string, string>();
  const ownerIdByEmail = new Map<string, string>();

  for (const u of SEED_USERS) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, u.email))
      .limit(1);

    let userId = existing?.id;
    if (!userId) {
      const [inserted] = await db
        .insert(users)
        .values({
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          passwordHash,
          isActive: true,
          emailVerifiedAt: new Date(),
          phoneVerifiedAt: new Date(),
        })
        .returning({ id: users.id });
      userId = inserted!.id;
    }
    userIdByEmail.set(u.email, userId);

    const roleId = roleMap.get(u.role);
    if (roleId) {
      await db.insert(userRoles).values({ userId, roleId }).onConflictDoNothing();
    }

    if (u.role === 'owner' && u.businessName) {
      const [existingOwner] = await db
        .select({ id: ownerProfiles.id })
        .from(ownerProfiles)
        .where(eq(ownerProfiles.userId, userId))
        .limit(1);

      let ownerProfileId = existingOwner?.id;
      if (!ownerProfileId) {
        const [inserted] = await db
          .insert(ownerProfiles)
          .values({
            userId,
            businessName: u.businessName,
            kycStatus: 'verified',
            panMasked: 'ABCPX1234F',
            commissionBps: 1000,
            verifiedAt: new Date(),
          })
          .returning({ id: ownerProfiles.id });
        ownerProfileId = inserted!.id;
      }
      ownerIdByEmail.set(u.email, ownerProfileId);
    }
  }

  // 5. PGs, Images, Amenities, Room Types & Beds
  const pgIdBySlug = new Map<string, string>();
  const adminUserId = userIdByEmail.get('admin@orohome.in') ?? null;

  for (const spec of SEED_PGS) {
    const [existing] = await db
      .select({ id: pgProperties.id })
      .from(pgProperties)
      .where(eq(pgProperties.slug, spec.slug))
      .limit(1);

    if (existing) {
      pgIdBySlug.set(spec.slug, existing.id);
      continue;
    }

    const ownerId = ownerIdByEmail.get(spec.ownerEmail);
    const localityId = localityMap.get(spec.localitySlug);
    if (!ownerId || !localityId) continue;

    const minRentPaise = Math.min(...spec.rooms.map((r) => r.monthlyRentPaise));
    const totalAvailableBeds = spec.rooms.reduce((sum, r) => sum + (r.bedCount - r.occupiedCount), 0);

    const [pg] = await db
      .insert(pgProperties)
      .values({
        ownerId,
        localityId,
        city: 'Ahmedabad',
        name: spec.name,
        slug: spec.slug,
        description: spec.description,
        addressLine: spec.addressLine,
        pincode: spec.pincode,
        genderPolicy: spec.genderPolicy,
        categoryTags: spec.categoryTags,
        badge: spec.badge,
        startingRentPaise: minRentPaise,
        availableBedsCount: totalAvailableBeds,
        foodAvailable: true,
        foodMenuJson: spec.foodMenu,
        houseRulesJson: spec.houseRules,
        nearbyLandmarksJson: spec.nearbyLandmarks,
        verificationStatus: spec.verificationStatus,
        verifiedBy: spec.verificationStatus === 'verified' ? adminUserId : null,
        verifiedAt: spec.verificationStatus === 'verified' ? new Date() : null,
        isFeatured: spec.isFeatured,
        featuredRank: spec.featuredRank,
        isActive: true,
        ratingAvg: spec.ratingAvg,
        reviewCount: spec.reviewCount,
      })
      .returning({ id: pgProperties.id });

    const pgId = pg!.id;
    pgIdBySlug.set(spec.slug, pgId);

    await db.insert(pgImages).values({
      pgId,
      storageKey: spec.coverImageUrl,
      cdnUrl: spec.coverImageUrl,
      altText: `${spec.name} in ${spec.localitySlug}, Ahmedabad`,
      width: 800,
      height: 500,
      isCover: true,
      sortOrder: 0,
    });

    for (const amSlug of spec.amenitySlugs) {
      const amenityId = amenityMap.get(amSlug);
      if (amenityId) {
        await db.insert(pgAmenities).values({ pgId, amenityId }).onConflictDoNothing();
      }
    }

    let roomCounter = 1;
    for (const roomSpec of spec.rooms) {
      const [room] = await db
        .insert(roomTypes)
        .values({
          pgId,
          name: roomSpec.name,
          sharingType: roomSpec.sharingType,
          monthlyRentPaise: roomSpec.monthlyRentPaise,
          securityDepositPaise: roomSpec.securityDepositPaise,
          acIncluded: roomSpec.acIncluded,
          foodIncluded: roomSpec.foodIncluded,
        })
        .returning({ id: roomTypes.id });

      const bedValues = Array.from({ length: roomSpec.bedCount }, (_, idx) => ({
        roomTypeId: room!.id,
        pgId,
        roomNumber: `${roomCounter}0${Math.floor(idx / 2) + 1}`,
        bedCode: String.fromCharCode(65 + (idx % 4)) + (idx >= 4 ? `-${idx + 1}` : ''),
        floorNumber: roomCounter,
        status: (idx < roomSpec.occupiedCount ? 'occupied' : 'available') as 'occupied' | 'available',
      }));
      await db.insert(beds).values(bedValues).onConflictDoNothing();
      roomCounter++;
    }
  }

  // 6. Assign caretaker1 to Urban Stay PG
  const caretakerUserId = userIdByEmail.get('caretaker1@orohome.in');
  const urbanStayPgId = pgIdBySlug.get('urban-stay-pg-navrangpura');
  if (caretakerUserId && urbanStayPgId) {
    await db
      .insert(pgCaretakers)
      .values({
        pgId: urbanStayPgId,
        userId: caretakerUserId,
        permissionsJson: {
          can_approve_visits: true,
          can_toggle_occupancy: true,
          can_checkin: true,
          can_update_mess_menu: false,
        },
        isActive: true,
      })
      .onConflictDoNothing();
  }

  // 7. CMS Banners (idempotent check)
  const existingBanners = await db.select({ id: cmsBanners.id }).from(cmsBanners).limit(1);
  if (existingBanners.length === 0) {
    await db.insert(cmsBanners).values([
      {
        placement: 'hero',
        title: 'Find Your Perfect PG in Minutes',
        subtitle: 'Verified PGs · No Brokerage · Free Assistance in Ahmedabad',
        ctaLabel: 'Search PGs',
        ctaHref: '/search',
        isActive: true,
        sortOrder: 1,
      },
      {
        placement: 'promo_strip',
        title: "Can't Find the Right PG? Let ORU Find One For You!",
        subtitle: 'Tell us your Ahmedabad locality & budget for free personal assistance.',
        ctaLabel: 'Request Free Assistance',
        ctaHref: '/assistance',
        isActive: true,
        sortOrder: 1,
      },
    ]);
  }

  return {
    rolesCount: roleMap.size,
    localitiesCount: localityMap.size,
    amenitiesCount: amenityMap.size,
    usersCount: userIdByEmail.size,
    pgsCount: pgIdBySlug.size,
  };
}
