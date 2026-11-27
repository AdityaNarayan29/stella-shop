import { describe, expect, it } from 'vitest';
import { formatMoney } from './money';

/**
 * Normalisation choice: the space between "AED" and the number is always ONE no-break space (U+00A0), whatever
 * the ICU version emits (U+00A0 or U+202F). It keeps the price on one line and server/client output identical.
 * Expectations spell it as  ; `readable` swaps it for a plain space to show the human-readable form.
 */
const NBSP = ' ';
const readable = (s: string) => s.replaceAll(NBSP, ' ');

describe('formatMoney', () => {
  it.each([
    [1899, 'AED 1,899.00'],
    [279.2, 'AED 279.20'],
    [0, 'AED 0.00'],
    [29, 'AED 29.00'],
    [149.5, 'AED 149.50'],
    [1234567.891, 'AED 1,234,567.89'],
  ])('formats %d as %s', (amount, expected) => {
    const formatted = formatMoney({ amount, currency_code: 'aed' });
    expect(formatted).toBe(expected.replace(' ', NBSP));
    expect(readable(formatted)).toBe(expected);
  });

  it('uses exactly one U+00A0 between the code and the number, and no other whitespace', () => {
    const formatted = formatMoney({ amount: 1899, currency_code: 'aed' });
    expect(formatted).toBe('AED 1,899.00');
    expect(formatted.match(/\s/g)).toEqual([NBSP]);
    expect(formatted).not.toContain(' ');
  });

  it('accepts an upper-case currency code at runtime', () => {
    const upper = { amount: 20, currency_code: 'AED' } as unknown as Parameters<typeof formatMoney>[0];
    expect(formatMoney(upper)).toBe(`AED${NBSP}20.00`);
  });
});
