import { COOKIES } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import cartNotFound from '@/lib/medusa/__fixtures__/errors/cart-not-found.json';
import serverError from '@/lib/medusa/__fixtures__/errors/server-error.json';
import paymentProvidersFixture from '@/lib/medusa/mappers/__fixtures__/store-payment-providers.json';
import shippingOptionsFixture from '@/lib/medusa/mappers/__fixtures__/store-shipping-options.json';
import { SHIPPING_OPTION_FIELDS } from '@/lib/medusa/mappers/checkout';

vi.mock('server-only', () => ({}));
const envMock = vi.hoisted(() => ({
  NODE_ENV: 'test',
  STRIPE_PUBLISHABLE_KEY: undefined as string | undefined,
}));
vi.mock('@/lib/env', () => ({ env: envMock }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const getRegionMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/regions', () => ({ getRegion: getRegionMock }));

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn(),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const { listPaymentProviders, listShippingOptions, placeOrder } = await import('@/lib/data/checkout');

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Fixture = { status: number; statusText: string; body: { message: string } };
const asFetchError = (fixture: Fixture) =>
  new FetchError(fixture.body.message, fixture.statusText, fixture.status);

const REGION = {
  id: 'reg_01JD7X1Q8M7Q3VQ0Z4E2H5K9AB',
  name: 'United Arab Emirates',
  currency_code: 'aed',
  country_codes: ['ae'],
  tax_inclusive: true,
};

beforeEach(() => {
  fetchMock.mockReset();
  getRegionMock.mockReset();
  jar.values.clear();
});

describe('listShippingOptions', () => {
  it('returns [] without a cart cookie and calls nothing', async () => {
    await expect(listShippingOptions()).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches the options for the cart cookie with no-store and auth, cheapest first', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    jar.values.set(COOKIES.jwt.name, 'jwt-123');
    fetchMock.mockResolvedValueOnce(shippingOptionsFixture);

    const options = await listShippingOptions();

    expect(options.map((option) => [option.code, option.price.amount])).toEqual([
      ['standard', 20],
      ['express', 35],
    ]);
    expect(fetchMock).toHaveBeenCalledWith('/store/shipping-options', {
      query: { cart_id: 'cart_123', fields: SHIPPING_OPTION_FIELDS },
      headers: { authorization: 'Bearer jwt-123' },
      cache: 'no-store',
    });
  });

  it('returns [] when Medusa no longer knows the cart', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_gone');
    fetchMock.mockRejectedValueOnce(asFetchError(cartNotFound));
    await expect(listShippingOptions()).resolves.toEqual([]);
  });

  it('rethrows other failures', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    fetchMock.mockRejectedValueOnce(asFetchError(serverError));
    await expect(listShippingOptions()).rejects.toThrow();
  });
});

describe('listPaymentProviders', () => {
  it('fetches the providers for the UAE region with no-store and keeps the labelled ones', async () => {
    getRegionMock.mockResolvedValueOnce(REGION);
    fetchMock.mockResolvedValueOnce(paymentProvidersFixture);

    await expect(listPaymentProviders()).resolves.toEqual([
      { id: 'pp_system_default', label: 'Pay on delivery (test)' },
    ]);
    expect(fetchMock).toHaveBeenCalledWith('/store/payment-providers', {
      query: { region_id: REGION.id },
      cache: 'no-store',
    });
  });

  const withStripe = { payment_providers: [{ id: 'pp_system_default' }, { id: 'pp_stripe_stripe' }] };

  it('hides card payment when the storefront has no Stripe publishable key', async () => {
    envMock.STRIPE_PUBLISHABLE_KEY = undefined;
    getRegionMock.mockResolvedValueOnce(REGION);
    fetchMock.mockResolvedValueOnce(withStripe);
    await expect(listPaymentProviders()).resolves.toEqual([
      { id: 'pp_system_default', label: 'Pay on delivery (test)' },
    ]);
  });

  it('offers card payment when the publishable key is set', async () => {
    envMock.STRIPE_PUBLISHABLE_KEY = 'pk_test_123';
    getRegionMock.mockResolvedValueOnce(REGION);
    fetchMock.mockResolvedValueOnce(withStripe);
    await expect(listPaymentProviders()).resolves.toEqual([
      { id: 'pp_system_default', label: 'Pay on delivery (test)' },
      { id: 'pp_stripe_stripe', label: 'Card (Stripe test)' },
    ]);
    envMock.STRIPE_PUBLISHABLE_KEY = undefined;
  });
});

describe('placeOrder', () => {
  it('is re-exported from place-order-action', async () => {
    const { placeOrder: fromModule } = await import('@/lib/data/place-order-action');
    expect(placeOrder).toBe(fromModule);
  });
});
