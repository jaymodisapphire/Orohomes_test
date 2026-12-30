import { serve } from '@hono/node-server';
import { createDbClient } from '@oro/db';
import { InMemoryCacheAdapter } from './adapters/cache.ts';
import { ResendEmailAdapter } from './adapters/email.ts';
import { StubOtpAdapter } from './adapters/otp.ts';
import { InMemoryRateLimitAdapter } from './adapters/rate-limit.ts';
import { createStructuredLogger } from './adapters/telemetry.ts';
import { createApp } from './app.ts';
import { loadApiEnv } from './config/env.ts';
import { argon2PasswordHasher } from './lib/argon2-node.ts';
import { setPasswordHasher } from './lib/crypto.ts';

setPasswordHasher(argon2PasswordHasher);

const env = loadApiEnv();
const logger = createStructuredLogger('oro-home-api');

if (!env.DATABASE_URL) {
  logger.error('startup_missing_database_url', {
    hint: 'Set DATABASE_URL in .env (Neon, Supabase, or local docker-compose postgres)',
  });
  process.exit(1);
}

const { db, client } = createDbClient({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  ssl: env.DB_SSL,
});

const app = createApp({
  db,
  env,
  cache: new InMemoryCacheAdapter(2000),
  rateLimiter: new InMemoryRateLimitAdapter(),
  otp: new StubOtpAdapter(),
  email: new ResendEmailAdapter({
    apiKey: env.RESEND_API_KEY,
    fromAddress: env.EMAIL_FROM,
    isProd: env.NODE_ENV === 'production',
  }),
  logger,
});

const server = serve({ fetch: app.fetch, port: env.PORT, hostname: env.HOST }, (info) => {
  logger.info('api_started', { url: `http://${info.address}:${info.port}`, env: env.NODE_ENV });
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    logger.info('api_shutdown_signal', { signal });
    server.close();
    await client.end();
    process.exit(0);
  });
}
