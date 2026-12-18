import { assertPermission } from '../auth/permissions';
import {
  auditRepo,
  createAuditActor,
  entrancesRepo,
  membersRepo,
  membershipPaymentsRepo,
} from '../db/repositories';
import {
  addOneCalendarMonth,
  computeRenewalPeriod,
  getMemberStatus,
  type ParsedMemberRow,
} from '../domain/members';
import type {
  Entrance,
  GymSettings,
  Member,
  MembershipPayment,
  PaymentMethod,
  User,
} from '../types/schema';
import { createId, toManilaDateString } from '../utils/format';
import { getOpenShiftOrThrow } from './shifts';

export async function saveMember(
  actor: User,
  input: {
    id?: string;
    name: string;
    contact?: string;
    startDate: string;
    expiryDate?: string;
  },
): Promise<Member> {
  assertPermission(actor.role, 'manage_member');
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Member name is required.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate)) {
    throw new Error('Start date must be YYYY-MM-DD.');
  }

  const expiryDate = input.expiryDate?.trim() || addOneCalendarMonth(input.startDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
    throw new Error('Expiry date must be YYYY-MM-DD.');
  }

  const now = new Date().toISOString();
  const existing = input.id ? await membersRepo.getById(input.id) : undefined;
  const cleanContact = input.contact?.trim() || undefined;

  const member: Member = existing
    ? {
        ...existing,
        name: cleanName,
        contact: cleanContact,
        startDate: input.startDate,
        expiryDate,
        updatedAt: now,
        syncPending: true,
      }
    : {
        id: createId(),
        name: cleanName,
        contact: cleanContact,
        startDate: input.startDate,
        expiryDate,
        active: true,
        createdAt: now,
        updatedAt: now,
        syncPending: true,
      };

  await membersRepo.save(member);
  if (existing) {
    await auditRepo.log({
      ...createAuditActor(actor),
      action: 'record_edited',
      targetType: 'member',
      targetId: member.id,
      details: `Updated member ${member.name} (expiry ${member.expiryDate})`,
    });
  }

  return member;
}

export async function checkInMember(
  actor: User,
  member: Member,
  settings: GymSettings,
  todayDate = toManilaDateString(),
  shiftId?: string,
): Promise<Entrance> {
  assertPermission(actor.role, 'checkin');
  if (!member.active) {
    throw new Error('Member is inactive.');
  }

  const status = getMemberStatus(member.expiryDate, todayDate, settings.expiringSoonDays);
  if (status === 'expired') {
    throw new Error('Membership is expired. Renew or charge as walk-in.');
  }

  const resolvedShiftId = shiftId ?? (await getOpenShiftOrThrow()).id;
  const now = new Date().toISOString();
  const entrance: Entrance = {
    id: createId(),
    kind: 'member',
    memberId: member.id,
    amountCentavos: 0,
    shiftId: resolvedShiftId,
    recordedBy: actor.id,
    voided: false,
    voidStatus: 'none',
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await entrancesRepo.save(entrance);
  return entrance;
}

export async function renewMember(
  actor: User,
  member: Member,
  input: {
    amountCentavos: number;
    paymentMethod: PaymentMethod;
    gcashRef?: string;
    todayDate?: string;
    shiftId?: string;
  },
): Promise<{ member: Member; payment: MembershipPayment }> {
  assertPermission(actor.role, 'manage_member');
  assertPermission(actor.role, 'payment');
  if (!Number.isSafeInteger(input.amountCentavos) || input.amountCentavos < 0) {
    throw new Error('Membership amount must be a valid non-negative integer in centavos.');
  }

  const todayDate = input.todayDate ?? toManilaDateString();
  const resolvedShiftId = input.shiftId ?? (await getOpenShiftOrThrow()).id;
  const { periodStart, periodEnd } = computeRenewalPeriod(member.expiryDate, todayDate);
  const now = new Date().toISOString();

  const payment: MembershipPayment = {
    id: createId(),
    memberId: member.id,
    amountCentavos: input.amountCentavos,
    paymentMethod: input.paymentMethod,
    gcashRef: input.gcashRef?.trim() || undefined,
    periodStart,
    periodEnd,
    shiftId: resolvedShiftId,
    recordedBy: actor.id,
    voided: false,
    voidStatus: 'none',
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  const updatedMember: Member = {
    ...member,
    expiryDate: periodEnd,
    updatedAt: now,
    syncPending: true,
  };

  await membershipPaymentsRepo.save(payment);
  await membersRepo.save(updatedMember);

  return { member: updatedMember, payment };
}

export async function chargeWalkinForExpiredMember(
  actor: User,
  member: Member,
  input: {
    kind: 'walkin_regular' | 'walkin_student';
    amountCentavos: number;
    paymentMethod: PaymentMethod;
    gcashRef?: string;
    shiftId?: string;
  },
): Promise<Entrance> {
  assertPermission(actor.role, 'walkin');
  assertPermission(actor.role, 'payment');

  const resolvedShiftId = input.shiftId ?? (await getOpenShiftOrThrow()).id;
  const now = new Date().toISOString();
  const entrance: Entrance = {
    id: createId(),
    kind: input.kind,
    memberId: member.id,
    amountCentavos: input.amountCentavos,
    paymentMethod: input.paymentMethod,
    gcashRef: input.gcashRef?.trim() || undefined,
    shiftId: resolvedShiftId,
    recordedBy: actor.id,
    voided: false,
    voidStatus: 'none',
    createdAt: now,
    updatedAt: now,
    syncPending: true,
  };

  await entrancesRepo.save(entrance);
  return entrance;
}

export async function importMembersBatch(actor: User, rows: ParsedMemberRow[]): Promise<Member[]> {
  assertPermission(actor.role, 'manage_member');
  const now = new Date().toISOString();
  const created: Member[] = [];

  for (const row of rows) {
    const member: Member = {
      id: createId(),
      name: row.name,
      contact: row.contact,
      startDate: row.startDate,
      expiryDate: row.expiryDate,
      active: true,
      createdAt: now,
      updatedAt: now,
      syncPending: true,
    };
    await membersRepo.save(member);
    created.push(member);
  }

  return created;
}

export async function getMemberHistory(memberId: string): Promise<{
  payments: MembershipPayment[];
  entrances: Entrance[];
}> {
  const [allPayments, allEntrances] = await Promise.all([
    membershipPaymentsRepo.getAll(),
    entrancesRepo.getAll(),
  ]);

  return {
    payments: allPayments
      .filter((p) => p.memberId === memberId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    entrances: allEntrances
      .filter((e) => e.memberId === memberId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}
