import {
  ahmedabadLocalities,
  amenities,
  beds,
  cmsBanners,
  decodeCursor,
  encodeCursor,
  pgAmenities,
  pgImages,
  pgProperties,
  roomTypes,
  siteConfig,
} from '@oro/db';
import {
  buildSearchCacheKey,
  DEFAULT_SITE_CONFIG,
  escapeLikePattern,
  LOCKED_CITY,
  normalizePgFilters,
  pgSearchQuerySchema,
  type SiteConfig,
} from '@oro/shared';
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { Errors } from '../../lib/errors.ts';
import { rateLimit } from '../../middleware/rate-limit.ts';
import type { AppBindings } from '../../types.ts';

export const catalogRoutes = new Hono<AppBindings>();

catalogRoutes.get('/localities', async (c) => {
  const { db, cache } = c.get('deps');
  const cacheKey = 'localities:ahmedabad:all';
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json({ ok: true, data: cached, meta: { correlationId: c.get('correlationId'), cache: 'HIT' } });
  }

  const rows = await db
    .select()
    .from(ahmedabadLocalities)
    .orderBy(asc(ahmedabadLocalities.displayOrder), asc(ahmedabadLocalities.name));

  await cache.set(cacheKey, rows, 300);
  c.header('X-Cache', 'MISS');
  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId'), cache: 'MISS' } });
});

catalogRoutes.get('/amenities', async (c) => {
  const { db, cache } = c.get('deps');
  const cacheKey = 'amenities:all';
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json({ ok: true, data: cached, meta: { correlationId: c.get('correlationId'), cache: 'HIT' } });
  }

  const rows = await db.select().from(amenities).orderBy(asc(amenities.sortOrder));
  await cache.set(cacheKey, rows, 300);
  c.header('X-Cache', 'MISS');
  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId'), cache: 'MISS' } });
});

catalogRoutes.get('/cms/banners', async (c) => {
  const rows = await c
    .get('deps')
    .db.select()
    .from(cmsBanners)
    .where(eq(cmsBanners.isActive, true))
    .orderBy(asc(cmsBanners.sortOrder));
  return c.json({ ok: true, data: rows, meta: { correlationId: c.get('correlationId') } });
});

catalogRoutes.get('/site-config', async (c) => {
  const { db, cache } = c.get('deps');
  const cacheKey = 'site:config:default';
  const cached = await cache.get<SiteConfig>(cacheKey);
  if (cached) {
    c.header('X-Cache', 'HIT');
    return c.json({ ok: true, data: cached, meta: { correlationId: c.get('correlationId'), cache: 'HIT' } });
  }

  let merged: SiteConfig = DEFAULT_SITE_CONFIG;
  try {
    const [row] = await db.select().from(siteConfig).where(eq(siteConfig.id, 'default')).limit(1);
    if (row?.configJson && typeof row.configJson === 'object') {
      const saved = row.configJson as Partial<SiteConfig>;
      merged = {
        brand: { ...DEFAULT_SITE_CONFIG.brand, ...saved.brand },
        hero: { ...DEFAULT_SITE_CONFIG.hero, ...saved.hero },
        search: { ...DEFAULT_SITE_CONFIG.search, ...saved.search },
        stats: Array.isArray(saved.stats) && saved.stats.length === 4 ? saved.stats : DEFAULT_SITE_CONFIG.stats,
        sections: { ...DEFAULT_SITE_CONFIG.sections, ...saved.sections },
        promos: { ...DEFAULT_SITE_CONFIG.promos, ...saved.promos },
        assistanceBanner: { ...DEFAULT_SITE_CONFIG.assistanceBanner, ...saved.assistanceBanner },
        footer: { ...DEFAULT_SITE_CONFIG.footer, ...saved.footer },
      };
    }
  } catch {
    // Graceful fallback if table hasn't been migrated yet
  }

  await cache.set(cacheKey, merged, 60);
  c.header('X-Cache', 'MISS');
  return c.json({ ok: true, data: merged, meta: { correlationId: c.get('correlationId'), cache: 'MISS' } });
});

catalogRoutes.get(
  '/pgs',
  async (c, next) =>
    rateLimit({ bucket: 'search', limit: c.get('deps').env.RATE_LIMIT_SEARCH_PER_MIN })(c, next),
  async (c) => {
    const rawQuery = c.req.query();
    const parsed = pgSearchQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw Errors.badRequest('Invalid search parameters', parsed.error.flatten(), 'VALIDATION_ERROR');
    }

    const filters = normalizePgFilters(parsed.data);
    const cacheKey = buildSearchCacheKey(filters);
    const { db, cache } = c.get('deps');

    const cached = await cache.get<{ items: unknown[]; nextCursor: string | null }>(cacheKey);
    if (cached) {
      c.header('X-Cache', 'HIT');
      return c.json({
        ok: true,
        data: cached.items,
        meta: {
          correlationId: c.get('correlationId'),
          nextCursor: cached.nextCursor,
          cache: 'HIT',
        },
      });
    }

    const conditions = [
      eq(pgProperties.city, LOCKED_CITY),
      eq(pgProperties.verificationStatus, 'verified'),
      eq(pgProperties.isActive, true),
      isNull(pgProperties.deletedAt),
    ];

    if (filters.locality) {
      conditions.push(eq(ahmedabadLocalities.slug, filters.locality));
    }
    if (filters.gender) {
      conditions.push(eq(pgProperties.genderPolicy, filters.gender));
    }
    if (filters.featured !== undefined) {
      conditions.push(eq(pgProperties.isFeatured, filters.featured));
    }
    if (filters.minRentPaise !== undefined) {
      conditions.push(gte(pgProperties.startingRentPaise, filters.minRentPaise));
    }
    if (filters.maxRentPaise !== undefined) {
      conditions.push(lte(pgProperties.startingRentPaise, filters.maxRentPaise));
    }
    if (filters.q) {
      const pattern = `%${escapeLikePattern(filters.q)}%`;
      conditions.push(
        or(
          ilike(pgProperties.name, pattern),
          ilike(pgProperties.description, pattern),
          ilike(ahmedabadLocalities.name, pattern),
        )!,
      );
    }
    if (filters.category) {
      conditions.push(sql`${filters.category} = ANY(${pgProperties.categoryTags})`);
    }
    if (filters.sharing) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM room_types rt WHERE rt.pg_id = ${pgProperties.id} AND rt.sharing_type = ${filters.sharing} AND rt.is_active = true)`,
      );
    }
    if (filters.amenitySlugs.length > 0) {
      for (const slug of filters.amenitySlugs) {
        conditions.push(
          sql`EXISTS (SELECT 1 FROM pg_amenities pa JOIN amenities a ON a.id = pa.amenity_id WHERE pa.pg_id = ${pgProperties.id} AND a.slug = ${slug})`,
        );
      }
    }

    const cursorObj = decodeCursor(filters.cursor);
    if (cursorObj) {
      if (filters.sort === 'price_asc') {
        conditions.push(
          sql`(${pgProperties.startingRentPaise} > ${Number(cursorObj.sortValue)} OR (${pgProperties.startingRentPaise} = ${Number(cursorObj.sortValue)} AND ${pgProperties.id} > ${cursorObj.id}))`,
        );
      } else if (filters.sort === 'price_desc') {
        conditions.push(
          sql`(${pgProperties.startingRentPaise} < ${Number(cursorObj.sortValue)} OR (${pgProperties.startingRentPaise} = ${Number(cursorObj.sortValue)} AND ${pgProperties.id} > ${cursorObj.id}))`,
        );
      }
    }

    const orderBy =
      filters.sort === 'price_asc'
        ? [asc(pgProperties.startingRentPaise), asc(pgProperties.id)]
        : filters.sort === 'price_desc'
          ? [desc(pgProperties.startingRentPaise), asc(pgProperties.id)]
          : filters.sort === 'rating_desc'
            ? [desc(pgProperties.ratingAvg), asc(pgProperties.id)]
            : filters.sort === 'newest'
              ? [desc(pgProperties.createdAt), asc(pgProperties.id)]
              : [desc(pgProperties.isFeatured), asc(pgProperties.featuredRank), desc(pgProperties.ratingAvg)];

    const rows = await db
      .select({
        id: pgProperties.id,
        slug: pgProperties.slug,
        name: pgProperties.name,
        city: pgProperties.city,
        localityName: ahmedabadLocalities.name,
        localitySlug: ahmedabadLocalities.slug,
        genderPolicy: pgProperties.genderPolicy,
        categoryTags: pgProperties.categoryTags,
        badge: pgProperties.badge,
        startingRentPaise: pgProperties.startingRentPaise,
        availableBedsCount: pgProperties.availableBedsCount,
        ratingAvg: pgProperties.ratingAvg,
        reviewCount: pgProperties.reviewCount,
        isFeatured: pgProperties.isFeatured,
        featuredRank: pgProperties.featuredRank,
        verificationStatus: pgProperties.verificationStatus,
      })
      .from(pgProperties)
      .innerJoin(ahmedabadLocalities, eq(pgProperties.localityId, ahmedabadLocalities.id))
      .where(and(...conditions))
      .orderBy(...orderBy)
      .limit(filters.limit + 1);

    const hasMore = rows.length > filters.limit;
    const pageRows = hasMore ? rows.slice(0, filters.limit) : rows;
    const pgIds = pageRows.map((r) => r.id);

    // Batch-load cover images & amenities (ZERO N+1 queries)
    const coverMap = new Map<string, { cdnUrl: string; width: number; height: number; altText: string }>();
    const amenityMap = new Map<string, { slug: string; label: string; iconName: string }[]>();

    if (pgIds.length > 0) {
      const imgs = await db
        .select({
          pgId: pgImages.pgId,
          cdnUrl: pgImages.cdnUrl,
          width: pgImages.width,
          height: pgImages.height,
          altText: pgImages.altText,
        })
        .from(pgImages)
        .where(and(inArray(pgImages.pgId, pgIds), eq(pgImages.isCover, true)));
      for (const img of imgs) {
        coverMap.set(img.pgId, img);
      }

      const amRows = await db
        .select({
          pgId: pgAmenities.pgId,
          slug: amenities.slug,
          label: amenities.label,
          iconName: amenities.iconName,
        })
        .from(pgAmenities)
        .innerJoin(amenities, eq(pgAmenities.amenityId, amenities.id))
        .where(inArray(pgAmenities.pgId, pgIds))
        .orderBy(asc(amenities.sortOrder));
      for (const am of amRows) {
        const list = amenityMap.get(am.pgId) ?? [];
        list.push({ slug: am.slug, label: am.label, iconName: am.iconName });
        amenityMap.set(am.pgId, list);
      }
    }

    const items = pageRows.map((r) => ({
      ...r,
      coverImage: coverMap.get(r.id) ?? null,
      amenities: amenityMap.get(r.id) ?? [],
    }));

    const last = pageRows.at(-1);
    const nextCursor =
      hasMore && last
        ? encodeCursor({ sortValue: last.startingRentPaise, id: last.id })
        : null;

    await cache.set(cacheKey, { items, nextCursor }, 60);
    c.header('X-Cache', 'MISS');

    return c.json({
      ok: true,
      data: items,
      meta: {
        correlationId: c.get('correlationId'),
        nextCursor,
        cache: 'MISS',
      },
    });
  },
);

catalogRoutes.get('/pgs/:slugOrId', async (c) => {
  const slugOrId = c.req.param('slugOrId');
  const { db } = c.get('deps');
  const isUuid = /^[0-9a-f-]{36}$/i.test(slugOrId);

  const [pg] = await db
    .select({
      pg: pgProperties,
      locality: ahmedabadLocalities,
    })
    .from(pgProperties)
    .innerJoin(ahmedabadLocalities, eq(pgProperties.localityId, ahmedabadLocalities.id))
    .where(
      and(
        isUuid ? eq(pgProperties.id, slugOrId) : eq(pgProperties.slug, slugOrId),
        isNull(pgProperties.deletedAt),
      ),
    )
    .limit(1);

  if (!pg) throw Errors.notFound('PG not found in Ahmedabad');

  const [imgs, amRows, rooms, bedRows] = await Promise.all([
    db.select().from(pgImages).where(eq(pgImages.pgId, pg.pg.id)).orderBy(asc(pgImages.sortOrder)),
    db
      .select({
        id: amenities.id,
        slug: amenities.slug,
        label: amenities.label,
        iconName: amenities.iconName,
      })
      .from(pgAmenities)
      .innerJoin(amenities, eq(pgAmenities.amenityId, amenities.id))
      .where(eq(pgAmenities.pgId, pg.pg.id))
      .orderBy(asc(amenities.sortOrder)),
    db.select().from(roomTypes).where(and(eq(roomTypes.pgId, pg.pg.id), eq(roomTypes.isActive, true))),
    db.select().from(beds).where(eq(beds.pgId, pg.pg.id)).orderBy(asc(beds.roomNumber), asc(beds.bedCode)),
  ]);

  return c.json({
    ok: true,
    data: {
      ...pg.pg,
      locality: pg.locality,
      images: imgs,
      amenities: amRows,
      roomTypes: rooms.map((r) => ({
        ...r,
        beds: bedRows.filter((b) => b.roomTypeId === r.id),
      })),
    },
    meta: { correlationId: c.get('correlationId') },
  });
});
