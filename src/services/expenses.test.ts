import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DB_NAME, resetDbConnectionForTests } from '../db/idb';
import { createInitialOwner, createUserByOwner } from './admin';
import { recordExpense, voidExpense } from './expenses';
import { openShift } from './shifts';

describe('expense services', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });

  it('allows staff/owner to record expenses, blocks relief, and supports owner void', async () => {
    const owner = await createInitialOwner('Kuya Orlie', '1234');
    const staff = await createUserByOwner(owner, {
      name: 'Kuya Dick',
      role: 'staff',
      pin: '5678',
    });
    const relief = await createUserByOwner(owner, {
      name: 'Sub',
      role: 'relief',
      pin: '9999',
    });

    await expect(
      recordExpense(relief, {
        category: 'other',
        description: 'Water',
        amountCentavos: 2000,
        paidFromTill: false,
      }),
    ).rejects.toThrow(/Permission denied/);

    const shift = await openShift(staff, 50000);
    const exp = await recordExpense(staff, {
      category: 'restocking',
      description: 'Ice',
      amountCentavos: 1500,
      paidFromTill: true,
    });
    expect(exp.shiftId).toBe(shift.id);

    await expect(voidExpense(staff, exp.id, 'Duplicate')).rejects.toThrow(/Permission denied/);
    const voided = await voidExpense(owner, exp.id, 'Duplicate');
    expect(voided.voided).toBe(true);
  });
});
