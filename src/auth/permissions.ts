import type { Role } from '../types/schema';

export type Permission =
  | 'checkin'
  | 'walkin'
  | 'product_sale'
  | 'payment'
  | 'open_close_shift'
  | 'manage_member'
  | 'record_expense'
  | 'void_request'
  | 'void_approve'
  | 'edit_settings'
  | 'view_reports'
  | 'manage_users';

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set<Permission>([
    'checkin',
    'walkin',
    'product_sale',
    'payment',
    'open_close_shift',
    'manage_member',
    'record_expense',
    'void_request',
    'void_approve',
    'edit_settings',
    'view_reports',
    'manage_users',
  ]),
  staff: new Set<Permission>([
    'checkin',
    'walkin',
    'product_sale',
    'payment',
    'open_close_shift',
    'manage_member',
    'record_expense',
    'void_request',
  ]),
  relief: new Set<Permission>([
    'checkin',
    'walkin',
    'product_sale',
    'payment',
    'open_close_shift',
    'manage_member',
  ]),
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Permission denied: ${role} cannot ${permission}`);
  }
}
