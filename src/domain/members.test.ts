import { describe, expect, it } from 'vitest';
import {
  addOneCalendarMonth,
  computeRenewalPeriod,
  filterMembers,
  getMemberStatus,
  parseMembersCsv,
} from './members';
import type { Member } from '../types/schema';

describe('addOneCalendarMonth', () => {
  it('clamps month-end dates to the last day of the target month', () => {
    expect(addOneCalendarMonth('2026-01-31')).toBe('2026-02-28');
    expect(addOneCalendarMonth('2024-01-31')).toBe('2024-02-29'); // leap year
    expect(addOneCalendarMonth('2026-03-31')).toBe('2026-04-30');
    expect(addOneCalendarMonth('2026-12-15')).toBe('2027-01-15');
  });
});

describe('getMemberStatus', () => {
  it('returns active, expiring, or expired based on expiringSoonDays', () => {
    const today = '2026-12-18';
    expect(getMemberStatus('2026-12-17', today, 5)).toBe('expired');
    expect(getMemberStatus('2026-12-18', today, 5)).toBe('expiring');
    expect(getMemberStatus('2026-12-23', today, 5)).toBe('expiring');
    expect(getMemberStatus('2026-12-24', today, 5)).toBe('active');
  });
});

describe('computeRenewalPeriod', () => {
  it('extends from current expiry when not expired, or from today when expired', () => {
    expect(computeRenewalPeriod('2026-12-25', '2026-12-18')).toEqual({
      periodStart: '2026-12-25',
      periodEnd: '2027-01-25',
    });
    expect(computeRenewalPeriod('2026-12-10', '2026-12-18')).toEqual({
      periodStart: '2026-12-18',
      periodEnd: '2027-01-18',
    });
  });
});

describe('filterMembers', () => {
  const sample: Member[] = [
    {
      id: '1',
      name: 'Juan Dela Cruz',
      contact: '09171234567',
      startDate: '2026-12-01',
      expiryDate: '2027-01-01',
      active: true,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '2',
      name: 'Maria Santos',
      startDate: '2026-12-01',
      expiryDate: '2027-01-01',
      active: true,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: '3',
      name: 'Inactive User',
      startDate: '2026-12-01',
      expiryDate: '2027-01-01',
      active: false,
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('filters by name or contact and excludes inactive members', () => {
    expect(filterMembers(sample, 'juan').map((m) => m.id)).toEqual(['1']);
    expect(filterMembers(sample, '0917').map((m) => m.id)).toEqual(['1']);
    expect(filterMembers(sample, '').map((m) => m.id)).toEqual(['1', '2']);
  });
});

describe('parseMembersCsv', () => {
  it('parses valid rows with optional contact and dates', () => {
    const csv = [
      'name,contact,startDate,expiryDate',
      'Juan Dela Cruz,09171234567,2026-12-01,2027-01-01',
      '"Santos, Maria",,2026-12-10',
      'Pedro',
    ].join('\n');

    const result = parseMembersCsv(csv, '2026-12-18');
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      {
        name: 'Juan Dela Cruz',
        contact: '09171234567',
        startDate: '2026-12-01',
        expiryDate: '2027-01-01',
      },
      {
        name: 'Santos, Maria',
        contact: undefined,
        startDate: '2026-12-10',
        expiryDate: '2027-01-10',
      },
      {
        name: 'Pedro',
        contact: undefined,
        startDate: '2026-12-18',
        expiryDate: '2027-01-18',
      },
    ]);
  });

  it('reports invalid dates cleanly', () => {
    const result = parseMembersCsv('Pedro,,bad-date', '2026-12-18');
    expect(result.rows).toEqual([]);
    expect(result.errors).toHaveLength(1);
  });
});
