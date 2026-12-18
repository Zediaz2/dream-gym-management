import { describe, expect, it } from 'vitest';
import { calculateShiftTotals, calculateVariance } from './shifts';
import type { Entrance, Expense, MembershipPayment, Sale } from '../types/schema';

describe('calculateShiftTotals', () => {
  it('computes expected cash, gcash, and maya totals while excluding voided records and other shifts', () => {
    const entrances: Entrance[] = [
      {
        id: 'e1',
        kind: 'walkin_regular',
        amountCentavos: 4000,
        paymentMethod: 'cash',
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'e2',
        kind: 'walkin_student',
        amountCentavos: 3000,
        paymentMethod: 'cash',
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: true,
        voidStatus: 'approved',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'e3',
        kind: 'walkin_regular',
        amountCentavos: 4000,
        paymentMethod: 'cash',
        shiftId: 'shift-other',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const sales: Sale[] = [
      {
        id: 's1',
        items: [],
        totalCentavos: 5000,
        paymentMethod: 'gcash',
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const membershipPayments: MembershipPayment[] = [
      {
        id: 'm1',
        memberId: 'mem-1',
        amountCentavos: 80000,
        paymentMethod: 'cash',
        periodStart: '2026-12-18',
        periodEnd: '2027-01-18',
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: false,
        voidStatus: 'none',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const expenses: Expense[] = [
      {
        id: 'ex1',
        category: 'restocking',
        description: 'Ice',
        amountCentavos: 1000,
        paidFromTill: true,
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: false,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'ex2',
        category: 'rent',
        description: 'Rent from bank',
        amountCentavos: 500000,
        paidFromTill: false,
        shiftId: 'shift-1',
        recordedBy: 'u1',
        voided: false,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const totals = calculateShiftTotals({
      shift: { id: 'shift-1', startingCashCentavos: 50000 },
      entrances,
      sales,
      membershipPayments,
      expenses,
    });

    expect(totals.cashSalesCentavos).toBe(84000);
    expect(totals.gcashTotalCentavos).toBe(5000);
    expect(totals.mayaTotalCentavos).toBe(0);
    expect(totals.cashExpensesCentavos).toBe(1000);
    // 50000 + 84000 - 1000 = 133000
    expect(totals.expectedCashCentavos).toBe(133000);
    expect(calculateVariance(132500, totals.expectedCashCentavos)).toBe(-500);
  });
});
