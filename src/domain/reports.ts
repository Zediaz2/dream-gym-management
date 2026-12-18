import type {
  Entrance,
  Expense,
  ExpenseCategory,
  Member,
  MembershipPayment,
  Sale,
} from '../types/schema';
import { MANILA_TZ, toManilaDateString } from '../utils/format';
import { getMemberStatus, type MemberStatus } from './members';

function toManilaMonthString(isoUtc: string): string | null {
  const dt = new Date(isoUtc);
  if (Number.isNaN(dt.getTime())) return null;
  return toManilaDateString(dt).slice(0, 7);
}

function toManilaHourAndWeekday(isoUtc: string): { hour: number; weekday: string } | null {
  const dt = new Date(isoUtc);
  if (Number.isNaN(dt.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: MANILA_TZ,
    hour: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(dt);
  const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '0';
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  return { hour: Number(hourStr) % 24, weekday };
}

export interface DailySummary {
  date: string;
  entranceCentavos: number;
  membershipCentavos: number;
  productsCentavos: number;
  totalCentavos: number;
  cashCentavos: number;
  gcashCentavos: number;
  mayaCentavos: number;
}

export function buildDailySummary(
  entrances: Entrance[],
  sales: Sale[],
  payments: MembershipPayment[],
  manilaDate: string,
): DailySummary {
  let entranceCentavos = 0;
  let membershipCentavos = 0;
  let productsCentavos = 0;
  let cashCentavos = 0;
  let gcashCentavos = 0;
  let mayaCentavos = 0;

  const addMethod = (amount: number, method?: string) => {
    if (amount <= 0) return;
    if (method === 'cash') cashCentavos += amount;
    else if (method === 'gcash') gcashCentavos += amount;
    else if (method === 'maya') mayaCentavos += amount;
  };

  for (const e of entrances) {
    if (e.voided || e.amountCentavos <= 0) continue;
    if (toManilaDateString(new Date(e.createdAt)) !== manilaDate) continue;
    entranceCentavos += e.amountCentavos;
    addMethod(e.amountCentavos, e.paymentMethod);
  }

  for (const p of payments) {
    if (p.voided || p.amountCentavos <= 0) continue;
    if (toManilaDateString(new Date(p.createdAt)) !== manilaDate) continue;
    membershipCentavos += p.amountCentavos;
    addMethod(p.amountCentavos, p.paymentMethod);
  }

  for (const s of sales) {
    if (s.voided || s.totalCentavos <= 0) continue;
    if (toManilaDateString(new Date(s.createdAt)) !== manilaDate) continue;
    productsCentavos += s.totalCentavos;
    addMethod(s.totalCentavos, s.paymentMethod);
  }

  return {
    date: manilaDate,
    entranceCentavos,
    membershipCentavos,
    productsCentavos,
    totalCentavos: entranceCentavos + membershipCentavos + productsCentavos,
    cashCentavos,
    gcashCentavos,
    mayaCentavos,
  };
}

export interface MonthlyReport {
  yearMonth: string;
  incomeCentavos: number;
  expensesCentavos: number;
  profitCentavos: number;
  expensesByCategory: Record<ExpenseCategory, number>;
}

export function buildMonthlyReport(
  entrances: Entrance[],
  sales: Sale[],
  payments: MembershipPayment[],
  expenses: Expense[],
  yearMonth: string,
): MonthlyReport {
  let incomeCentavos = 0;
  let expensesCentavos = 0;

  const expensesByCategory: Record<ExpenseCategory, number> = {
    rent: 0,
    electricity: 0,
    salary: 0,
    repairs: 0,
    restocking: 0,
    other: 0,
  };

  for (const e of entrances) {
    if (!e.voided && toManilaMonthString(e.createdAt) === yearMonth) {
      incomeCentavos += e.amountCentavos;
    }
  }
  for (const s of sales) {
    if (!s.voided && toManilaMonthString(s.createdAt) === yearMonth) {
      incomeCentavos += s.totalCentavos;
    }
  }
  for (const p of payments) {
    if (!p.voided && toManilaMonthString(p.createdAt) === yearMonth) {
      incomeCentavos += p.amountCentavos;
    }
  }
  for (const exp of expenses) {
    if (!exp.voided && toManilaMonthString(exp.createdAt) === yearMonth) {
      expensesCentavos += exp.amountCentavos;
      expensesByCategory[exp.category] += exp.amountCentavos;
    }
  }

  return {
    yearMonth,
    incomeCentavos,
    expensesCentavos,
    profitCentavos: incomeCentavos - expensesCentavos,
    expensesByCategory,
  };
}

export interface BestSellerRow {
  productName: string;
  quantity: number;
  revenueCentavos: number;
}

export function buildBestSellers(sales: Sale[], yearMonth?: string): BestSellerRow[] {
  const map = new Map<string, BestSellerRow>();
  for (const s of sales) {
    if (s.voided) continue;
    if (yearMonth && toManilaMonthString(s.createdAt) !== yearMonth) continue;
    for (const item of s.items) {
      const existing = map.get(item.productName) ?? {
        productName: item.productName,
        quantity: 0,
        revenueCentavos: 0,
      };
      existing.quantity += item.quantity;
      existing.revenueCentavos += item.subtotalCentavos;
      map.set(item.productName, existing);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => b.quantity - a.quantity || b.revenueCentavos - a.revenueCentavos,
  );
}

export interface ExpiringMemberRow {
  id: string;
  name: string;
  contact?: string;
  expiryDate: string;
  status: MemberStatus;
}

export function buildExpiringMembers(
  members: Member[],
  todayManilaDate: string,
  expiringSoonDays: number,
): ExpiringMemberRow[] {
  return members
    .filter((m) => m.active)
    .map((m) => ({
      id: m.id,
      name: m.name,
      contact: m.contact,
      expiryDate: m.expiryDate,
      status: getMemberStatus(m.expiryDate, todayManilaDate, expiringSoonDays),
    }))
    .filter((m) => m.status === 'expiring' || m.status === 'expired')
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

export interface AttendanceTrends {
  totalEntrances: number;
  byDay: Array<{ date: string; count: number }>;
  byHour: Array<{ hour: number; count: number }>;
  byWeekday: Array<{ weekday: string; count: number }>;
}

export function buildAttendanceTrends(entrances: Entrance[], yearMonth?: string): AttendanceTrends {
  const dayMap = new Map<string, number>();
  const hourMap = new Map<number, number>();
  const weekdayMap = new Map<string, number>();
  let totalEntrances = 0;

  for (const e of entrances) {
    if (e.voided) continue;
    if (yearMonth && toManilaMonthString(e.createdAt) !== yearMonth) continue;
    totalEntrances += 1;
    const date = toManilaDateString(new Date(e.createdAt));
    dayMap.set(date, (dayMap.get(date) ?? 0) + 1);

    const hw = toManilaHourAndWeekday(e.createdAt);
    if (hw) {
      hourMap.set(hw.hour, (hourMap.get(hw.hour) ?? 0) + 1);
      weekdayMap.set(hw.weekday, (weekdayMap.get(hw.weekday) ?? 0) + 1);
    }
  }

  return {
    totalEntrances,
    byDay: Array.from(dayMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.date.localeCompare(a.date)),
    byHour: Array.from(hourMap.entries())
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => b.count - a.count || a.hour - b.hour),
    byWeekday: Array.from(weekdayMap.entries())
      .map(([weekday, count]) => ({ weekday, count }))
      .sort((a, b) => b.count - a.count),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
}
