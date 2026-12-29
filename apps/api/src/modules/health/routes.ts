import { LOCKED_CITY } from '@oro/shared';
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { globalMetrics } from '../../adapters/metrics.ts';
import type { AppBindings } from '../../types.ts';

export const healthRoutes = new Hono<AppBindings>();

healthRoutes.get('/healthz', (c) => {
  return c.json({
    ok: true,
    service: 'oro-home-api',
    city: LOCKED_CITY,
    timestamp: new Date().toISOString(),
  });
});

healthRoutes.get('/readyz', async (c) => {
  try {
    await c.get('deps').db.execute(sql`SELECT 1`);
    return c.json({ ok: true, db: 'connected' });
  } catch {
    return c.json({ ok: false, db: 'disconnected' }, 503);
  }
});

healthRoutes.get('/metrics', (c) => {
  return c.json({
    ok: true,
    data: globalMetrics.snapshot(),
    meta: { correlationId: c.get('correlationId') },
  });
});
