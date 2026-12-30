import { randomUUID } from 'node:crypto';
import { ownerProfiles, passwordResetOtps, refreshTokens, roles, userRoles, users } from '@oro/db';
import {
  forgotPasswordRequestSchema,
  forgotPasswordVerifySchema,
  loginSchema,
  otpRequestSchema,
  refreshSchema,
  registerSchema,
  type Role,
} from '@oro/shared';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { writeAuditLog } from '../../lib/audit.ts';
import {
  generateOpaqueRefreshToken,
  generateSixDigitOtp,
  hashPassword,
  safeEqualStrings,
  sha256Hex,
  signAccessToken,
  verifyPassword,
} from '../../lib/crypto.ts';
import { Errors } from '../../lib/errors.ts';
import { requireAuth } from '../../middleware/auth.ts';
import { rateLimit } from '../../middleware/rate-limit.ts';
import type { AppBindings } from '../../types.ts';

const REFRESH_COOKIE_NAME = 'oro_rt';

async function getUserWithRoles(c: Context<AppBindings>, userId: string) {
  const { db } = c.get('deps');
  const [user] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      isActive: users.isActive,
    })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);

  if (!user) return null;

  const assignedRoles = await db
    .select({ name: roles.name })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));

  const [owner] = await db
    .select({ id: ownerProfiles.id })
    .from(ownerProfiles)
    .where(eq(ownerProfiles.userId, userId))
    .limit(1);

  return {
    ...user,
    roles: assignedRoles.map((r) => r.name as Role),
    ownerProfileId: owner?.id ?? null,
  };
}

function setRefreshCookie(c: Context<AppBindings>, rawToken: string) {
  const env = c.get('deps').env;
  setCookie(c, REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE === 'none' ? 'None' : env.COOKIE_SAME_SITE === 'strict' ? 'Strict' : 'Lax',
    path: '/api/v1/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
}

async function issueTokenPair(
  c: Context<AppBindings>,
  userId: string,
  roleList: Role[],
  ownerProfileId: string | null,
  platform: 'web' | 'ios' | 'android',
  familyId?: string,
) {
  const { db, env } = c.get('deps');
  const accessToken = await signAccessToken({ sub: userId, roles: roleList, ownerProfileId }, env);
  const rawRefreshToken = generateOpaqueRefreshToken();
  const tokenHash = sha256Hex(rawRefreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  const resolvedFamilyId = familyId ?? randomUUID();

  const [stored] = await db
    .insert(refreshTokens)
    .values({
      userId,
      familyId: resolvedFamilyId,
      tokenHash,
      platform,
      userAgent: c.req.header('user-agent')?.slice(0, 300) ?? null,
      ipAddress: c.req.header('x-forwarded-for')?.split(',')[0]?.trim().slice(0, 64) ?? 'local',
      expiresAt,
    })
    .returning({ id: refreshTokens.id });

  if (platform === 'web') {
    setRefreshCookie(c, rawRefreshToken);
  }

  return {
    accessToken,
    expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    refreshToken: platform === 'web' ? undefined : rawRefreshToken,
    refreshTokenId: stored!.id,
  };
}

export const authRoutes = new Hono<AppBindings>();

authRoutes.use('*', async (c, next) => {
  return rateLimit({
    bucket: 'auth',
    limit: c.get('deps').env.RATE_LIMIT_AUTH_PER_MIN,
  })(c, next);
});

authRoutes.post('/register', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid registration payload', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const input = parsed.data;
  const { db, env } = c.get('deps');

  const [existingEmail] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, input.email), isNull(users.deletedAt)))
    .limit(1);
  if (existingEmail) {
    throw Errors.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const [existingPhone] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.phone, input.phone), isNull(users.deletedAt)))
    .limit(1);
  if (existingPhone) {
    throw Errors.conflict('An account with this phone number already exists', 'PHONE_TAKEN');
  }

  const passwordHash = await hashPassword(input.password, env);
  const targetRole = input.accountType; // Strictly limited to 'user' or 'owner'

  const created = await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(users)
      .values({
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
      })
      .returning({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
      });

    const [roleRow] = await tx
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, targetRole))
      .limit(1);

    if (!roleRow) {
      throw Errors.badRequest(`Role '${targetRole}' is not initialized`);
    }

    await tx.insert(userRoles).values({
      userId: newUser!.id,
      roleId: roleRow.id,
    });

    let ownerProfileId: string | null = null;
    if (targetRole === 'owner') {
      const [op] = await tx
        .insert(ownerProfiles)
        .values({
          userId: newUser!.id,
          businessName: input.businessName ?? `${input.fullName} PG`,
          kycStatus: 'pending',
        })
        .returning({ id: ownerProfiles.id });
      ownerProfileId = op!.id;
    }

    return { user: newUser!, ownerProfileId };
  });

  const tokens = await issueTokenPair(
    c,
    created.user.id,
    [targetRole],
    created.ownerProfileId,
    input.platform,
  );

  await writeAuditLog(c, {
    action: 'auth.register',
    entityType: 'user',
    entityId: created.user.id,
    afterJson: { role: targetRole, platform: input.platform },
  });

  return c.json(
    {
      ok: true,
      data: {
        user: {
          ...created.user,
          roles: [targetRole],
          ownerProfileId: created.ownerProfileId,
        },
        accessToken: tokens.accessToken,
        expiresIn: tokens.expiresIn,
        ...(tokens.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
      },
      meta: { correlationId: c.get('correlationId') },
    },
    201,
  );
});

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid login credentials', parsed.error.flatten(), 'VALIDATION_ERROR');
  }

  const input = parsed.data;
  const { db, env } = c.get('deps');

  // Optional Cloudflare-secret Admin login (constant-time check; NEVER exposed to frontend)
  const isEnvAdminMatch =
    Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD) &&
    safeEqualStrings(input.email, env.ADMIN_EMAIL!) &&
    safeEqualStrings(input.password, env.ADMIN_PASSWORD!);

  let [user] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      phone: users.phone,
      passwordHash: users.passwordHash,
      isActive: users.isActive,
    })
    .from(users)
    .where(and(eq(users.email, input.email), isNull(users.deletedAt)))
    .limit(1);

  if (isEnvAdminMatch && !user) {
    const pwHash = await hashPassword(env.ADMIN_PASSWORD!, env);
    const [inserted] = await db
      .insert(users)
      .values({
        fullName: 'ORO HOME Admin',
        email: env.ADMIN_EMAIL!,
        phone: '+919825000000',
        passwordHash: pwHash,
        isActive: true,
        emailVerifiedAt: new Date(),
      })
      .returning({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        passwordHash: users.passwordHash,
        isActive: users.isActive,
      });
    user = inserted;
    const [saRole] = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, 'super_admin')).limit(1);
    if (saRole && user) {
      await db.insert(userRoles).values({ userId: user.id, roleId: saRole.id }).onConflictDoNothing();
    }
  }

  if (!user || !user.isActive) {
    throw Errors.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!isEnvAdminMatch) {
    const ok = await verifyPassword(user.passwordHash, input.password);
    if (!ok) {
      throw Errors.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
  }

  const enriched = await getUserWithRoles(c, user.id);
  const roleList: Role[] = isEnvAdminMatch
    ? Array.from(new Set([...(enriched?.roles ?? []), 'super_admin']))
    : (enriched?.roles ?? ['user']);
  const ownerProfileId = enriched?.ownerProfileId ?? null;

  const tokens = await issueTokenPair(c, user.id, roleList, ownerProfileId, input.platform);

  return c.json({
    ok: true,
    data: {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        roles: roleList,
        ownerProfileId,
      },
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
      ...(tokens.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
    },
    meta: { correlationId: c.get('correlationId') },
  });
});

// Email-based OTP Forgot Password — Step 1: Request 6-digit OTP (non-enumerating, hashed in DB)
authRoutes.post(
  '/forgot-password/request',
  rateLimit({ bucket: 'forgot_pw_req', limit: 5, windowMs: 60_000 }),
  async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = forgotPasswordRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw Errors.badRequest('Enter a valid email address', parsed.error.flatten(), 'VALIDATION_ERROR');
    }

    const { db, email: emailAdapter } = c.get('deps');
    const [user] = await db
      .select({ id: users.id, fullName: users.fullName, email: users.email, isActive: users.isActive })
      .from(users)
      .where(and(eq(users.email, parsed.data.email), isNull(users.deletedAt)))
      .limit(1);

    if (user && user.isActive) {
      const otp = generateSixDigitOtp();
      const otpHash = sha256Hex(`${user.email}:${otp}`);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await db.insert(passwordResetOtps).values({
        userId: user.id,
        email: user.email,
        otpHash,
        expiresAt,
      });

      if (emailAdapter) {
        await emailAdapter
          .send({
            to: user.email,
            subject: 'Your ORO HOME Password Reset OTP',
            text: `Hi ${user.fullName}, your 6-digit password reset OTP is ${otp}. It expires in 10 minutes. Do not share this code.`,
            html: `<div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #d1fae5;border-radius:16px">
              <h2 style="color:#0F6B3E;margin:0 0 8px">ORO HOME Password Reset</h2>
              <p style="color:#334155;font-size:14px">Hi ${user.fullName}, use the 6-digit OTP below to reset your password:</p>
              <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0F6B3E;background:#ecfdf5;padding:16px;text-align:center;border-radius:12px;margin:16px 0">${otp}</div>
              <p style="color:#64748b;font-size:12px">Valid for 10 minutes. If you didn&apos;t request this, you can safely ignore this email.</p>
            </div>`,
          })
          .catch(() => {
            // Do not leak delivery state to prevent email enumeration
          });
      }
    }

    return c.json({
      ok: true,
      data: {
        message: 'If an active account exists for this email, a 6-digit OTP has been sent.',
        expiresInMinutes: 10,
      },
      meta: { correlationId: c.get('correlationId') },
    });
  },
);

// Email-based OTP Forgot Password — Step 2: Verify OTP & Reset Password (revokes all sessions!)
authRoutes.post(
  '/forgot-password/verify',
  rateLimit({ bucket: 'forgot_pw_verify', limit: 8, windowMs: 60_000 }),
  async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = forgotPasswordVerifySchema.safeParse(body);
    if (!parsed.success) {
      throw Errors.badRequest('Invalid OTP or password payload', parsed.error.flatten(), 'VALIDATION_ERROR');
    }

    const { db, env } = c.get('deps');
    const [latest] = await db
      .select()
      .from(passwordResetOtps)
      .where(and(eq(passwordResetOtps.email, parsed.data.email), isNull(passwordResetOtps.usedAt)))
      .orderBy(desc(passwordResetOtps.createdAt))
      .limit(1);

    if (!latest || latest.expiresAt.getTime() < Date.now() || latest.attempts >= latest.maxAttempts) {
      throw Errors.badRequest('OTP expired or invalid. Please request a new code.', undefined, 'OTP_INVALID');
    }

    const expectedHash = sha256Hex(`${parsed.data.email}:${parsed.data.otp}`);
    if (!safeEqualStrings(latest.otpHash, expectedHash)) {
      await db
        .update(passwordResetOtps)
        .set({ attempts: latest.attempts + 1 })
        .where(eq(passwordResetOtps.id, latest.id));
      throw Errors.badRequest('Incorrect OTP code. Please try again.', undefined, 'OTP_MISMATCH');
    }

    const newPasswordHash = await hashPassword(parsed.data.newPassword, env);
    await db.transaction(async (tx) => {
      await tx
        .update(passwordResetOtps)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetOtps.id, latest.id));
      await tx
        .update(users)
        .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
        .where(eq(users.id, latest.userId));
      // Revoke ALL active refresh tokens so any stolen session is killed immediately
      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.userId, latest.userId), isNull(refreshTokens.revokedAt)));
    });

    await writeAuditLog(c, {
      action: 'auth.password_reset_otp',
      entityType: 'user',
      entityId: latest.userId,
    });

    return c.json({
      ok: true,
      data: { reset: true, message: 'Password updated successfully. Please sign in.' },
      meta: { correlationId: c.get('correlationId') },
    });
  },
);

authRoutes.post('/refresh', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parsed = refreshSchema.safeParse(body);
  const platform = parsed.success ? parsed.data.platform : 'web';
  const rawToken =
    (platform === 'web' ? getCookie(c, REFRESH_COOKIE_NAME) : undefined) ??
    (parsed.success ? parsed.data.refreshToken : undefined);

  if (!rawToken) {
    throw Errors.unauthorized('Missing refresh token', 'REFRESH_MISSING');
  }

  const { db } = c.get('deps');
  const tokenHash = sha256Hex(rawToken);

  const [stored] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .limit(1);

  if (!stored) {
    throw Errors.unauthorized('Invalid refresh token', 'REFRESH_INVALID');
  }

  // Reuse detection: if an already-revoked token is replayed, revoke entire family!
  if (stored.revokedAt) {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.familyId, stored.familyId), isNull(refreshTokens.revokedAt)));
    deleteCookie(c, REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    throw Errors.unauthorized('Refresh token reuse detected. Please log in again.', 'TOKEN_REUSED');
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    throw Errors.unauthorized('Refresh token expired', 'REFRESH_EXPIRED');
  }

  const enriched = await getUserWithRoles(c, stored.userId);
  if (!enriched || !enriched.isActive) {
    throw Errors.unauthorized('Account inactive', 'ACCOUNT_DISABLED');
  }

  const nextTokens = await issueTokenPair(
    c,
    enriched.id,
    enriched.roles,
    enriched.ownerProfileId,
    stored.platform,
    stored.familyId,
  );

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date(), replacedById: nextTokens.refreshTokenId })
    .where(eq(refreshTokens.id, stored.id));

  return c.json({
    ok: true,
    data: {
      accessToken: nextTokens.accessToken,
      expiresIn: nextTokens.expiresIn,
      ...(nextTokens.refreshToken ? { refreshToken: nextTokens.refreshToken } : {}),
    },
    meta: { correlationId: c.get('correlationId') },
  });
});

authRoutes.post('/logout', async (c) => {
  const rawCookie = getCookie(c, REFRESH_COOKIE_NAME);
  const body = await c.req.json().catch(() => ({}));
  const rawToken = rawCookie ?? (typeof body?.refreshToken === 'string' ? body.refreshToken : null);

  if (rawToken) {
    await c
      .get('deps')
      .db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, sha256Hex(rawToken)));
  }
  deleteCookie(c, REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });

  return c.json({
    ok: true,
    data: { loggedOut: true },
    meta: { correlationId: c.get('correlationId') },
  });
});

authRoutes.get('/me', requireAuth, async (c) => {
  const actor = c.get('actor')!;
  const enriched = await getUserWithRoles(c, actor.userId);
  if (!enriched) throw Errors.notFound('User not found');

  return c.json({
    ok: true,
    data: enriched,
    meta: { correlationId: c.get('correlationId') },
  });
});

// Clean OTP adapter stub for future mobile SMS login
authRoutes.post('/otp/request', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = otpRequestSchema.safeParse(body);
  if (!parsed.success) {
    throw Errors.badRequest('Invalid phone number', parsed.error.flatten(), 'VALIDATION_ERROR');
  }
  const result = await c.get('deps').otp.sendOtp(parsed.data.phone, '000000');
  return c.json({
    ok: true,
    data: { sent: result.delivered, provider: result.provider, mode: 'stub_v1' },
    meta: { correlationId: c.get('correlationId') },
  });
});
