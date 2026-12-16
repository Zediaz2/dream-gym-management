import { describe, expect, it } from 'vitest';
import { assertPermission, hasPermission } from './permissions';

describe('permissions', () => {
  it('allows owner all sensitive actions', () => {
    expect(hasPermission('owner', 'edit_settings')).toBe(true);
    expect(hasPermission('owner', 'view_reports')).toBe(true);
    expect(hasPermission('owner', 'manage_users')).toBe(true);
    expect(hasPermission('owner', 'void_approve')).toBe(true);
  });

  it('restricts staff from owner-only actions', () => {
    expect(hasPermission('staff', 'checkin')).toBe(true);
    expect(hasPermission('staff', 'record_expense')).toBe(true);
    expect(hasPermission('staff', 'void_request')).toBe(true);
    expect(hasPermission('staff', 'edit_settings')).toBe(false);
    expect(hasPermission('staff', 'view_reports')).toBe(false);
    expect(hasPermission('staff', 'manage_users')).toBe(false);
    expect(() => assertPermission('staff', 'edit_settings')).toThrow(/Permission denied/);
  });

  it('restricts relief from expenses, voids, settings, and reports', () => {
    expect(hasPermission('relief', 'checkin')).toBe(true);
    expect(hasPermission('relief', 'open_close_shift')).toBe(true);
    expect(hasPermission('relief', 'record_expense')).toBe(false);
    expect(hasPermission('relief', 'void_request')).toBe(false);
    expect(hasPermission('relief', 'edit_settings')).toBe(false);
  });
});
