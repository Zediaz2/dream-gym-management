import { assertPermission } from '../auth/permissions';
import {
  entrancesRepo,
  expensesRepo,
  membershipPaymentsRepo,
  salesRepo,
  shiftsRepo,
} from '../db/repositories';
import { calculateShiftTotals, calculateVariance, type ShiftTotals } from '../domain/shifts';
import type { Shift, User } from '../types/schema';
import { createId } from '../utils/format';

export async function getOpenShiftOrThrow(): Promise<Shift> {
  const open = await shiftsRepo.getOpenShift();
  if (!open) {
    throw new Error('No shift is open. Open a shift first before recording transactions.');
  }
  return open;
}

export async function openShift(actor: User, startingCashCentavos: number): Promise<Shift> {
  assertPermission(actor.role, 'open_close_shift');
  if (!Number.isSafeInteger(startingCashCentavos) || startingCashCentavos < 0) {
    throw new Error('Starting cash must be a non-negative amount.');
  }

  const existing = await shiftsRepo.getOpenShift();
  if (existing) {
    throw new Error('A shift is already open. Close it before opening a new one.');
  }

  const now = new Date().toISOString();
  const shift: Shift = {
    id: createId(),
    openedBy: actor.id,
    openedAt: now,
    startingCashCentavos,
    status: 'open',
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await shiftsRepo.save(shift);
  return shift;
}

export async function getShiftLiveTotals(shift: Shift): Promise<ShiftTotals> {
  const [entrances, sales, membershipPayments, expenses] = await Promise.all([
    entrancesRepo.getAll(),
    salesRepo.getAll(),
    membershipPaymentsRepo.getAll(),
    expensesRepo.getAll(),
  ]);

  return calculateShiftTotals({
    shift,
    entrances,
    sales,
    membershipPayments,
    expenses,
  });
}

export async function closeShift(
  actor: User,
  shiftId: string,
  countedCashCentavos: number,
  notes?: string,
): Promise<Shift> {
  assertPermission(actor.role, 'open_close_shift');
  if (!Number.isSafeInteger(countedCashCentavos) || countedCashCentavos < 0) {
    throw new Error('Counted cash must be a non-negative amount.');
  }

  const shift = await shiftsRepo.getById(shiftId);
  if (!shift) throw new Error('Shift not found.');
  if (shift.status !== 'open') throw new Error('Shift is already closed.');

  const totals = await getShiftLiveTotals(shift);
  const varianceCentavos = calculateVariance(countedCashCentavos, totals.expectedCashCentavos);
  const now = new Date().toISOString();

  const closed: Shift = {
    ...shift,
    status: 'closed',
    closedBy: actor.id,
    closedAt: now,
    countedCashCentavos,
    expectedCashCentavos: totals.expectedCashCentavos,
    varianceCentavos,
    gcashTotalCentavos: totals.gcashTotalCentavos,
    notes: notes?.trim() || undefined,
    updatedAt: now,
    syncPending: true,
  };

  await shiftsRepo.save(closed);
  return closed;
}
