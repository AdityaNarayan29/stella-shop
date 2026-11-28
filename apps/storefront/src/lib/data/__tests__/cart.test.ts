import { COOKIES } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import cartNotFound from '@/lib/medusa/__fixtures__/errors/cart-not-found.json';
import serverError from '@/lib/medusa/__fixtures__/errors/server-error.json';
import completedCart from '@/lib/medusa/mappers/__fixtures__/store-cart-completed.json';
import haloCart from '@/lib/medusa/mappers/__fixtures__/store-cart-halo-buds-pro.json';
import haloStock from '@/lib/medusa/mappers/__fixtures__/store-products-stock-halo-buds-pro.json';
import { CART_FIELDS, STOCK_FIELDS, toCartView, toVariantStock } from '@/lib/medusa/mappers/cart';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));
vi.mock('next/cache', () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }));
vi.mock('@/lib/data/regions', () => ({ getRegion: vi.fn() }));

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    readOnly: false,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn((name: string, value: string) => {
      if (jar.readOnly) throw new Error('Cookies can only be modified in a Server Action or Route Handler.');
      if (value === '') values.delete(name);
      else values.set(name, value);
    }),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const { getCart } = await import('@/lib/data/cart');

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

const CART_ID = 'cart_123';
const CART_COOKIE = COOKIES.cartId.name;

function rawCart(items: Array<{ id: string; product_id: string; variant_id: string; quantity: number }>) {
  return {
    cart: {
      ...haloCart.cart,
      id: CART_ID,
      items: items.map((item, index) => ({
        ...haloCart.cart.items[0],
        ...item,
        created_at: `2026-11-28T02:37:1${index}.000Z`,
      })),
    },
  };
}

const productCalls = () => fetchMock.mock.calls.filter(([path]) => path === '/store/products');

beforeEach(() => {
  fetchMock.mockReset();
  jar.values.clear();
  jar.readOnly = false;
  jar.get.mockClear();
  jar.set.mockClear();
});

describe('getCart', () => {
  it('returns null without a cart cookie and calls nothing', async () => {
    expect(await getCart()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retrieves the cart uncached with auth headers and stock from one products call', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    jar.values.set(COOKIES.jwt.name, 'jwt-token');
    fetchMock.mockResolvedValueOnce(haloCart).mockResolvedValueOnce(haloStock);

    const cart = await getCart();

    expect(cart).toEqual(toCartView(haloCart, toVariantStock(haloStock)));
    expect(cart?.items[0]?.max_quantity).toBe(10);
    expect(fetchMock).toHaveBeenNthCalledWith(1, `/store/carts/${CART_ID}`, {
      query: { fields: CART_FIELDS },
      headers: { authorization: 'Bearer jwt-token' },
      cache: 'no-store',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, options] = productCalls()[0] ?? [];
    expect(options).toMatchObject({ cache: 'no-store' });
    expect(options.query).toMatchObject({ id: [haloCart.cart.items[0]?.product_id], fields: STOCK_FIELDS });
  });

  it('makes exactly one products call with the distinct product ids of the lines', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    fetchMock
      .mockResolvedValueOnce(
        rawCart([
          { id: 'line_1', product_id: 'prod_a', variant_id: 'variant_a1', quantity: 1 },
          { id: 'line_2', product_id: 'prod_b', variant_id: 'variant_b1', quantity: 2 },
          { id: 'line_3', product_id: 'prod_a', variant_id: 'variant_a2', quantity: 1 },
        ]),
      )
      .mockResolvedValueOnce({ products: [] });

    const cart = await getCart();

    expect(cart?.items).toHaveLength(3);
    expect(productCalls()).toHaveLength(1);
    expect(productCalls()[0]?.[1].query.id).toEqual(['prod_a', 'prod_b']);
  });

  it('makes no products call for an empty cart', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    fetchMock.mockResolvedValueOnce(rawCart([]));

    const cart = await getCart();

    expect(cart).toMatchObject({ id: CART_ID, items: [], item_count: 0 });
    expect(productCalls()).toHaveLength(0);
  });

  it('returns null and clears the cookie for a completed cart', async () => {
    jar.values.set(CART_COOKIE, completedCart.cart.id);
    fetchMock.mockResolvedValueOnce(completedCart).mockResolvedValueOnce({ products: [] });

    expect(await getCart()).toBeNull();
    expect(jar.values.has(CART_COOKIE)).toBe(false);
  });

  it('returns null and clears the cookie when Medusa no longer knows the cart', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    fetchMock.mockRejectedValueOnce(asFetchError(cartNotFound));

    expect(await getCart()).toBeNull();
    expect(jar.values.has(CART_COOKIE)).toBe(false);
    expect(productCalls()).toHaveLength(0);
  });

  it('still returns null when the cookie cannot be cleared during a render', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    jar.readOnly = true;
    fetchMock.mockRejectedValueOnce(asFetchError(cartNotFound));

    expect(await getCart()).toBeNull();
    expect(jar.set).toHaveBeenCalled();
  });

  it('throws for other Medusa failures', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    const error = asFetchError(serverError);
    fetchMock.mockRejectedValueOnce(error);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(getCart()).rejects.toBe(error);
    consoleError.mockRestore();
  });
});
