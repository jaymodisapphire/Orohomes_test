import type { AuthActor } from '@oro/shared';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import type { CacheAdapter } from './adapters/cache.ts';
import type { EmailAdapter } from './adapters/email.ts';
import type { OtpAdapter } from './adapters/otp.ts';
import type { RateLimitAdapter } from './adapters/rate-limit.ts';
import type { Logger } from './adapters/telemetry.ts';
import type { ApiEnv } from './config/env.ts';

export interface AppDependencies {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: PgDatabase<any, any, any>;
  env: ApiEnv;
  cache: CacheAdapter;
  rateLimiter: RateLimitAdapter;
  otp: OtpAdapter;
  email?: EmailAdapter;
  logger: Logger;
}

export interface AppVariables {
  correlationId: string;
  deps: AppDependencies;
  actor: AuthActor | null;
}

export interface AppBindings {
  Variables: AppVariables;
}
