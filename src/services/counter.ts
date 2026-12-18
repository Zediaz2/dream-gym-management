import { assertPermission } from '../auth/permissions';
import {
  auditRepo,
  createAuditActor,
  entrancesRepo,
  membershipPaymentsRepo,
  salesRepo,
} from '../db/repositories';
import { calculateCartTotals } from '../domain/counter';
import type { Entrance, PaymentMethod, Sale, SaleItem, User } from '../types/schema';
import { createId } from '../utils/format';
import { getOpenShiftOrThrow } from './shifts';

export type VoidTargetType = 'entrance' | 'sale' | 'membership_payment';

export interface CounterTransactionInput {
  walkinKind?: 'walkin_regular' | 'walkin_student';
  walkinCentavos?: number;
  items: SaleItem[];
  paymentMethod: PaymentMethod;
  gcashRef?: string;
  shiftId?: string;
}

export async function recordCounterTransaction(
  actor: User,
  input: CounterTransactionInput,
): Promise<{ entrance?: Entrance; sale?: Sale; totalCentavos: number }> {
  if (input.walkinKind) {
    assertPermission(actor.role, 'walkin');
  }
  if (input.items.length > 0) {
    assertPermission(actor.role, 'product_sale');
  }
  assertPermission(actor.role, 'payment');

  const entranceCentavos = input.walkinKind ? (input.walkinCentavos ?? 0) : 0;
  const totals = calculateCartTotals(entranceCentavos, input.items);
  if (!input.walkinKind && input.items.length === 0) {
    throw new Error('Select a walk-in entrance or at least one product.');
  }

  const now = new Date().toISOString();
  const shiftId = input.shiftId ?? (await getOpenShiftOrThrow()).id;
  const cleanRef = input.gcashRef?.trim() || undefined;

  let entrance: Entrance | undefined;
  if (input.walkinKind) {
    entrance = {
      id: createId(),
      kind: input.walkinKind,
      amountCentavos: entranceCentavos,
      paymentMethod: input.paymentMethod,
      gcashRef: cleanRef,
      shiftId,
      recordedBy: actor.id,
      voided: false,
      voidStatus: 'none',
      createdAt: now,
      updatedAt: now,
      syncPending: true,
    };
    await entrancesRepo.save(entrance);
  }

  let sale: Sale | undefined;
  if (input.items.length > 0) {
    sale = {
      id: createId(),
      items: input.items,
      totalCentavos: totals.productsCentavos,
      paymentMethod: input.paymentMethod,
      gcashRef: cleanRef,
      entranceId: entrance?.id,
      shiftId,
      recordedBy: actor.id,
      voided: false,
      voidStatus: 'none',
      createdAt: now,
      updatedAt: now,
      syncPending: true,
    };
    await salesRepo.save(sale);
  }

  return { entrance, sale, totalCentavos: totals.totalCentavos };
}

async function getVoidTarget(targetType: VoidTargetType, targetId: string) {
  if (targetType === 'entrance') return entrancesRepo.getById(targetId);
  if (targetType === 'sale') return salesRepo.getById(targetId);
  return membershipPaymentsRepo.getById(targetId);
}

async function saveVoidTarget(
  targetType: VoidTargetType,
  record: Entrance | Sale | Awaited<ReturnType<typeof membershipPaymentsRepo.getById>>,
) {
  if (!record) return;
  if (targetType === 'entrance') return entrancesRepo.save(record as Entrance);
  if (targetType === 'sale') return salesRepo.save(record as Sale);
  return membershipPaymentsRepo.save(
    record as NonNullable<Awaited<ReturnType<typeof membershipPaymentsRepo.getById>>>,
  );
}

export async function requestVoid(
  actor: User,
  targetType: VoidTargetType,
  targetId: string,
  reason: string,
): Promise<void> {
  assertPermission(actor.role, 'void_request');
  const cleanReason = reason.trim();
  if (!cleanReason) throw new Error('A reason is required to request a void.');

  const record = await getVoidTarget(targetType, targetId);
  if (!record) throw new Error('Transaction not found.');
  if (record.voided) throw new Error('Transaction is already voided.');

  const now = new Date().toISOString();
  await saveVoidTarget(targetType, {
    ...record,
    voidStatus: 'pending',
    voidReason: cleanReason,
    updatedAt: now,
    syncPending: true,
  });

  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'void_requested',
    targetType,
    targetId,
    reason: cleanReason,
  });
}

export async function approveVoid(
  actor: User,
  targetType: VoidTargetType,
  targetId: string,
  reason?: string,
): Promise<void> {
  assertPermission(actor.role, 'void_approve');
  const record = await getVoidTarget(targetType, targetId);
  if (!record) throw new Error('Transaction not found.');
  if (record.voided) throw new Error('Transaction is already voided.');

  const finalReason = reason?.trim() || record.voidReason || 'Approved by owner';
  const now = new Date().toISOString();
  await saveVoidTarget(targetType, {
    ...record,
    voided: true,
    voidStatus: 'approved',
    voidReason: finalReason,
    voidedBy: actor.id,
    updatedAt: now,
    syncPending: true,
  });

  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'void_approved',
    targetType,
    targetId,
    reason: finalReason,
  });
}

export async function rejectVoid(
  actor: User,
  targetType: VoidTargetType,
  targetId: string,
): Promise<void> {
  assertPermission(actor.role, 'void_approve');
  const record = await getVoidTarget(targetType, targetId);
  if (!record) throw new Error('Transaction not found.');

  const now = new Date().toISOString();
  await saveVoidTarget(targetType, {
    ...record,
    voidStatus: 'rejected',
    updatedAt: now,
    syncPending: true,
  });

  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'void_rejected',
    targetType,
    targetId,
    reason: record.voidReason,
  });
}
