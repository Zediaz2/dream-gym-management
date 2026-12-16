import { describe, expect, it } from 'vitest';
import { formatCentavos, parsePesosToCentavos } from './utils/format';

describe('formatCentavos', () => {
  it('formats whole peso amounts without decimals', () => {
    expect(formatCentavos(4000)).toBe('₱40');
    expect(formatCentavos(3000)).toBe('₱30');
    expect(formatCentavos(0)).toBe('₱0');
  });

  it('formats fractional peso amounts with two decimals', () => {
    expect(formatCentavos(4050)).toBe('₱40.50');
    expect(formatCentavos(125)).toBe('₱1.25');
    expect(formatCentavos(-500)).toBe('-₱5');
  });
});

describe('parsePesosToCentavos', () => {
  it('parses valid peso strings into integer centavos', () => {
    expect(parsePesosToCentavos('40')).toBe(4000);
    expect(parsePesosToCentavos('40.5')).toBe(4050);
    expect(parsePesosToCentavos('₱30.00')).toBe(3000);
    expect(parsePesosToCentavos('0')).toBe(0);
  });

  it('rejects invalid or negative inputs', () => {
    expect(parsePesosToCentavos('-10')).toBeNull();
    expect(parsePesosToCentavos('abc')).toBeNull();
    expect(parsePesosToCentavos('12.345')).toBeNull();
  });
});
