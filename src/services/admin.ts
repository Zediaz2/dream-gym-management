import { assertPermission } from '../auth/permissions';
import { generateSalt, hashPin, isValidPin } from '../auth/pin';
import {
  auditRepo,
  createAuditActor,
  productsRepo,
  settingsRepo,
  usersRepo,
} from '../db/repositories';
import type { GymSettings, Product, Role, User } from '../types/schema';
import { createId } from '../utils/format';

export async function createInitialOwner(name: string, pin: string): Promise<User> {
  const existing = await usersRepo.getAll();
  if (existing.length > 0) {
    throw new Error('Users already exist.');
  }
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Name is required.');
  if (!isValidPin(pin)) throw new Error('PIN must be 4 to 6 digits.');

  const now = new Date().toISOString();
  const pinSalt = generateSalt();
  const pinHash = await hashPin(pin, pinSalt);
  const owner: User = {
    id: createId(),
    name: cleanName,
    role: 'owner',
    pinSalt,
    pinHash,
    active: true,
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await usersRepo.save(owner);
  await auditRepo.log({
    ...createAuditActor(owner),
    action: 'user_created',
    targetType: 'user',
    targetId: owner.id,
    details: `Initial owner account created: ${owner.name}`,
  });

  return owner;
}

export async function createUserByOwner(
  actor: User,
  input: { name: string; role: Role; pin: string },
): Promise<User> {
  assertPermission(actor.role, 'manage_users');

  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Name is required.');
  if (!isValidPin(input.pin)) throw new Error('PIN must be 4 to 6 digits.');

  const now = new Date().toISOString();
  const pinSalt = generateSalt();
  const pinHash = await hashPin(input.pin, pinSalt);
  const user: User = {
    id: createId(),
    name: cleanName,
    role: input.role,
    pinSalt,
    pinHash,
    active: true,
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await usersRepo.save(user);
  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'user_created',
    targetType: 'user',
    targetId: user.id,
    details: `Created ${user.role}: ${user.name}`,
  });

  return user;
}

export async function toggleUserActiveByOwner(actor: User, targetUser: User): Promise<User> {
  assertPermission(actor.role, 'manage_users');
  if (actor.id === targetUser.id && targetUser.active) {
    throw new Error('Cannot deactivate the currently logged-in owner.');
  }

  const updated: User = {
    ...targetUser,
    active: !targetUser.active,
    updatedAt: new Date().toISOString(),
    syncPending: true,
  };
  await usersRepo.save(updated);
  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'user_updated',
    targetType: 'user',
    targetId: updated.id,
    details: `${updated.active ? 'Activated' : 'Deactivated'} user ${updated.name}`,
  });
  return updated;
}

export async function updateSettingsByOwner(
  actor: User,
  patch: Partial<Omit<GymSettings, 'id' | 'updatedAt' | 'updatedBy'>>,
): Promise<GymSettings> {
  assertPermission(actor.role, 'edit_settings');
  const current = await settingsRepo.get();
  const next: GymSettings = {
    ...current,
    ...patch,
    id: 'default',
    updatedAt: new Date().toISOString(),
    updatedBy: actor.id,
  };

  await settingsRepo.save(next);
  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'settings_updated',
    targetType: 'settings',
    targetId: 'default',
    details: `Updated rates/settings (regular=${next.walkinRegularCentavos}, student=${next.walkinStudentCentavos}, membership=${next.membershipPriceCentavos})`,
  });
  return next;
}

export async function saveProductByOwner(
  actor: User,
  input: { id?: string; name: string; priceCentavos: number; active: boolean },
): Promise<Product> {
  assertPermission(actor.role, 'edit_settings');
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Product name is required.');
  if (!Number.isSafeInteger(input.priceCentavos) || input.priceCentavos < 0) {
    throw new Error('Price must be a valid non-negative integer in centavos.');
  }

  const now = new Date().toISOString();
  const existing = input.id ? await productsRepo.getById(input.id) : undefined;
  const product: Product = existing
    ? {
        ...existing,
        name: cleanName,
        priceCentavos: input.priceCentavos,
        active: input.active,
        updatedAt: now,
        syncPending: true,
      }
    : {
        id: createId(),
        name: cleanName,
        priceCentavos: input.priceCentavos,
        active: input.active,
        createdAt: now,
        updatedAt: now,
        syncPending: true,
      };

  await productsRepo.save(product);
  await auditRepo.log({
    ...createAuditActor(actor),
    action: existing ? 'product_updated' : 'product_created',
    targetType: 'product',
    targetId: product.id,
    details: `${product.name} (${product.priceCentavos} centavos, active=${product.active})`,
  });
  return product;
}
