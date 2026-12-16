import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createInitialOwner,
  createUserByOwner,
  saveProductByOwner,
  updateSettingsByOwner,
} from '../services/admin';
import { DB_NAME, resetDbConnectionForTests } from './idb';
import { auditRepo, productsRepo, settingsRepo, usersRepo } from './repositories';

describe('IndexedDB repositories and admin services', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });

  it('creates initial owner, staff user, settings, products, and writes audit logs', async () => {
    const owner = await createInitialOwner('Kuya Orlie', '1234');
    const staff = await createUserByOwner(owner, {
      name: 'Kuya Dick',
      role: 'staff',
      pin: '5678',
    });

    const allUsers = await usersRepo.getAll();
    expect(allUsers).toHaveLength(2);

    const updatedSettings = await updateSettingsByOwner(owner, {
      walkinRegularCentavos: 4500,
      membershipPriceCentavos: 80000,
    });
    expect(updatedSettings.walkinRegularCentavos).toBe(4500);
    expect((await settingsRepo.get()).membershipPriceCentavos).toBe(80000);

    const product = await saveProductByOwner(owner, {
      name: 'Whey Sachet',
      priceCentavos: 5000,
      active: true,
    });
    expect((await productsRepo.getAll())[0]?.name).toBe('Whey Sachet');
    expect(product.priceCentavos).toBe(5000);

    // Staff cannot edit settings or create users
    await expect(updateSettingsByOwner(staff, { walkinRegularCentavos: 1000 })).rejects.toThrow(
      /Permission denied/,
    );

    const logs = await auditRepo.getRecent(10);
    expect(logs.length).toBeGreaterThanOrEqual(4);
    expect(logs.some((l) => l.action === 'settings_updated')).toBe(true);
    expect(logs.some((l) => l.action === 'product_created')).toBe(true);
  });
});
