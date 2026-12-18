import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DB_NAME, resetDbConnectionForTests } from '../db/idb';
import { createInitialOwner, createUserByOwner } from './admin';
import { recordCounterTransaction } from './counter';
import { closeShift, openShift } from './shifts';

describe('shift services', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });

  it('blocks transactions when no shift is open, then opens, runs, and closes with variance', async () => {
    const owner = await createInitialOwner('Kuya Orlie', '1234');
    const staff = await createUserByOwner(owner, {
      name: 'Kuya Dick',
      role: 'staff',
      pin: '5678',
    });

    await expect(
      recordCounterTransaction(staff, {
        walkinKind: 'walkin_regular',
        walkinCentavos: 4000,
        items: [],
        paymentMethod: 'cash',
      }),
    ).rejects.toThrow(/No shift is open/);

    const shift = await openShift(staff, 50000);
    await expect(openShift(owner, 10000)).rejects.toThrow(/already open/);

    await recordCounterTransaction(staff, {
      walkinKind: 'walkin_regular',
      walkinCentavos: 4000,
      items: [],
      paymentMethod: 'cash',
    });
    await recordCounterTransaction(staff, {
      walkinKind: 'walkin_student',
      walkinCentavos: 3000,
      items: [],
      paymentMethod: 'gcash',
    });

    const closed = await closeShift(staff, shift.id, 54500, '₱5 over');
    expect(closed.status).toBe('closed');
    expect(closed.expectedCashCentavos).toBe(54000);
    expect(closed.varianceCentavos).toBe(500);
    expect(closed.gcashTotalCentavos).toBe(3000);
  });
});
