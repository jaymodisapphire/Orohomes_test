import type { MiddlewareHandler } from 'hono';
import { Errors } from '../lib/errors.ts';
import type { AppBindings } from '../types.ts';

export interface RateLimitOptions {
  bucket: string;
  limit: number;
  windowMs?: number;
}

export function rateLimit(options: RateLimitOptions): MiddlewareHandler<AppBindings> {
  const windowMs = options.windowMs ?? 60_000;

  return async (c, next) => {
    const actor = c.get('actor');
    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
      c.req.header('cf-connecting-ip') ??
      'local';
    const key = `${options.bucket}:${actor?.userId ?? ip}`;

    const result = await c.get('deps').rateLimiter.consume(key, options.limit, windowMs);
    c.header('X-RateLimit-Limit', String(result.limit));
    c.header('X-RateLimit-Remaining', String(result.remaining));

    if (!result.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((result.resetAtMs - Date.now()) / 1000));
      c.header('Retry-After', String(retryAfterSec));
      throw Errors.tooManyRequests();
    }

    await next();
  };
}
