import { Pool } from '@neondatabase/serverless';
import * as schema from '@oro/db/schema';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { InMemoryCacheAdapter } from './adapters/cache.ts';
import { GmailSmtpWorkersAdapter, ResendEmailAdapter, type EmailAdapter } from './adapters/email.ts';
import { StubOtpAdapter } from './adapters/otp.ts';
import { InMemoryRateLimitAdapter } from './adapters/rate-limit.ts';
import { createStructuredLogger } from './adapters/telemetry.ts';
import { createApp } from './app.ts';
import { loadApiEnv } from './config/env.ts';

export interface WorkerEnv {
  NODE_ENV?: string;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_TTL_SECONDS?: string;
  REFRESH_TOKEN_TTL_DAYS?: string;
  CORS_ALLOWED_ORIGINS?: string;
  COOKIE_SECURE?: string;
  COOKIE_SAME_SITE?: string;
  RATE_LIMIT_GLOBAL_PER_MIN?: string;
  RATE_LIMIT_AUTH_PER_MIN?: string;
  RATE_LIMIT_SEARCH_PER_MIN?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  RESEND_API_KEY?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  EMAIL_FROM?: string;
}

// Isolate-scoped lightweight adapters (safe across warm Worker invocations)
const sharedCache = new InMemoryCacheAdapter(1000);
const sharedRateLimiter = new InMemoryRateLimitAdapter();
const sharedOtp = new StubOtpAdapter();
const sharedLogger = createStructuredLogger('oro-home-api-worker');

export default {
  async fetch(request: Request, envBindings: WorkerEnv): Promise<Response> {
    const env = loadApiEnv({
      NODE_ENV: envBindings.NODE_ENV ?? 'production',
      DATABASE_URL: envBindings.DATABASE_URL,
      JWT_ACCESS_SECRET: envBindings.JWT_ACCESS_SECRET,
      JWT_ACCESS_TTL_SECONDS: envBindings.JWT_ACCESS_TTL_SECONDS,
      REFRESH_TOKEN_TTL_DAYS: envBindings.REFRESH_TOKEN_TTL_DAYS,
      CORS_ALLOWED_ORIGINS: envBindings.CORS_ALLOWED_ORIGINS ?? 'http://localhost:5173',
      COOKIE_SECURE: envBindings.COOKIE_SECURE ?? 'true',
      COOKIE_SAME_SITE: envBindings.COOKIE_SAME_SITE ?? 'none',
      RATE_LIMIT_GLOBAL_PER_MIN: envBindings.RATE_LIMIT_GLOBAL_PER_MIN,
      RATE_LIMIT_AUTH_PER_MIN: envBindings.RATE_LIMIT_AUTH_PER_MIN,
      RATE_LIMIT_SEARCH_PER_MIN: envBindings.RATE_LIMIT_SEARCH_PER_MIN,
      ADMIN_EMAIL: envBindings.ADMIN_EMAIL,
      ADMIN_PASSWORD: envBindings.ADMIN_PASSWORD,
      RESEND_API_KEY: envBindings.RESEND_API_KEY,
      GMAIL_USER: envBindings.GMAIL_USER,
      GMAIL_APP_PASSWORD: envBindings.GMAIL_APP_PASSWORD,
      EMAIL_FROM: envBindings.EMAIL_FROM,
    });

    const email: EmailAdapter = env.RESEND_API_KEY
      ? new ResendEmailAdapter({
          apiKey: env.RESEND_API_KEY,
          fromAddress: env.EMAIL_FROM,
          isProd: env.NODE_ENV === 'production',
        })
      : env.GMAIL_USER && env.GMAIL_APP_PASSWORD
        ? new GmailSmtpWorkersAdapter({
            user: env.GMAIL_USER,
            appPassword: env.GMAIL_APP_PASSWORD,
            fromAddress: env.EMAIL_FROM ?? `Orohomes <${env.GMAIL_USER}>`,
          })
        : new ResendEmailAdapter({
            isProd: env.NODE_ENV === 'production',
          });

    // Neon WebSocket Pool supports interactive db.transaction() + SELECT ... FOR UPDATE on Workers!
    const pool = new Pool({ connectionString: envBindings.DATABASE_URL });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = drizzle(pool, { schema }) as any;

    try {
      const app = createApp({
        db,
        env,
        cache: sharedCache,
        rateLimiter: sharedRateLimiter,
        otp: sharedOtp,
        email,
        logger: sharedLogger,
      });
      return await app.fetch(request);
    } finally {
      await pool.end().catch(() => {});
    }
  },
};
