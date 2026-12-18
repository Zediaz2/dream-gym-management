import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DB_NAME, resetDbConnectionForTests } from '../db/idb';
import { auditRepo, entrancesRepo, salesRepo } from '../db/repositories';
import { createInitialOwner, createUserByOwner } from './admin';
import { approveVoid, recordCounterTransaction, requestVoid } from './counter';
import { openShift } from './shifts';

describe('counter and void services', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });

  it('records combined walk-in + product sale and handles staff-request / owner-approve void', async () => {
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

    await openShift(staff, 50000);

    const tx = await recordCounterTransaction(staff, {
      walkinKind: 'walkin_regular',
      walkinCentavos: 4000,
      items: [
        {
          productId: 'p1',
          productName: 'Creatine',
          quantity: 2,
          unitPriceCentavos: 2500,
          subtotalCentavos: 5000,
        },
      ],
      paymentMethod: 'gcash',
      gcashRef: 'REF-100',
    });

    expect(tx.totalCentavos).toBe(9000);
    expect(tx.entrance).toBeDefined();
    expect(tx.sale?.entranceId).toBe(tx.entrance?.id);

    // Relief cannot request void
    await expect(requestVoid(relief, 'sale', tx.sale!.id, 'Mistake')).rejects.toThrow(
      /Permission denied/,
    );

    // Staff requests void; staff cannot approve
    await requestVoid(staff, 'sale', tx.sale!.id, 'Wrong item tapped');
    await expect(approveVoid(staff, 'sale', tx.sale!.id)).rejects.toThrow(/Permission denied/);

    // Owner approves void
    await approveVoid(owner, 'sale', tx.sale!.id);
    const updatedSale = await salesRepo.getById(tx.sale!.id);
    expect(updatedSale?.voided).toBe(true);
    expect(updatedSale?.voidStatus).toBe('approved');

    const entrance = await entrancesRepo.getById(tx.entrance!.id);
    expect(entrance?.voided).toBe(false);

    const logs = await auditRepo.getRecent(10);
    expect(logs.some((l) => l.action === 'void_requested')).toBe(true);
    expect(logs.some((l) => l.action === 'void_approved')).toBe(true);
  });
});
