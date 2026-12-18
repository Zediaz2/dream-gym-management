import { describe, expect, it } from 'vitest';
import { calculateCartTotals, calculateSaleItems, summarizeTodayTransactions } from './counter';
import type { Entrance, MembershipPayment, Sale } from '../types/schema';

describe('counter totals', () => {
  it('calculates sale items and combined cart totals in integer centavos', () => {
    const items = calculateSaleItems([
      { productId: 'p1', productName: 'Whey', quantity: 2, unitPriceCentavos: 5000 },
      { productId: 'p2', productName: 'Creatine', quantity: 0, unitPriceCentavos: 3000 },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.subtotalCentavos).toBe(10000);

    const totals = calculateCartTotals(4000, items);
    expect(totals).toEqual({
      entranceCentavos: 4000,
      productsCentavos: 10000,
      totalCentavos: 14000,
    });
  });
});

describe('summarizeTodayTransactions', () => {
  it('sums non-voided cash, gcash, and maya totals for today in Manila time', () => {
    const today = '2026-12-18';
    const entrances: Entrance[] = [
      {
        id: 'e1',
        kind: 'walkin_regular',
        amountCentavos: 4000,
        paymentMethod: 'cash',
        shiftId: 's1',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '2026-12-18T10:00:00.000Z',
        updatedAt: '2026-12-18T10:00:00.000Z',
      },
      {
        id: 'e2',
        kind: 'walkin_student',
        amountCentavos: 3000,
        paymentMethod: 'gcash',
        shiftId: 's1',
        recordedBy: 'u1',
        voided: true,
        voidStatus: 'approved',
        createdAt: '2026-12-18T11:00:00.000Z',
        updatedAt: '2026-12-18T11:00:00.000Z',
      },
    ];
    const sales: Sale[] = [
      {
        id: 's1',
        items: [
          {
            productId: 'p1',
            productName: 'Whey',
            quantity: 1,
            unitPriceCentavos: 5000,
            subtotalCentavos: 5000,
          },
        ],
        totalCentavos: 5000,
        paymentMethod: 'gcash',
        gcashRef: 'GC999',
        shiftId: 's1',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '2026-12-18T12:00:00.000Z',
        updatedAt: '2026-12-18T12:00:00.000Z',
      },
    ];
    const payments: MembershipPayment[] = [];

    const summary = summarizeTodayTransactions(entrances, sales, payments, today);
    expect(summary.items).toHaveLength(3);
    expect(summary.totalCentavos).toBe(9000);
    expect(summary.cashCentavos).toBe(4000);
    expect(summary.gcashCentavos).toBe(5000);
    expect(summary.mayaCentavos).toBe(0);
  });
});
