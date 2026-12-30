import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { timeout } from 'hono/timeout';
import { AppError } from './lib/errors.ts';
import { correlationIdMiddleware } from './middleware/correlation-id.ts';
import { rateLimit } from './middleware/rate-limit.ts';
import { buildCorsMiddleware, buildSecurityHeadersMiddleware } from './middleware/security.ts';
import { adminRoutes, adminUnlockRoutes } from './modules/admin/routes.ts';
import { authRoutes } from './modules/auth/routes.ts';
import { bookingRoutes } from './modules/bookings/routes.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { openApiRoutes } from './modules/openapi/docs.ts';
import { ownerRoutes } from './modules/owner/routes.ts';
import { catalogRoutes } from './modules/pgs/routes.ts';
import { userActionRoutes } from './modules/user-actions/routes.ts';
import type { AppBindings, AppDependencies } from './types.ts';

export function createApp(deps: AppDependencies) {
  const app = new Hono<AppBindings>();

  // Inject dependencies & default actor
  app.use('*', async (c, next) => {
    c.set('deps', deps);
    c.set('actor', null);
    await next();
  });

  // Security, observability & stability middleware
  app.use('*', correlationIdMiddleware);
  app.use('*', buildSecurityHeadersMiddleware());
  app.use('*', buildCorsMiddleware(deps.env));
  app.use('*', bodyLimit({ maxSize: 1024 * 1024 })); // 1 MB JSON body limit
  app.use('/api/*', timeout(15_000)); // 15s request timeout guard
  app.use(
    '/api/*',
    rateLimit({ bucket: 'global', limit: deps.env.RATE_LIMIT_GLOBAL_PER_MIN }),
  );

  // Health checks (unversioned for load balancers)
  app.route('/', healthRoutes);

  // Versioned /api/v1 router
  const v1 = new Hono<AppBindings>();
  v1.route('/', openApiRoutes);
  v1.route('/auth', authRoutes);
  v1.route('/', catalogRoutes);
  v1.route('/', userActionRoutes);
  v1.route('/bookings', bookingRoutes);
  v1.route('/owner', ownerRoutes);
  v1.route('/admin', adminUnlockRoutes);
  v1.route('/admin', adminRoutes);

  app.route('/api/v1', v1);

  // Safe 404 handler
  app.notFound((c) => {
    return c.json(
      {
        ok: false,
        error: { code: 'NOT_FOUND', message: `Route not found: ${c.req.method} ${c.req.path}` },
        meta: { correlationId: c.get('correlationId') ?? 'unknown' },
      },
      404,
    );
  });

  // Centralized error envelope (never leaks stack traces in production)
  app.onError((err, c) => {
    const correlationId = c.get('correlationId') ?? 'unknown';

    if (err instanceof AppError) {
      return c.json(
        {
          ok: false,
          error: {
            code: err.code,
            message: err.message,
            ...(err.details !== undefined ? { details: err.details } : {}),
          },
          meta: { correlationId },
        },
        err.status,
      );
    }

    deps.logger.error('unhandled_error', {
      correlationId,
      path: c.req.path,
      method: c.req.method,
      error: err.message,
      ...(deps.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
    });

    return c.json(
      {
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
        meta: { correlationId },
      },
      500,
    );
  });

  return app;
}
