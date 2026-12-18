import type { Member } from '../types/schema';

export type MemberStatus = 'active' | 'expiring' | 'expired';

function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid YYYY-MM-DD date: ${dateStr}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatIsoDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Adds one calendar month to a YYYY-MM-DD date, clamping to the last day of the target month
 * (e.g. 2026-01-31 -> 2026-02-28, 2024-01-31 -> 2024-02-29, 2026-03-31 -> 2026-04-30).
 */
export function addOneCalendarMonth(dateStr: string): string {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const maxDay = daysInMonth(nextYear, nextMonth);
  return formatIsoDateParts(nextYear, nextMonth, Math.min(day, maxDay));
}

export function addDays(dateStr: string, days: number): string {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return formatIsoDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getMemberStatus(
  expiryDate: string,
  todayDate: string,
  expiringSoonDays: number,
): MemberStatus {
  if (expiryDate < todayDate) return 'expired';
  const warningCutoff = addDays(todayDate, Math.max(0, expiringSoonDays));
  if (expiryDate <= warningCutoff) return 'expiring';
  return 'active';
}

export function computeRenewalPeriod(
  currentExpiryDate: string,
  todayDate: string,
): { periodStart: string; periodEnd: string } {
  const periodStart = currentExpiryDate >= todayDate ? currentExpiryDate : todayDate;
  return {
    periodStart,
    periodEnd: addOneCalendarMonth(periodStart),
  };
}

export function filterMembers(members: Member[], query: string, limit = 50): Member[] {
  const q = query.trim().toLowerCase();
  const active = members.filter((m) => m.active);
  const matched = q
    ? active.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          (m.contact ? m.contact.toLowerCase().includes(q) : false),
      )
    : active;
  return matched.sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit);
}

export interface ParsedMemberRow {
  name: string;
  contact?: string;
  startDate: string;
  expiryDate: string;
}

export interface CsvImportResult {
  rows: ParsedMemberRow[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseIsoDateParts(value);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/**
 * Parses CSV lines in the format: name,contact,startDate,expiryDate
 * Contact, startDate, and expiryDate are optional.
 */
export function parseMembersCsv(csvText: string, defaultToday: string): CsvImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const rows: ParsedMemberRow[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const cols = splitCsvLine(line);
    const first = (cols[0] ?? '').toLowerCase();
    if (idx === 0 && (first === 'name' || first === 'member' || first === 'full name')) {
      return;
    }

    const name = cols[0] ?? '';
    if (!name) {
      errors.push(`Line ${idx + 1}: missing member name.`);
      return;
    }

    const contact = cols[1] || undefined;
    const rawStart = cols[2] ?? '';
    const rawExpiry = cols[3] ?? '';

    if (rawStart && !isIsoDate(rawStart)) {
      errors.push(`Line ${idx + 1} (${name}): invalid start date "${rawStart}" (use YYYY-MM-DD).`);
      return;
    }
    if (rawExpiry && !isIsoDate(rawExpiry)) {
      errors.push(
        `Line ${idx + 1} (${name}): invalid expiry date "${rawExpiry}" (use YYYY-MM-DD).`,
      );
      return;
    }

    const startDate = rawStart || defaultToday;
    const expiryDate = rawExpiry || addOneCalendarMonth(startDate);
    rows.push({ name, contact, startDate, expiryDate });
  });

  return { rows, errors };
}
