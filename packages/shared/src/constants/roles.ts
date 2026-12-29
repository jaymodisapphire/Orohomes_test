export const ROLES = ['user', 'owner', 'caretaker', 'admin', 'super_admin'] as const;
export type Role = (typeof ROLES)[number];

export const CARETAKER_PERMISSIONS = [
  'can_approve_visits',
  'can_toggle_occupancy',
  'can_checkin',
  'can_update_mess_menu',
] as const;
export type CaretakerPermission = (typeof CARETAKER_PERMISSIONS)[number];

export const ROLE_HIERARCHY: Record<Role, number> = {
  user: 10,
  caretaker: 20,
  owner: 30,
  admin: 80,
  super_admin: 100,
};

export const PERMISSIONS = [
  'pg:read',
  'pg:write:own',
  'pg:verify',
  'pg:feature',
  'bed:manage:own',
  'bed:toggle:assigned',
  'visit:create',
  'visit:manage:own',
  'visit:manage:assigned',
  'booking:create',
  'booking:checkin:own',
  'booking:checkin:assigned',
  'payout:read:own',
  'payout:reconcile',
  'dispute:manage',
  'lead:manage',
  'cms:manage',
  'audit:read',
  'rbac:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  user: ['pg:read', 'visit:create', 'booking:create'],
  caretaker: ['pg:read', 'bed:toggle:assigned', 'visit:manage:assigned', 'booking:checkin:assigned'],
  owner: [
    'pg:read',
    'pg:write:own',
    'bed:manage:own',
    'visit:manage:own',
    'booking:checkin:own',
    'payout:read:own',
  ],
  admin: [
    'pg:read',
    'pg:verify',
    'pg:feature',
    'payout:reconcile',
    'dispute:manage',
    'lead:manage',
    'cms:manage',
    'audit:read',
  ],
  super_admin: [...PERMISSIONS],
};
