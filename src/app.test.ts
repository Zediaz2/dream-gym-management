import { describe, expect, it } from 'vitest';
import { formatCentavos } from './app';

describe('formatCentavos', () => {
  it('formats whole peso amounts without decimals', () => {
    expect(formatCentavos(4000)).toBe('₱40');
    expect(formatCentavos(3000)).toBe('₱30');
    expect(formatCentavos(0)).toBe('₱0');
  });

  it('formats fractional peso amounts with two decimals', () => {
    expect(formatCentavos(4050)).toBe('₱40.50');
    expect(formatCentavos(125)).toBe('₱1.25');
  });
});
