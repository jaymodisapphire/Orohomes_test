import { hash, verify } from '@node-rs/argon2';
import type { ApiEnv } from '../config/env.ts';
import type { PasswordHasher } from './crypto.ts';

/**
 * Node.js-only Argon2id password hasher (OWASP recommended).
 * Never imported by the Cloudflare Workers entrypoint (`src/worker.ts`).
 */
export const argon2PasswordHasher: PasswordHasher = {
  async hash(password: string, env: ApiEnv): Promise<string> {
    return hash(password, {
      algorithm: 2, // Argon2id
      memoryCost: env.ARGON2_MEMORY_KIB,
      timeCost: env.ARGON2_TIME_COST,
      parallelism: env.ARGON2_PARALLELISM,
    });
  },
  async verify(passwordHash: string, password: string): Promise<boolean> {
    try {
      return await verify(passwordHash, password);
    } catch {
      return false;
    }
  },
};
