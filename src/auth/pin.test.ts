import { describe, expect, it } from 'vitest';
import {
  createRateLimitState,
  generateSalt,
  getLockoutRemainingSeconds,
  hashPin,
  isValidPin,
  recordFailedAttempt,
  verifyPin,
} from './pin';

describe('PIN hashing and validation', () => {
  it('validates 4-6 digit numeric PINs', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123456')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12ab')).toBe(false);
  });

  it('hashes and verifies matching PINs with salt', async () => {
    const salt = generateSalt();
    const hash = await hashPin('2468', salt);
    expect(await verifyPin('2468', salt, hash)).toBe(true);
    expect(await verifyPin('1111', salt, hash)).toBe(false);
  });

  it('locks out after 5 failed attempts for 30 seconds', () => {
    let state = createRateLimitState();
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) {
      state = recordFailedAttempt(state, t0);
      expect(getLockoutRemainingSeconds(state, t0)).toBe(0);
    }
    state = recordFailedAttempt(state, t0);
    expect(getLockoutRemainingSeconds(state, t0)).toBe(30);
    expect(getLockoutRemainingSeconds(state, t0 + 31_000)).toBe(0);
  });
});
