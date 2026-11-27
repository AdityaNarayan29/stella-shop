import type { Money } from '@stella-shop/contracts';

/**
 * Formats a Medusa amount (major units, e.g. 279.2) for display: "AED 1,899.00".
 *
 * ICU puts a no-break space between the currency code and the number, and some ICU versions use U+202F (narrow
 * no-break space) instead of U+00A0. We collapse any whitespace in the output to a single U+00A0 so that server and
 * browser render the exact same string (no hydration mismatch) and the price never wraps between "AED" and the
 * number.
 */
const NBSP = ' ';
const WHITESPACE = /[\s ]+/g;

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-AE', { style: 'currency', currency });
    formatters.set(currency, formatter);
  }
  return formatter;
}

export function formatMoney({ amount, currency_code }: Money): string {
  return formatterFor(currency_code.toUpperCase()).format(amount).replace(WHITESPACE, NBSP);
}
