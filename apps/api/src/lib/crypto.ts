import { createHash, randomBytes } from 'node:crypto';
import type { Role } from '@oro/shared';
import { SignJWT, jwtVerify } from 'jose';
import type { ApiEnv } from '../config/env.ts';

export interface PasswordHasher {
  hash(password: string, env: ApiEnv): Promise<string>;
  verify(storedHash: string, password: string): Promise<boolean>;
}

const PBKDF2_PREFIX = '$pbkdf2-sha256$';
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers Web Crypto safe max

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(str: string): Uint8Array {
  const binary = atob(str);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

/**
 * Runtime-portable Web Crypto PBKDF2-SHA256 hasher (works on Cloudflare Workers, Deno, Bun & Node).
 */
export const webCryptoPasswordHasher: PasswordHasher = {
  async hash(password: string): Promise<string> {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
      'deriveBits',
    ]);
    const derived = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
        keyMaterial,
        256,
      ),
    );
    return `${PBKDF2_PREFIX}${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(derived)}`;
  },
  async verify(storedHash: string, password: string): Promise<boolean> {
    if (!storedHash.startsWith(PBKDF2_PREFIX)) return false;
    const parts = storedHash.slice(PBKDF2_PREFIX.length).split('$');
    const iter = Number(parts[0]);
    const saltB64 = parts[1];
    const hashB64 = parts[2];
    if (!Number.isInteger(iter) || iter < 10_000 || !saltB64 || !hashB64) return false;
    try {
      const salt = fromBase64(saltB64);
      const expected = fromBase64(hashB64);
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveBits'],
      );
      const saltCopy = new Uint8Array(salt);
      const derived = new Uint8Array(
        await crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', salt: saltCopy, iterations: iter },
          keyMaterial,
          expected.length * 8,
        ),
      );
      return constantTimeEqual(derived, expected);
    } catch {
      return false;
    }
  },
};

let activeHasher: PasswordHasher = webCryptoPasswordHasher;

export function setPasswordHasher(hasher: PasswordHasher) {
  activeHasher = hasher;
}

export async function hashPassword(password: string, env: ApiEnv): Promise<string> {
  return activeHasher.hash(password, env);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  if (passwordHash.startsWith(PBKDF2_PREFIX)) {
    return webCryptoPasswordHasher.verify(passwordHash, password);
  }
  return activeHasher.verify(passwordHash, password);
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

/**
 * Constant-time string comparison (prevents timing attacks on passwords / OTP hashes).
 */
export function safeEqualStrings(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Generates a cryptographically secure 6-digit numeric OTP using Web Crypto CSPRNG.
 */
export function generateSixDigitOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const code = (buf[0] ?? 0) % 1_000_000;
  return String(code).padStart(6, '0');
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
