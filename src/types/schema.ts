export type Role = 'owner' | 'staff' | 'relief';

export type PaymentMethod = 'cash' | 'gcash' | 'maya';

export type VoidStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type ExpenseCategory =
  'rent' | 'electricity' | 'salary' | 'repairs' | 'restocking' | 'other';

export interface BaseRecord {
  id: string;
  createdAt: string; // UTC ISO string
  updatedAt: string; // UTC ISO string
  syncPending?: boolean;
}

export interface User extends BaseRecord {
  name: string;
  role: Role;
  pinSalt: string;
  pinHash: string;
  active: boolean;
}

export interface Member extends BaseRecord {
  name: string;
  contact?: string;
  startDate: string; // YYYY-MM-DD (Asia/Manila)
  expiryDate: string; // YYYY-MM-DD (Asia/Manila)
  active: boolean;
  voidReason?: string;
}

export interface Entrance extends BaseRecord {
  kind: 'member' | 'walkin_regular' | 'walkin_student';
  memberId?: string;
  amountCentavos: number;
  paymentMethod?: PaymentMethod;
  gcashRef?: string;
  shiftId: string;
  recordedBy: string; // userId
  voided: boolean;
  voidStatus: VoidStatus;
  voidReason?: string;
  voidedBy?: string;
}

export interface Product extends BaseRecord {
  name: string;
  priceCentavos: number;
  active: boolean;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCentavos: number;
  subtotalCentavos: number;
}

export interface Sale extends BaseRecord {
  items: SaleItem[];
  totalCentavos: number;
  paymentMethod: PaymentMethod;
  gcashRef?: string;
  entranceId?: string; // if combined with a walk-in entrance
  shiftId: string;
  recordedBy: string; // userId
  voided: boolean;
  voidStatus: VoidStatus;
  voidReason?: string;
  voidedBy?: string;
}

export interface MembershipPayment extends BaseRecord {
  memberId: string;
  amountCentavos: number;
  paymentMethod: PaymentMethod;
  gcashRef?: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  shiftId: string;
  recordedBy: string; // userId
  voided: boolean;
  voidStatus: VoidStatus;
  voidReason?: string;
  voidedBy?: string;
}

export interface Expense extends BaseRecord {
  category: ExpenseCategory;
  description: string;
  amountCentavos: number;
  paidFromTill: boolean;
  shiftId?: string;
  recordedBy: string; // userId
  voided: boolean;
  voidReason?: string;
  voidedBy?: string;
}

export interface Shift extends BaseRecord {
  openedBy: string; // userId
  openedAt: string; // UTC ISO
  startingCashCentavos: number;
  closedBy?: string; // userId
  closedAt?: string; // UTC ISO
  countedCashCentavos?: number;
  expectedCashCentavos?: number;
  varianceCentavos?: number;
  gcashTotalCentavos?: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // UTC ISO
  userId: string;
  userName: string;
  userRole: Role;
  action:
    | 'login_success'
    | 'login_failed'
    | 'logout'
    | 'user_created'
    | 'user_updated'
    | 'settings_updated'
    | 'product_created'
    | 'product_updated'
    | 'void_requested'
    | 'void_approved'
    | 'void_rejected'
    | 'record_edited';
  targetType: string;
  targetId: string;
  reason?: string;
  details?: string;
}

export interface GymSettings {
  id: 'default';
  walkinRegularCentavos: number; // default 4000 (₱40)
  walkinStudentCentavos: number; // default 3000 (₱30)
  membershipPriceCentavos: number; // TBD by owner, default 0 until set
  expiringSoonDays: number; // default 5
  mayaEnabled: boolean; // default false
  updatedAt: string;
  updatedBy?: string;
}

export const DEFAULT_SETTINGS: GymSettings = {
  id: 'default',
  walkinRegularCentavos: 4000,
  walkinStudentCentavos: 3000,
  membershipPriceCentavos: 0,
  expiringSoonDays: 5,
  mayaEnabled: false,
  updatedAt: new Date(0).toISOString(),
};
