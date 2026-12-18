import type { Entrance, Expense, MembershipPayment, Sale, Shift } from '../types/schema';

export interface ShiftTotals {
  cashSalesCentavos: number;
  gcashTotalCentavos: number;
  mayaTotalCentavos: number;
  cashExpensesCentavos: number;
  expectedCashCentavos: number;
}

export function calculateShiftTotals(input: {
  shift: Pick<Shift, 'id' | 'startingCashCentavos'>;
  entrances: Entrance[];
  sales: Sale[];
  membershipPayments: MembershipPayment[];
  expenses: Expense[];
}): ShiftTotals {
  const { shift, entrances, sales, membershipPayments, expenses } = input;

  let cashSalesCentavos = 0;
  let gcashTotalCentavos = 0;
  let mayaTotalCentavos = 0;
  let cashExpensesCentavos = 0;

  const addPayment = (amountCentavos: number, method?: string) => {
    if (amountCentavos <= 0) return;
    if (method === 'cash') cashSalesCentavos += amountCentavos;
    else if (method === 'gcash') gcashTotalCentavos += amountCentavos;
    else if (method === 'maya') mayaTotalCentavos += amountCentavos;
  };

  for (const e of entrances) {
    if (e.shiftId !== shift.id || e.voided) continue;
    addPayment(e.amountCentavos, e.paymentMethod);
  }

  for (const s of sales) {
    if (s.shiftId !== shift.id || s.voided) continue;
    addPayment(s.totalCentavos, s.paymentMethod);
  }

  for (const p of membershipPayments) {
    if (p.shiftId !== shift.id || p.voided) continue;
    addPayment(p.amountCentavos, p.paymentMethod);
  }

  for (const exp of expenses) {
    if (exp.shiftId !== shift.id || exp.voided || !exp.paidFromTill) continue;
    cashExpensesCentavos += exp.amountCentavos;
  }

  const expectedCashCentavos =
    shift.startingCashCentavos + cashSalesCentavos - cashExpensesCentavos;

  return {
    cashSalesCentavos,
    gcashTotalCentavos,
    mayaTotalCentavos,
    cashExpensesCentavos,
    expectedCashCentavos,
  };
}

export function calculateVariance(
  countedCashCentavos: number,
  expectedCashCentavos: number,
): number {
  return countedCashCentavos - expectedCashCentavos;
}
