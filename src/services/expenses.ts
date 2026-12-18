import { assertPermission } from '../auth/permissions';
import { auditRepo, createAuditActor, expensesRepo } from '../db/repositories';
import type { Expense, ExpenseCategory, User } from '../types/schema';
import { createId } from '../utils/format';
import { getOpenShiftOrThrow } from './shifts';

export async function recordExpense(
  actor: User,
  input: {
    category: ExpenseCategory;
    description: string;
    amountCentavos: number;
    paidFromTill: boolean;
    shiftId?: string;
  },
): Promise<Expense> {
  assertPermission(actor.role, 'record_expense');
  const cleanDesc = input.description.trim();
  if (!cleanDesc) throw new Error('Description is required.');
  if (!Number.isSafeInteger(input.amountCentavos) || input.amountCentavos <= 0) {
    throw new Error('Amount must be greater than zero.');
  }

  let shiftId = input.shiftId;
  if (input.paidFromTill && !shiftId) {
    shiftId = (await getOpenShiftOrThrow()).id;
  }

  const now = new Date().toISOString();
  const expense: Expense = {
    id: createId(),
    category: input.category,
    description: cleanDesc,
    amountCentavos: input.amountCentavos,
    paidFromTill: input.paidFromTill,
    shiftId,
    recordedBy: actor.id,
    voided: false,
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await expensesRepo.save(expense);
  return expense;
}

export async function voidExpense(
  actor: User,
  expenseId: string,
  reason: string,
): Promise<Expense> {
  assertPermission(actor.role, 'void_approve');
  const cleanReason = reason.trim();
  if (!cleanReason) throw new Error('A reason is required to void an expense.');

  const existing = await expensesRepo.getById(expenseId);
  if (!existing) throw new Error('Expense not found.');
  if (existing.voided) throw new Error('Expense is already voided.');

  const updated: Expense = {
    ...existing,
    voided: true,
    voidReason: cleanReason,
    voidedBy: actor.id,
    updatedAt: new Date().toISOString(),
    syncPending: true,
  };

  await expensesRepo.save(updated);
  await auditRepo.log({
    ...createAuditActor(actor),
    action: 'void_approved',
    targetType: 'expense',
    targetId: updated.id,
    reason: cleanReason,
  });

  return updated;
}
