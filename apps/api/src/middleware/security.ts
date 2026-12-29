import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { MiddlewareHandler } from 'hono';
import type { ApiEnv } from '../config/env.ts';
import type { AppBindings } from '../types.ts';

export function buildSecurityHeadersMiddleware(): MiddlewareHandler<AppBindings> {
  return secureHeaders({
    xFrameOptions: 'DENY',
    xContentTypeOptions: 'nosniff',
    referrerPolicy: 'strict-origin-when-cross-origin',
    strictTransportSecurity: 'max-age=31536000; includeSubDomains',
    permissionsPolicy: {
      camera: [],
      microphone: [],
      geolocation: ['self'],
    },
  });
}

export function buildCorsMiddleware(env: ApiEnv): MiddlewareHandler<AppBindings> {
  const allowed = new Set(env.corsOrigins);
  return cors({
    origin: (origin) => {
      if (!origin) return null;
      return allowed.has(origin) ? origin : null;
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: [
      'Authorization',
      'Content-Type',
      'Idempotency-Key',
      'X-Correlation-Id',
      'X-Client-Platform',
    ],
    exposeHeaders: ['X-Correlation-Id', 'X-Idempotent-Replay', 'X-Cache', 'X-RateLimit-Remaining'],
    credentials: true,
    maxAge: 600,
  });
}
