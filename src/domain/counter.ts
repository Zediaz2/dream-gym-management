import type {
  Entrance,
  MembershipPayment,
  PaymentMethod,
  Sale,
  SaleItem,
  VoidStatus,
} from '../types/schema';
import { toManilaDateString } from '../utils/format';

export interface CartTotals {
  entranceCentavos: number;
  productsCentavos: number;
  totalCentavos: number;
}

export function calculateSaleItems(
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPriceCentavos: number;
  }>,
): SaleItem[] {
  return items
    .filter((i) => i.quantity > 0)
    .map((i) => ({
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      unitPriceCentavos: i.unitPriceCentavos,
      subtotalCentavos: i.quantity * i.unitPriceCentavos,
    }));
}

export function calculateCartTotals(entranceCentavos: number, items: SaleItem[]): CartTotals {
  const productsCentavos = items.reduce((sum, item) => sum + item.subtotalCentavos, 0);
  return {
    entranceCentavos,
    productsCentavos,
    totalCentavos: entranceCentavos + productsCentavos,
  };
}

export interface TodayTransactionItem {
  id: string;
  targetType: 'entrance' | 'sale' | 'membership_payment';
  createdAt: string;
  label: string;
  amountCentavos: number;
  paymentMethod?: PaymentMethod;
  gcashRef?: string;
  voided: boolean;
  voidStatus: VoidStatus;
  voidReason?: string;
}

export interface TodayTotalsSummary {
  items: TodayTransactionItem[];
  totalCentavos: number;
  cashCentavos: number;
  gcashCentavos: number;
  mayaCentavos: number;
}

export function isSameManilaDay(isoUtc: string, manilaDate: string): boolean {
  const dt = new Date(isoUtc);
  if (Number.isNaN(dt.getTime())) return false;
  return toManilaDateString(dt) === manilaDate;
}

export function summarizeTodayTransactions(
  entrances: Entrance[],
  sales: Sale[],
  payments: MembershipPayment[],
  todayManilaDate: string,
): TodayTotalsSummary {
  const items: TodayTransactionItem[] = [];

  for (const e of entrances) {
    if (!isSameManilaDay(e.createdAt, todayManilaDate)) continue;
    const label =
      e.kind === 'member'
        ? 'Member Check-in'
        : e.kind === 'walkin_regular'
          ? 'Walk-in Regular'
          : 'Walk-in Student';
    items.push({
      id: e.id,
      targetType: 'entrance',
      createdAt: e.createdAt,
      label,
      amountCentavos: e.amountCentavos,
      paymentMethod: e.paymentMethod,
      gcashRef: e.gcashRef,
      voided: e.voided,
      voidStatus: e.voidStatus,
      voidReason: e.voidReason,
    });
  }

  for (const s of sales) {
    if (!isSameManilaDay(s.createdAt, todayManilaDate)) continue;
    const summary = s.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ');
    items.push({
      id: s.id,
      targetType: 'sale',
      createdAt: s.createdAt,
      label: summary || 'Product Sale',
      amountCentavos: s.totalCentavos,
      paymentMethod: s.paymentMethod,
      gcashRef: s.gcashRef,
      voided: s.voided,
      voidStatus: s.voidStatus,
      voidReason: s.voidReason,
    });
  }

  for (const p of payments) {
    if (!isSameManilaDay(p.createdAt, todayManilaDate)) continue;
    items.push({
      id: p.id,
      targetType: 'membership_payment',
      createdAt: p.createdAt,
      label: `Membership Renewal (${p.periodStart} → ${p.periodEnd})`,
      amountCentavos: p.amountCentavos,
      paymentMethod: p.paymentMethod,
      gcashRef: p.gcashRef,
      voided: p.voided,
      voidStatus: p.voidStatus,
      voidReason: p.voidReason,
    });
  }

  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  let totalCentavos = 0;
  let cashCentavos = 0;
  let gcashCentavos = 0;
  let mayaCentavos = 0;

  for (const item of items) {
    if (item.voided || item.amountCentavos <= 0) continue;
    totalCentavos += item.amountCentavos;
    if (item.paymentMethod === 'cash') cashCentavos += item.amountCentavos;
    else if (item.paymentMethod === 'gcash') gcashCentavos += item.amountCentavos;
    else if (item.paymentMethod === 'maya') mayaCentavos += item.amountCentavos;
  }

  return { items, totalCentavos, cashCentavos, gcashCentavos, mayaCentavos };
}
