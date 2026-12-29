import {
  ROLE_HIERARCHY,
  ROLE_PERMISSIONS,
  type CaretakerPermission,
  type Permission,
  type Role,
} from '../constants/roles.ts';

export interface AuthActor {
  userId: string;
  roles: readonly Role[];
  ownerProfileId?: string | null;
  caretakerAssignments?: readonly {
    pgId: string;
    permissions: Partial<Record<CaretakerPermission, boolean>>;
  }[];
}

export function hasRole(actor: AuthActor | null | undefined, allowed: readonly Role[]): boolean {
  if (!actor) return false;
  return actor.roles.some((r) => allowed.includes(r));
}

export function hasMinimumRole(actor: AuthActor | null | undefined, minRole: Role): boolean {
  if (!actor) return false;
  const threshold = ROLE_HIERARCHY[minRole];
  return actor.roles.some((r) => ROLE_HIERARCHY[r] >= threshold);
}

export function hasPermission(
  actor: AuthActor | null | undefined,
  permission: Permission,
): boolean {
  if (!actor) return false;
  for (const role of actor.roles) {
    if (ROLE_PERMISSIONS[role].includes(permission)) {
      return true;
    }
  }
  return false;
}

export function isAdmin(actor: AuthActor | null | undefined): boolean {
  return hasRole(actor, ['admin', 'super_admin']);
}

export function canManagePg(
  actor: AuthActor | null | undefined,
  pgOwnerProfileId: string,
): boolean {
  if (!actor) return false;
  if (isAdmin(actor)) return true;
  return hasRole(actor, ['owner']) && actor.ownerProfileId === pgOwnerProfileId;
}

export function canActAsCaretakerOnPg(
  actor: AuthActor | null | undefined,
  pgId: string,
  pgOwnerProfileId: string,
  requiredPermission: CaretakerPermission,
): boolean {
  if (!actor) return false;
  if (canManagePg(actor, pgOwnerProfileId)) return true;
  if (!hasRole(actor, ['caretaker'])) return false;
  const assignment = actor.caretakerAssignments?.find((a) => a.pgId === pgId);
  return assignment?.permissions[requiredPermission] === true;
}
