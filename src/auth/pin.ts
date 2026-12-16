const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest));
}

export async function verifyPin(pin: string, salt: string, expectedHash: string): Promise<boolean> {
  const actual = await hashPin(pin, salt);
  return actual === expectedHash;
}

export interface RateLimitState {
  failedAttempts: number;
  lockedUntilMs: number;
}

export function createRateLimitState(): RateLimitState {
  return { failedAttempts: 0, lockedUntilMs: 0 };
}

export function getLockoutRemainingSeconds(state: RateLimitState, nowMs = Date.now()): number {
  if (state.lockedUntilMs <= nowMs) return 0;
  return Math.ceil((state.lockedUntilMs - nowMs) / 1000);
}

export function recordFailedAttempt(state: RateLimitState, nowMs = Date.now()): RateLimitState {
  const failedAttempts = state.failedAttempts + 1;
  if (failedAttempts >= MAX_ATTEMPTS) {
    return {
      failedAttempts: 0,
      lockedUntilMs: nowMs + LOCKOUT_MS,
    };
  }
  return {
    failedAttempts,
    lockedUntilMs: state.lockedUntilMs,
  };
}
