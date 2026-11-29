import { describe, expect, it } from 'vitest';
import { formatCurrency } from './currency';

describe('formatCurrency', () => {
  it('formats numbers in Tunisian Dinar (DT) with 3 decimal places', () => {
    expect(formatCurrency(15.5)).toBe('15.500 DT');
    expect(formatCurrency(482.5)).toBe('482.500 DT');
    expect(formatCurrency(12.3456)).toBe('12.346 DT');
    expect(formatCurrency(0)).toBe('0.000 DT');
  });

  it('falls back to 0.000 DT for null, undefined, or non-finite values', () => {
    expect(formatCurrency(null)).toBe('0.000 DT');
    expect(formatCurrency(undefined)).toBe('0.000 DT');
    expect(formatCurrency(Number.NaN)).toBe('0.000 DT');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('0.000 DT');
  });
});
