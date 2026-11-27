import { ERROR_MAPPING } from '@stella-shop/contracts';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import cartCompleted from './__fixtures__/errors/cart-completed.json';
import cartNotFound from './__fixtures__/errors/cart-not-found.json';
import customerExists from './__fixtures__/errors/customer-exists.json';
import identityExists from './__fixtures__/errors/identity-exists.json';
import insufficientInventory from './__fixtures__/errors/insufficient-inventory.json';
import invalidCredentials from './__fixtures__/errors/invalid-credentials.json';
import invalidData from './__fixtures__/errors/invalid-data.json';
import paymentAuthorization from './__fixtures__/errors/payment-authorization.json';
import productNotFound from './__fixtures__/errors/product-not-found.json';
import rateLimited from './__fixtures__/errors/rate-limited.json';
import serverError from './__fixtures__/errors/server-error.json';
import sessionExpired from './__fixtures__/errors/session-expired.json';
import { toActionError } from './errors';

interface Fixture {
  status: number;
  statusText: string;
  body: Record<string, unknown>;
}

/** What the data layer sees when it has the parsed body (e.g. a custom fetch that keeps it). */
function withBody(f: Fixture) {
  const message = typeof f.body.message === 'string' ? f.body.message : f.statusText;
  return Object.assign(new Error(message), { status: f.status, statusText: f.statusText, body: f.body });
}

/** What @medusajs/js-sdk 2.23.1 throws: FetchError(message = body.message ?? statusText, statusText, status). */
function asFetchError(f: Fixture) {
  const message = typeof f.body.message === 'string' ? f.body.message : f.statusText;
  return Object.assign(new Error(message), {
    name: 'FetchError',
    status: f.status,
    statusText: f.statusText,
  });
}

function copy(code: string, match?: string | null): string {
  const row = ERROR_MAPPING.find((r) => r.code === code && (match === undefined || r.match === match));
  if (!row) throw new Error(`no ERROR_MAPPING row for ${code}`);
  return row.message;
}

let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
});

describe('toActionError: one test per ERROR_MAPPING row, in row order', () => {
  it('row 1: 429 → rate_limited', () => {
    expect(toActionError(withBody(rateLimited))).toEqual({
      code: 'rate_limited',
      message: 'Too many attempts. Wait a few minutes and try again.',
    });
  });

  it('row 2: 401 "Invalid email or password" → invalid_credentials (before the generic 401 row)', () => {
    expect(toActionError(withBody(invalidCredentials))).toEqual({
      code: 'invalid_credentials',
      message: 'Email or password is incorrect.',
    });
    expect(toActionError(asFetchError(invalidCredentials)).code).toBe('invalid_credentials');
  });

  it('row 3: any other 401 → unauthorized', () => {
    expect(toActionError(withBody(sessionExpired))).toEqual({
      code: 'unauthorized',
      message: 'Your session has ended. Sign in again.',
    });
  });

  it('row 4: 400 invalid_data "Identity with email already exists" → email_taken (contract-shaped input)', () => {
    // Medusa 2.23.1 really answers 401 for this (see the identity-exists fixture and the next test), so this row
    // is exercised with the shape the contract describes: the fixture message on a 400 invalid_data body.
    const contractShaped = {
      status: 400,
      body: { type: 'invalid_data', message: identityExists.body.message },
    };
    expect(toActionError(contractShaped)).toEqual({
      code: 'email_taken',
      message: 'An account with this email already exists. Sign in instead.',
    });
  });

  it('recorded register response (401 identity exists) falls to the generic 401 row, per the contract order', () => {
    expect(toActionError(withBody(identityExists)).code).toBe('unauthorized');
  });

  it('row 5: 400 invalid_data "... already exists." → email_taken', () => {
    expect(toActionError(withBody(customerExists))).toEqual({
      code: 'email_taken',
      message: 'An account with this email already exists. Sign in instead.',
    });
    expect(toActionError(asFetchError(customerExists)).code).toBe('email_taken');
  });

  it('row 6: 400 not_allowed "required inventory" → out_of_stock', () => {
    expect(toActionError(withBody(insufficientInventory))).toEqual({
      code: 'out_of_stock',
      message: 'This item is out of stock. Go back to your bag to remove it.',
    });
    // FetchError has no type: 400 is read as invalid_data, which the row also accepts.
    expect(toActionError(asFetchError(insufficientInventory)).code).toBe('out_of_stock');
  });

  it('row 6: also matches 409 and "stock"/"Insufficient" case-insensitively', () => {
    expect(
      toActionError({ status: 409, body: { type: 'not_allowed', message: 'insufficient STOCK' } }).code,
    ).toBe('out_of_stock');
  });

  it('row 7: 404 not_found mentioning the cart → cart_missing', () => {
    expect(toActionError(withBody(cartNotFound))).toEqual({
      code: 'cart_missing',
      message: 'Your bag has expired. Add the items again to continue.',
    });
    expect(toActionError(asFetchError(cartNotFound)).code).toBe('cart_missing');
  });

  it('row 8: 400 invalid_data "completed" → cart_missing (before the generic validation row)', () => {
    expect(toActionError(withBody(cartCompleted))).toEqual({
      code: 'cart_missing',
      message: 'This bag was already ordered. Check your order confirmation.',
    });
    expect(toActionError(asFetchError(cartCompleted)).code).toBe('cart_missing');
  });

  it('row 9: any other 404 not_found → not_found', () => {
    expect(toActionError(withBody(productNotFound))).toEqual({
      code: 'not_found',
      message: 'We could not find that. Go back and try again.',
    });
    expect(toActionError(asFetchError(productNotFound)).code).toBe('not_found');
  });

  it('row 10: payment_authorization_error → payment_failed (complete-cart 200 envelope)', () => {
    const expected = {
      code: 'payment_failed',
      message: 'Payment could not be set up. Choose the payment option again.',
    };
    expect(toActionError(paymentAuthorization.body)).toEqual(expected);
    expect(toActionError(withBody(paymentAuthorization))).toEqual(expected);
  });

  it('row 10: also matches payment_requires_more_error on a 400 body', () => {
    expect(
      toActionError({ status: 400, body: { type: 'payment_requires_more_error', message: 'More needed' } })
        .code,
    ).toBe('payment_failed');
  });

  it('row 11: any other 400 invalid_data → validation', () => {
    expect(toActionError(withBody(invalidData))).toEqual({
      code: 'validation',
      message: 'Check the highlighted fields and try again.',
    });
    expect(toActionError(asFetchError(invalidData)).code).toBe('validation');
  });

  it('row 12: anything else → unknown, and logs once', () => {
    expect(toActionError(withBody(serverError))).toEqual({
      code: 'unknown',
      message: 'Something went wrong on our side. Try again in a moment.',
    });
    expect(consoleError).toHaveBeenCalledTimes(1);
  });

  it('covers every contract row with the tests above', () => {
    expect(ERROR_MAPPING).toHaveLength(12);
  });
});

describe('toActionError: precedence', () => {
  it('a 401 credentials message never becomes unauthorized', () => {
    const result = toActionError({ status: 401, message: 'invalid EMAIL or password' });
    expect(result.code).toBe('invalid_credentials');
  });

  it('a completed-cart 400 is cart_missing, not validation', () => {
    expect(
      toActionError({ status: 400, body: { type: 'invalid_data', message: 'Cart x is already completed.' } }),
    ).toEqual({ code: 'cart_missing', message: copy('cart_missing', 'completed') });
  });

  it('a payment type on a 400 is payment_failed, not validation', () => {
    expect(
      toActionError({ status: 400, body: { type: 'payment_authorization_error', message: 'invalid' } }).code,
    ).toBe('payment_failed');
  });

  it('a typeless 400 is never read as a payment failure', () => {
    expect(toActionError({ status: 400, message: 'Something odd' }).code).toBe('validation');
  });
});

describe('toActionError: input shapes', () => {
  it('reads a Response-like object by status and ignores Response.type', () => {
    const response = { ok: false, status: 404, statusText: 'Not Found', type: 'basic' };
    expect(toActionError(response).code).toBe('not_found');
  });

  it('reads a Response-like 429', () => {
    expect(
      toActionError({ ok: false, status: 429, statusText: 'Too Many Requests', type: 'cors' }).code,
    ).toBe('rate_limited');
  });

  it('maps a status with no known type (e.g. 422) to unknown', () => {
    expect(toActionError({ status: 422, message: 'Payment authorization failed' }).code).toBe('unknown');
  });

  it.each([
    ['a TypeError', new TypeError('fetch failed')],
    ['a string', 'boom'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
  ])('maps %s to unknown', (_label, value) => {
    expect(toActionError(value)).toEqual({
      code: 'unknown',
      message: 'Something went wrong on our side. Try again in a moment.',
    });
  });
});

describe('toActionError: logging', () => {
  it('logs one structured line with a request id for unknown errors', () => {
    toActionError(new TypeError('fetch failed'));
    expect(consoleError).toHaveBeenCalledTimes(1);
    const line = consoleError.mock.calls[0]?.[0];
    expect(typeof line).toBe('string');
    const entry = JSON.parse(line as string);
    expect(entry).toMatchObject({
      level: 'error',
      event: 'medusa_error_unmapped',
      status: null,
      name: 'TypeError',
      message: 'fetch failed',
    });
    expect(entry.request_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('uses the caller request id when given', () => {
    toActionError(withBody(serverError), { requestId: 'req_123' });
    const entry = JSON.parse(consoleError.mock.calls[0]?.[0] as string);
    expect(entry).toMatchObject({ request_id: 'req_123', status: 500, type: 'unknown_error' });
  });

  it('truncates long messages in the log', () => {
    toActionError({ status: 500, message: 'x'.repeat(2000) });
    const entry = JSON.parse(consoleError.mock.calls[0]?.[0] as string);
    expect(entry.message).toHaveLength(500);
  });

  it('does not log mapped errors', () => {
    toActionError(withBody(cartNotFound));
    toActionError(withBody(invalidCredentials));
    expect(consoleError).not.toHaveBeenCalled();
  });
});
