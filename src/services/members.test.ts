import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DB_NAME, resetDbConnectionForTests } from '../db/idb';
import { createInitialOwner } from './admin';
import { openShift } from './shifts';
import {
  chargeWalkinForExpiredMember,
  checkInMember,
  getMemberHistory,
  importMembersBatch,
  renewMember,
  saveMember,
} from './members';
import { DEFAULT_SETTINGS } from '../types/schema';

describe('member services', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });

  it('checks in active members, blocks expired members, and supports renew or walk-in', async () => {
    const owner = await createInitialOwner('Kuya Orlie', '1234');
    await openShift(owner, 0);
    const today = '2026-12-18';

    const activeMember = await saveMember(owner, {
      name: 'Juan Dela Cruz',
      contact: '09171234567',
      startDate: '2026-12-01',
      expiryDate: '2027-01-01',
    });

    const entrance = await checkInMember(owner, activeMember, DEFAULT_SETTINGS, today);
    expect(entrance.kind).toBe('member');

    const expiredMember = await saveMember(owner, {
      name: 'Pedro Penduko',
      startDate: '2026-10-01',
      expiryDate: '2026-11-01',
    });

    await expect(checkInMember(owner, expiredMember, DEFAULT_SETTINGS, today)).rejects.toThrow(
      /expired/i,
    );

    const walkin = await chargeWalkinForExpiredMember(owner, expiredMember, {
      kind: 'walkin_regular',
      amountCentavos: 4000,
      paymentMethod: 'cash',
    });
    expect(walkin.amountCentavos).toBe(4000);

    const renewed = await renewMember(owner, expiredMember, {
      amountCentavos: 80000,
      paymentMethod: 'gcash',
      gcashRef: 'GC123',
      todayDate: today,
    });
    expect(renewed.member.expiryDate).toBe('2027-01-18');

    const history = await getMemberHistory(expiredMember.id);
    expect(history.payments).toHaveLength(1);
    expect(history.entrances).toHaveLength(1);

    const imported = await importMembersBatch(owner, [
      { name: 'Ana', startDate: '2026-12-18', expiryDate: '2027-01-18' },
    ]);
    expect(imported).toHaveLength(1);
  });
});
