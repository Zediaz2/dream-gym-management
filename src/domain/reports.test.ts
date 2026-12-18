import { describe, expect, it } from 'vitest';
import {
  buildAttendanceTrends,
  buildBestSellers,
  buildDailySummary,
  buildExpiringMembers,
  buildMonthlyReport,
  toCsv,
} from './reports';
import type { Entrance, Expense, Member, MembershipPayment, Sale } from '../types/schema';

const sampleEntrances: Entrance[] = [
  {
    id: 'e1',
    kind: 'walkin_regular',
    amountCentavos: 4000,
    paymentMethod: 'cash',
    shiftId: 's1',
    recordedBy: 'u1',
    voided: false,
    voidStatus: 'none',
    createdAt: '2026-12-18T10:00:00.000Z', // 18:00 Manila
    updatedAt: '',
  },
  {
    id: 'e2',
    kind: 'member',
    memberId: 'm1',
    amountCentavos: 0,
    shiftId: 's1',
    recordedBy: 'u1',
    voided: false,
    voidStatus: 'none',
    createdAt: '2026-12-18T10:30:00.000Z', // 18:30 Manila
    updatedAt: '',
  },
  {
    id: 'e3',
    kind: 'walkin_student',
    amountCentavos: 3000,
    paymentMethod: 'cash',
    shiftId: 's1',
    recordedBy: 'u1',
    voided: true,
    voidStatus: 'approved',
    createdAt: '2026-12-18T11:00:00.000Z',
    updatedAt: '',
  },
];

const sampleSales: Sale[] = [
  {
    id: 'sa1',
    items: [
      {
        productId: 'p1',
        productName: 'Whey Sachet',
        quantity: 2,
        unitPriceCentavos: 5000,
        subtotalCentavos: 10000,
      },
      {
        productId: 'p2',
        productName: 'Creatine',
        quantity: 1,
        unitPriceCentavos: 2500,
        subtotalCentavos: 2500,
      },
    ],
    totalCentavos: 12500,
    paymentMethod: 'gcash',
    shiftId: 's1',
    recordedBy: 'u1',
    voided: false,
    voidStatus: 'none',
    createdAt: '2026-12-18T10:15:00.000Z',
    updatedAt: '',
  },
];

const samplePayments: MembershipPayment[] = [
  {
    id: 'mp1',
    memberId: 'm1',
    amountCentavos: 80000,
    paymentMethod: 'gcash',
    periodStart: '2026-12-18',
    periodEnd: '2027-01-18',
    shiftId: 's1',
    recordedBy: 'u1',
    voided: false,
    voidStatus: 'none',
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '',
  },
];

const sampleExpenses: Expense[] = [
  {
    id: 'ex1',
    category: 'restocking',
    description: 'Whey box',
    amountCentavos: 30000,
    paidFromTill: true,
    shiftId: 's1',
    recordedBy: 'u1',
    voided: false,
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '',
  },
];

describe('reports', () => {
  it('builds daily summary matching raw records', () => {
    const daily = buildDailySummary(sampleEntrances, sampleSales, samplePayments, '2026-12-18');
    expect(daily.entranceCentavos).toBe(4000);
    expect(daily.productsCentavos).toBe(12500);
    expect(daily.membershipCentavos).toBe(80000);
    expect(daily.totalCentavos).toBe(96500);
    expect(daily.cashCentavos).toBe(4000);
    expect(daily.gcashCentavos).toBe(92500);
  });

  it('builds monthly income, expenses, and profit', () => {
    const monthly = buildMonthlyReport(
      sampleEntrances,
      sampleSales,
      samplePayments,
      sampleExpenses,
      '2026-12',
    );
    expect(monthly.incomeCentavos).toBe(96500);
    expect(monthly.expensesCentavos).toBe(30000);
    expect(monthly.profitCentavos).toBe(66500);
    expect(monthly.expensesByCategory.restocking).toBe(30000);
  });

  it('builds best-selling items, expiring members, attendance trends, and CSV', () => {
    const best = buildBestSellers(sampleSales, '2026-12');
    expect(best.map((b) => b.productName)).toEqual(['Whey Sachet', 'Creatine']);
    expect(best[0]?.quantity).toBe(2);

    const members: Member[] = [
      {
        id: 'm1',
        name: 'Expiring Soon',
        startDate: '2026-11-20',
        expiryDate: '2026-12-20',
        active: true,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'm2',
        name: 'Active Far',
        startDate: '2026-12-18',
        expiryDate: '2027-01-18',
        active: true,
        createdAt: '',
        updatedAt: '',
      },
    ];
    const expiring = buildExpiringMembers(members, '2026-12-18', 5);
    expect(expiring.map((m) => m.name)).toEqual(['Expiring Soon']);

    const trends = buildAttendanceTrends(sampleEntrances, '2026-12');
    expect(trends.totalEntrances).toBe(2);
    expect(trends.byHour[0]).toEqual({ hour: 18, count: 2 });

    expect(toCsv(['Name', 'Note'], [['A, B', 'He said "hi"']])).toBe(
      'Name,Note\r\n"A, B","He said ""hi"""',
    );
  });
});
