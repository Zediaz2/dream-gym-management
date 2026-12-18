import {
  DEFAULT_SETTINGS,
  type AuditLogEntry,
  type Entrance,
  type Expense,
  type GymSettings,
  type Member,
  type MembershipPayment,
  type Product,
  type Role,
  type Sale,
  type Shift,
  type User,
} from '../types/schema';
import { createId } from '../utils/format';
import { getAllRecords, getRecord, putRecord } from './idb';

export const usersRepo = {
  getAll: () => getAllRecords<User>('users'),
  getById: (id: string) => getRecord<User>('users', id),
  save: (user: User) => putRecord<User>('users', user),
};

export const membersRepo = {
  getAll: () => getAllRecords<Member>('members'),
  getById: (id: string) => getRecord<Member>('members', id),
  save: (member: Member) => putRecord<Member>('members', member),
};

export const entrancesRepo = {
  getAll: () => getAllRecords<Entrance>('entrances'),
  getById: (id: string) => getRecord<Entrance>('entrances', id),
  save: (entrance: Entrance) => putRecord<Entrance>('entrances', entrance),
};

export const salesRepo = {
  getAll: () => getAllRecords<Sale>('sales'),
  getById: (id: string) => getRecord<Sale>('sales', id),
  save: (sale: Sale) => putRecord<Sale>('sales', sale),
};

export const membershipPaymentsRepo = {
  getAll: () => getAllRecords<MembershipPayment>('membershipPayments'),
  getById: (id: string) => getRecord<MembershipPayment>('membershipPayments', id),
  save: (payment: MembershipPayment) => putRecord<MembershipPayment>('membershipPayments', payment),
};

export const expensesRepo = {
  getAll: () => getAllRecords<Expense>('expenses'),
  getById: (id: string) => getRecord<Expense>('expenses', id),
  save: (expense: Expense) => putRecord<Expense>('expenses', expense),
};

export const shiftsRepo = {
  getAll: () => getAllRecords<Shift>('shifts'),
  getById: (id: string) => getRecord<Shift>('shifts', id),
  save: (shift: Shift) => putRecord<Shift>('shifts', shift),
  async getOpenShift(): Promise<Shift | undefined> {
    const all = await getAllRecords<Shift>('shifts');
    return all.find((s) => s.status === 'open');
  },
};

export const settingsRepo = {
  async get(): Promise<GymSettings> {
    const existing = await getRecord<GymSettings>('settings', 'default');
    return existing ?? { ...DEFAULT_SETTINGS };
  },
  async save(settings: GymSettings): Promise<GymSettings> {
    return putRecord<GymSettings>('settings', { ...settings, id: 'default' });
  },
};

export const productsRepo = {
  getAll: () => getAllRecords<Product>('products'),
  getById: (id: string) => getRecord<Product>('products', id),
  save: (product: Product) => putRecord<Product>('products', product),
};

export const auditRepo = {
  async log(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<AuditLogEntry> {
    const full: AuditLogEntry = {
      id: createId(),
      timestamp: new Date().toISOString(),
      ...entry,
    };
    return putRecord<AuditLogEntry>('auditLog', full);
  },
  async getRecent(limit = 50): Promise<AuditLogEntry[]> {
    const all = await getAllRecords<AuditLogEntry>('auditLog');
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
  },
};

export function createAuditActor(user: Pick<User, 'id' | 'name' | 'role'>): {
  userId: string;
  userName: string;
  userRole: Role;
} {
  return {
    userId: user.id,
    userName: user.name,
    userRole: user.role,
  };
}
