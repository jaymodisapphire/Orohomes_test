import { describe, expect, it } from 'vitest';
import {
  canActAsCaretakerOnPg,
  canManagePg,
  hasMinimumRole,
  hasPermission,
  isAdmin,
  type AuthActor,
} from '../../src/domain/rbac.ts';

const userActor: AuthActor = { userId: 'u1', roles: ['user'] };
const ownerActor: AuthActor = { userId: 'o1', roles: ['owner'], ownerProfileId: 'op-1' };
const caretakerActor: AuthActor = {
  userId: 'c1',
  roles: ['caretaker'],
  caretakerAssignments: [
    { pgId: 'pg-1', permissions: { can_approve_visits: true, can_toggle_occupancy: false } },
  ],
};
const adminActor: AuthActor = { userId: 'a1', roles: ['admin'] };
const superAdminActor: AuthActor = { userId: 'sa1', roles: ['super_admin'] };

describe('RBAC guards', () => {
  it('enforces role hierarchy and admin detection', () => {
    expect(hasMinimumRole(userActor, 'owner')).toBe(false);
    expect(hasMinimumRole(ownerActor, 'owner')).toBe(true);
    expect(hasMinimumRole(adminActor, 'owner')).toBe(true);
    expect(isAdmin(ownerActor)).toBe(false);
    expect(isAdmin(adminActor)).toBe(true);
    expect(isAdmin(superAdminActor)).toBe(true);
  });

  it('checks permissions accurately', () => {
    expect(hasPermission(userActor, 'pg:verify')).toBe(false);
    expect(hasPermission(ownerActor, 'pg:write:own')).toBe(true);
    expect(hasPermission(adminActor, 'pg:verify')).toBe(true);
    expect(hasPermission(adminActor, 'rbac:manage')).toBe(false);
    expect(hasPermission(superAdminActor, 'rbac:manage')).toBe(true);
  });

  it('restricts PG management to owning owner or admin', () => {
    expect(canManagePg(ownerActor, 'op-1')).toBe(true);
    expect(canManagePg(ownerActor, 'op-2')).toBe(false);
    expect(canManagePg(userActor, 'op-1')).toBe(false);
    expect(canManagePg(adminActor, 'op-2')).toBe(true);
  });

  it('scopes caretaker strictly to assigned PG and granted flag', () => {
    expect(canActAsCaretakerOnPg(caretakerActor, 'pg-1', 'op-1', 'can_approve_visits')).toBe(true);
    expect(canActAsCaretakerOnPg(caretakerActor, 'pg-1', 'op-1', 'can_toggle_occupancy')).toBe(false);
    expect(canActAsCaretakerOnPg(caretakerActor, 'pg-2', 'op-1', 'can_approve_visits')).toBe(false);
    expect(canActAsCaretakerOnPg(ownerActor, 'pg-2', 'op-1', 'can_toggle_occupancy')).toBe(true);
  });
});
