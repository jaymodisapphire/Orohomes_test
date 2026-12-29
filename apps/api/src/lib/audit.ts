import { auditLogs } from '@oro/db';
import type { Context } from 'hono';
import type { AppBindings } from '../types.ts';

export interface AuditEntryInput {
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: Record<string, unknown> | null;
  afterJson?: Record<string, unknown> | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function writeAuditLog(c: Context<AppBindings>, input: AuditEntryInput, tx?: any) {
  const db = tx ?? c.get('deps').db;
  const actor = c.get('actor');
  const correlationId = c.get('correlationId');
  const ip =
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
    c.req.header('cf-connecting-ip') ??
    'unknown';

  await db.insert(auditLogs).values({
    correlationId,
    actorId: actor?.userId ?? null,
    actorRole: actor?.roles.join(',') ?? 'anonymous',
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    ipAddress: ip.slice(0, 64),
    userAgent: c.req.header('user-agent')?.slice(0, 300) ?? null,
    beforeJson: input.beforeJson ?? null,
    afterJson: input.afterJson ?? null,
  });
}
