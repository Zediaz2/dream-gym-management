export const MANILA_TZ = 'Asia/Manila';

/**
 * Formats integer centavos for display, e.g. 4000 -> "₱40", 4050 -> "₱40.50".
 */
export function formatCentavos(centavos: number): string {
  const sign = centavos < 0 ? '-' : '';
  const abs = Math.abs(centavos);
  const pesos = abs / 100;
  return Number.isInteger(pesos) ? `${sign}₱${pesos}` : `${sign}₱${pesos.toFixed(2)}`;
}

/**
 * Parses a peso string (e.g. "40", "40.50") into integer centavos.
 * Returns null if invalid or negative.
 */
export function parsePesosToCentavos(input: string): number | null {
  const trimmed = input.trim().replace(/^₱/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, frac = ''] = trimmed.split('.');
  const centavos = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

/**
 * Formats a UTC ISO timestamp in Asia/Manila time.
 */
export function formatManilaDateTime(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return isoUtc;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: MANILA_TZ,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Returns YYYY-MM-DD in Asia/Manila for a given Date (default now).
 */
export function toManilaDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MANILA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
