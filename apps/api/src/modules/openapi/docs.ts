import { Hono } from 'hono';
import type { AppBindings } from '../../types.ts';

export const openApiRoutes = new Hono<AppBindings>();

openApiRoutes.get('/openapi.json', (c) => {
  return c.json({
    openapi: '3.1.0',
    info: {
      title: 'ORO HOME API (Ahmedabad PG Platform)',
      version: '1.0.0',
      description:
        'Versioned /api/v1 backend serving Web, Owner, Admin SPAs and future Flutter/React Native apps. Exclusively scoped to Ahmedabad, Gujarat.',
    },
    servers: [{ url: '/api/v1', description: 'API v1 base' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    paths: {
      '/auth/register': { post: { summary: 'Register user or PG owner (Argon2id)' } },
      '/auth/login': { post: { summary: 'Login (Bearer JWT + HttpOnly refresh cookie for web)' } },
      '/auth/refresh': { post: { summary: 'Rotate refresh token (with replay family revocation)' } },
      '/auth/logout': { post: { summary: 'Revoke refresh token and clear cookie' } },
      '/auth/me': { get: { summary: 'Get authenticated user profile', security: [{ bearerAuth: [] }] } },
      '/localities': { get: { summary: 'List Ahmedabad localities (cached)' } },
      '/amenities': { get: { summary: 'List amenities catalog (cached)' } },
      '/pgs': { get: { summary: 'Search verified Ahmedabad PGs (cursor pagination, cached)' } },
      '/pgs/{slugOrId}': { get: { summary: 'Get PG details with rooms, beds & amenities' } },
      '/wishlist/{pgId}': {
        post: { summary: 'Add PG to wishlist', security: [{ bearerAuth: [] }] },
        delete: { summary: 'Remove PG from wishlist', security: [{ bearerAuth: [] }] },
      },
      '/visits': { post: { summary: 'Book a PG visit', security: [{ bearerAuth: [] }] } },
      '/bookings': {
        post: {
          summary: 'Reserve a bed atomically (requires Idempotency-Key header)',
          security: [{ bearerAuth: [] }],
        },
      },
      '/assistance-tickets': { post: { summary: 'Request Free ORU Assistance' } },
      '/owner/pgs': {
        get: { summary: 'List owner PGs', security: [{ bearerAuth: [] }] },
        post: { summary: 'Create Ahmedabad PG property', security: [{ bearerAuth: [] }] },
      },
      '/owner/beds/{bedId}': {
        patch: { summary: 'Toggle bed occupancy status (owner/scoped caretaker)', security: [{ bearerAuth: [] }] },
      },
      '/admin/pgs/{pgId}/verify': {
        patch: { summary: 'Verify/reject PG property (audited)', security: [{ bearerAuth: [] }] },
      },
      '/admin/audit-logs': {
        get: { summary: 'View immutable audit logs', security: [{ bearerAuth: [] }] },
      },
    },
  });
});
