import type { CartView } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const getCartMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/cart', () => ({ getCart: getCartMock }));

const queries = vi.hoisted(() => ({ getCheckoutCart: vi.fn(), listShippingOptions: vi.fn() }));
vi.mock('@/lib/data/checkout-queries', () => queries);

const cookies = vi.hoisted(() => ({
  cartId: 'cart_1' as string | undefined,
  lastOrder: undefined as string | undefined,
  deleteCartId: vi.fn(),
  setLastOrderId: vi.fn(),
}));
vi.mock('@/lib/medusa/cookies', () => ({
  authHeaders: async () => ({}),
  getCartId: async () => cookies.cartId,
  getLastOrderId: async () => cookies.lastOrder,
  deleteCartId: cookies.deleteCartId,
  setLastOrderId: cookies.setLastOrderId,
}));

const { setCheckoutEmail, setCheckoutAddress, setShippingMethod, initPayment } = await import(
  '@/lib/data/checkout-actions'
);
const { placeOrder } = await import('@/lib/data/place-order-action');

function cart(overrides: Partial<CartView> = {}): CartView {
  return {
    id: 'cart_1',
    region_id: 'reg_1',
    email: 'layla@stella.test',
    customer_id: null,
    items: [],
    item_count: 1,
    totals: {} as CartView['totals'],
    shipping_address: null,
    shipping_method: null,
    payment_provider_id: null,
    next_step: 'contact',
    has_issues: false,
    ...overrides,
  };
}

const ADDRESS = {
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: '0501234567',
  address_1: 'Marina Walk 12',
  address_2: '',
  city: 'Dubai Marina',
  province: 'Dubai' as const,
  country_code: 'ae' as const,
  postal_code: '',
};

beforeEach(() => {
  vi.clearAllMocks();
  cookies.cartId = 'cart_1';
  cookies.lastOrder = undefined;
});

describe('setCheckoutEmail', () => {
  it('rejects an invalid email without calling Medusa', async () => {
    const result = await setCheckoutEmail({ email: 'not-an-email' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('validation');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a bag with problem lines', async () => {
    getCartMock.mockResolvedValue(cart({ has_issues: true }));
    const result = await setCheckoutEmail({ email: 'layla@stella.test' });
    expect(result).toMatchObject({ ok: false, error: { code: 'checkout_incomplete' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says the bag expired when there is none', async () => {
    getCartMock.mockResolvedValue(null);
    const result = await setCheckoutEmail({ email: 'layla@stella.test' });
    expect(result).toMatchObject({ ok: false, error: { code: 'cart_missing' } });
  });

  it('saves the email and returns the bag with its next step', async () => {
    getCartMock.mockResolvedValue(cart());
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'address' }));
    const result = await setCheckoutEmail({ email: 'layla@stella.test' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/carts/cart_1',
      expect.objectContaining({ method: 'POST', body: { email: 'layla@stella.test' } }),
    );
    expect(result).toMatchObject({ ok: true, data: { next_step: 'address' } });
  });
});

describe('setCheckoutAddress', () => {
  it('saves a normalised UAE address as shipping and billing', async () => {
    getCartMock.mockResolvedValue(cart({ next_step: 'address' }));
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'delivery' }));
    await setCheckoutAddress(ADDRESS);
    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(body.shipping_address).toMatchObject({
      phone: '+971501234567',
      country_code: 'ae' as const,
      province: 'Dubai',
    });
    expect(body.billing_address).toEqual(body.shipping_address);
  });

  it('re-creates the payment session for the same provider when the totals moved', async () => {
    getCartMock.mockResolvedValue(cart({ payment_provider_id: 'pp_system_default', next_step: 'review' }));
    queries.getCheckoutCart
      .mockResolvedValueOnce(cart({ next_step: 'payment' }))
      .mockResolvedValueOnce(cart({ payment_provider_id: 'pp_system_default', next_step: 'review' }));
    fetchMock.mockImplementation(async (path: string) =>
      path === '/store/payment-collections' ? { payment_collection: { id: 'paycol_1' } } : {},
    );
    const result = await setCheckoutAddress(ADDRESS);
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/payment-collections/paycol_1/payment-sessions',
      expect.objectContaining({ body: { provider_id: 'pp_system_default' } }),
    );
    expect(result).toMatchObject({ ok: true, data: { next_step: 'review' } });
  });
});

describe('setShippingMethod', () => {
  it('refuses an option that is not offered for the bag', async () => {
    getCartMock.mockResolvedValue(cart({ next_step: 'delivery' }));
    queries.listShippingOptions.mockResolvedValue([{ id: 'so_standard' }]);
    const result = await setShippingMethod({ shippingOptionId: 'so_other' });
    expect(result).toMatchObject({ ok: false, error: { code: 'validation' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('adds the chosen option to the cart', async () => {
    getCartMock.mockResolvedValue(cart({ next_step: 'delivery' }));
    queries.listShippingOptions.mockResolvedValue([{ id: 'so_standard' }]);
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'payment' }));
    await setShippingMethod({ shippingOptionId: 'so_standard' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/carts/cart_1/shipping-methods',
      expect.objectContaining({ body: { option_id: 'so_standard' } }),
    );
  });
});

describe('initPayment', () => {
  it('needs a delivery method first', async () => {
    getCartMock.mockResolvedValue(cart({ next_step: 'delivery' }));
    const result = await initPayment({ providerId: 'pp_system_default' });
    expect(result).toMatchObject({ ok: false, error: { code: 'checkout_incomplete' } });
  });

  it('creates the payment collection and a session for the provider', async () => {
    const method = {
      shipping_option_id: 'so_standard',
      name: 'Standard',
      price: { amount: 20, currency_code: 'aed' as const },
    };
    getCartMock.mockResolvedValue(cart({ shipping_method: method, next_step: 'payment' }));
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'review' }));
    fetchMock.mockImplementation(async (path: string) =>
      path === '/store/payment-collections' ? { payment_collection: { id: 'paycol_1' } } : {},
    );
    const result = await initPayment({ providerId: 'pp_system_default' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/payment-collections',
      expect.objectContaining({ body: { cart_id: 'cart_1' } }),
    );
    expect(result).toMatchObject({ ok: true, data: { next_step: 'review' } });
  });
});

describe('placeOrder', () => {
  it('refuses until every step is saved', async () => {
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'payment' }));
    const result = await placeOrder();
    expect(result).toMatchObject({ ok: false, error: { code: 'checkout_incomplete' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('completes the cart, forgets the bag and remembers the order', async () => {
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'review' }));
    fetchMock.mockResolvedValue({ type: 'order', order: { id: 'order_1' } });
    const result = await placeOrder();
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/carts/cart_1/complete',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(cookies.deleteCartId).toHaveBeenCalled();
    expect(cookies.setLastOrderId).toHaveBeenCalledWith('order_1');
    expect(result).toEqual({ ok: true, data: { orderId: 'order_1' } });
  });

  it('returns the same order on a retry after the bag cookie is gone', async () => {
    cookies.cartId = undefined;
    cookies.lastOrder = 'order_1';
    await expect(placeOrder()).resolves.toEqual({ ok: true, data: { orderId: 'order_1' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('completes an already completed cart again to get its order back', async () => {
    queries.getCheckoutCart.mockResolvedValue(null);
    fetchMock.mockResolvedValue({ type: 'order', order: { id: 'order_1' } });
    await expect(placeOrder()).resolves.toEqual({ ok: true, data: { orderId: 'order_1' } });
    expect(fetchMock).toHaveBeenCalledWith('/store/carts/cart_1/complete', expect.anything());
  });

  it('names the item that ran out of stock and keeps the bag', async () => {
    queries.getCheckoutCart.mockResolvedValue(cart({ next_step: 'review' }));
    fetchMock.mockResolvedValue({ type: 'cart', error: { message: 'Insufficient inventory for item' } });
    getCartMock.mockResolvedValue(
      cart({
        items: [
          { product_title: 'Halo Buds Pro', issue: 'out_of_stock' } as unknown as CartView['items'][number],
        ],
      }),
    );
    const result = await placeOrder();
    expect(result).toEqual({
      ok: false,
      error: {
        code: 'out_of_stock',
        message: 'Halo Buds Pro is out of stock. Go back to your bag to remove it.',
      },
    });
    expect(cookies.deleteCartId).not.toHaveBeenCalled();
  });
});
