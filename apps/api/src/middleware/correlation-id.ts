import { randomUUID } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import { globalMetrics } from '../adapters/metrics.ts';
import type { AppBindings } from '../types.ts';

const SAFE_CORRELATION_ID = /^[a-zA-Z0-9._-]{8,64}$/;

export const correlationIdMiddleware: MiddlewareHandler<AppBindings> = async (c, next) => {
  const incoming = c.req.header('x-correlation-id');
  const correlationId =
    incoming && SAFE_CORRELATION_ID.test(incoming) ? incoming : randomUUID();

  c.set('correlationId', correlationId);
  c.header('X-Correlation-Id', correlationId);

  const startedAt = Date.now();
  await next();
  const durationMs = Date.now() - startedAt;

  globalMetrics.recordRequest(durationMs, c.res.status, c.res.headers.get('x-cache'));

  c.header('X-Response-Time-Ms', String(durationMs));
  c.get('deps').logger.info('http_request', {
    correlationId,
    method: c.req.method,
    path: c.req.path,
    status: c.res.status,
    durationMs,
  });
};
