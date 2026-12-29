import { hash, verify } from '@node-rs/argon2';
import { createHash, randomBytes } from 'node:crypto';
import type { Role } from '@oro/shared';
import { SignJWT, jwtVerify } from 'jose';
import type { ApiEnv } from '../config/env.ts';

export async function hashPassword(password: string, env: ApiEnv): Promise<string> {
  return hash(password, {
    algorithm: 2, // Argon2id
    memoryCost: env.ARGON2_MEMORY_KIB,
    timeCost: env.ARGON2_TIME_COST,
    parallelism: env.ARGON2_PARALLELISM,
  });
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generateOpaqueRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export function stableRequestHash(body: unknown): string {
  return sha256Hex(JSON.stringify(body ?? null));
}

export interface AccessTokenClaims {
  sub: string;
  roles: Role[];
  ownerProfileId: string | null;
}

export async function signAccessToken(claims: AccessTokenClaims, env: ApiEnv): Promise<string> {
  const secretKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
  return new SignJWT({
    roles: claims.roles,
    ownerProfileId: claims.ownerProfileId,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(claims.sub)
    .setIssuer('oro-home-api')
    .setAudience('oro-home-clients')
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_ACCESS_TTL_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyAccessToken(
  token: string,
  env: ApiEnv,
): Promise<AccessTokenClaims | null> {
  try {
    const secretKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: 'oro-home-api',
      audience: 'oro-home-clients',
      algorithms: ['HS256'],
    });
    if (typeof payload.sub !== 'string' || !Array.isArray(payload.roles)) {
      return null;
    }
    return {
      sub: payload.sub,
      roles: payload.roles as Role[],
      ownerProfileId: typeof payload.ownerProfileId === 'string' ? payload.ownerProfileId : null,
    };
  } catch {
    return null;
  }
}
