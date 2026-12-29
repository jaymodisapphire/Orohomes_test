import { ownerProfiles, pgCaretakers, roles, userRoles, users } from '@oro/db';
import { hasPermission, hasRole, type AuthActor, type Permission, type Role } from '@oro/shared';
import { and, eq, isNull } from 'drizzle-orm';
import type { Context, MiddlewareHandler } from 'hono';
import { verifyAccessToken } from '../lib/crypto.ts';
import { Errors } from '../lib/errors.ts';
import type { AppBindings } from '../types.ts';

async function loadActorById(c: Context<AppBindings>, userId: string): Promise<AuthActor | null> {
  const { db } = c.get('deps');
  const [user] = await db
    .select({ id: users.id, isActive: users.isActive })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);

  if (!user || !user.isActive) return null;

  const assignedRoles = await db
    .select({ name: roles.name })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));

  const roleList = assignedRoles.map((r) => r.name as Role);

  const [owner] = await db
    .select({ id: ownerProfiles.id })
    .from(ownerProfiles)
    .where(eq(ownerProfiles.userId, userId))
    .limit(1);

  const assignments = await db
    .select({
      pgId: pgCaretakers.pgId,
      permissionsJson: pgCaretakers.permissionsJson,
    })
    .from(pgCaretakers)
    .where(and(eq(pgCaretakers.userId, userId), eq(pgCaretakers.isActive, true)));

  return {
    userId,
    roles: roleList,
    ownerProfileId: owner?.id ?? null,
    caretakerAssignments: assignments.map((a) => ({
      pgId: a.pgId,
      permissions: a.permissionsJson ?? {},
    })),
  };
}

export const optionalAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  c.set('actor', null);
  const authHeader = c.req.header('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const claims = await verifyAccessToken(token, c.get('deps').env);
    if (claims) {
      const actor = await loadActorById(c, claims.sub);
      c.set('actor', actor);
    }
  }
  await next();
};

export const requireAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  const authHeader = c.req.header('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw Errors.unauthorized('Missing Bearer access token');
  }
  const token = authHeader.slice(7).trim();
  const claims = await verifyAccessToken(token, c.get('deps').env);
  if (!claims) {
    throw Errors.unauthorized('Invalid or expired access token', 'TOKEN_INVALID');
  }
  const actor = await loadActorById(c, claims.sub);
  if (!actor) {
    throw Errors.unauthorized('Account inactive or not found', 'ACCOUNT_DISABLED');
  }
  c.set('actor', actor);
  await next();
};

export function requireRole(...allowed: Role[]): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const actor = c.get('actor');
    if (!actor) throw Errors.unauthorized();
    if (!hasRole(actor, allowed)) {
      throw Errors.forbidden(`Requires one of roles: ${allowed.join(', ')}`);
    }
    await next();
  };
}

export function requirePermission(permission: Permission): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const actor = c.get('actor');
    if (!actor) throw Errors.unauthorized();
    if (!hasPermission(actor, permission)) {
      throw Errors.forbidden(`Missing required permission: ${permission}`);
    }
    await next();
  };
}
