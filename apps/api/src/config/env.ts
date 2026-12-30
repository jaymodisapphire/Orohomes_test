import { z } from 'zod';

const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1).optional(),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  DB_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
    .default('dev_only_oro_home_access_secret_replace_in_prod_32chars'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional(),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional(),
  ARGON2_MEMORY_KIB: z.coerce.number().int().min(16384).max(262144).default(65536),
  ARGON2_TIME_COST: z.coerce.number().int().min(1).max(10).default(3),
  ARGON2_PARALLELISM: z.coerce.number().int().min(1).max(8).default(1),
  RATE_LIMIT_GLOBAL_PER_MIN: z.coerce.number().int().min(1).default(120),
  RATE_LIMIT_AUTH_PER_MIN: z.coerce.number().int().min(1).default(15),
  RATE_LIMIT_SEARCH_PER_MIN: z.coerce.number().int().min(1).default(60),
  // Server-only admin override credentials (configure in Cloudflare Secrets — NEVER in VITE_*)
  ADMIN_EMAIL: z.string().trim().toLowerCase().email().optional(),
  ADMIN_PASSWORD: z.string().min(8).max(128).optional(),
  // Optional transactional email providers for Email OTP Forgot Password
  RESEND_API_KEY: z.string().min(1).optional(),
  GMAIL_USER: z.string().trim().toLowerCase().email().optional(),
  GMAIL_APP_PASSWORD: z.string().min(16).max(64).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
});

export type ApiEnv = Omit<z.infer<typeof apiEnvSchema>, 'COOKIE_SECURE'> & {
  COOKIE_SECURE: boolean;
  corsOrigins: string[];
};

export function loadApiEnv(raw: Record<string, string | undefined> = process.env): ApiEnv {
  const parsed = apiEnvSchema.parse(raw);

  if (
    parsed.NODE_ENV === 'production' &&
    parsed.JWT_ACCESS_SECRET.startsWith('dev_only_')
  ) {
    throw new Error('FATAL: Default dev JWT_ACCESS_SECRET cannot be used in production');
  }

  return {
    ...parsed,
    COOKIE_SECURE: parsed.COOKIE_SECURE ? parsed.COOKIE_SECURE === 'true' : parsed.NODE_ENV === 'production',
    corsOrigins: parsed.CORS_ALLOWED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
