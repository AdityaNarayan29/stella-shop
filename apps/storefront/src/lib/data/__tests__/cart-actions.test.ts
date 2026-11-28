import { COOKIES } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import productNotFound from '@/lib/medusa/__fixtures__/errors/product-not-found.json';
import haloCart from '@/lib/medusa/mappers/__fixtures__/store-cart-halo-buds-pro.json';
import { STOCK_FIELDS } from '@/lib/medusa/mappers/cart';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const cacheMocks = vi.hoisted(() => ({ refresh: vi.fn(), revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock('next/cache', () => cacheMocks);

const REGION_ID = 'reg_uae';
const getRegionMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/regions', () => ({ getRegion: getRegionMock }));

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn((name: string, value: string) => {
      if (value === '') values.delete(name);
      else values.set(name, value);
    }),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const { addToCart, removeLineItem, updateLineItem } = await import('@/lib/data/cart-actions');

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const CART_ID = 'cart_123';
const NEW_CART_ID = 'cart_new';
const PRODUCT_ID = 'prod_mat';
const VARIANT_ID = 'variant_sea_blue';
const LINE_ID = 'line_1';
const CART_COOKIE = COOKIES.cartId.name;

const CART = (id: string) => `GET /store/carts/${id}`;
const PRODUCTS = 'GET /store/products';
const CREATE_CART = 'POST /store/carts';
const ADD_LINE = (id: string) => `POST /store/carts/${id}/line-items`;
const UPDATE_LINE = `POST /store/carts/${CART_ID}/line-items/${LINE_ID}`;
const DELETE_LINE = `DELETE /store/carts/${CART_ID}/line-items/${LINE_ID}`;

type Line = { id: string; variant_id: string; quantity: number };

function rawCart(id: string, lines: Line[]) {
  return {
    cart: {
      ...haloCart.cart,
      id,
      items: lines.map((line) => ({ ...haloCart.cart.items[0], ...line, product_id: PRODUCT_ID })),
    },
  };
}

/** GET /store/products (STOCK_FIELDS) for the mat with one more variant, so variant titles are shown. */
function stock(available: number | null) {
  return {
    products: [
      {
        id: PRODUCT_ID,
        status: 'published',
        variants: [
          { id: VARIANT_ID, manage_inventory: available !== null, inventory_quantity: available ?? 0 },
          { id: 'variant_other', manage_inventory: true, inventory_quantity: 9 },
        ],
      },
    ],
  };
}

/** Per-route response queues; an Error is thrown, anything else resolved. Unexpected calls fail loudly. */
const routes = new Map<string, unknown[]>();
function on(route: string, ...responses: unknown[]) {
  routes.set(route, [...(routes.get(route) ?? []), ...responses]);
}
const routeOf = ([path, options]: [string, { method?: string } | undefined]) =>
  `${options?.method ?? 'GET'} ${path}`;
const callsTo = (route: string) =>
  fetchMock.mock.calls.filter((call) => routeOf(call as [string, { method?: string }]) === route);

function expectRevalidated() {
  expect(cacheMocks.refresh).toHaveBeenCalledTimes(1);
  expect(cacheMocks.revalidatePath).toHaveBeenCalledWith('/', 'layout');
  expect(cacheMocks.revalidateTag).not.toHaveBeenCalled();
}

function expectNotRevalidated() {
  expect(cacheMocks.refresh).not.toHaveBeenCalled();
  expect(cacheMocks.revalidatePath).not.toHaveBeenCalled();
}

beforeEach(() => {
  routes.clear();
  jar.values.clear();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (path: string, options?: { method?: string }) => {
    const route = routeOf([path, options]);
    const queue = routes.get(route);
    if (!queue || queue.length === 0) throw new Error(`Unexpected call: ${route}`);
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  cacheMocks.refresh.mockReset();
  cacheMocks.revalidatePath.mockReset();
  cacheMocks.revalidateTag.mockReset();
  getRegionMock.mockReset();
  getRegionMock.mockResolvedValue({ id: REGION_ID });
});

describe('addToCart', () => {
  it('creates a cart in the UAE region with auth headers, sets the cookie and adds the line', async () => {
    jar.values.set(COOKIES.jwt.name, 'jwt-token');
    on(PRODUCTS, stock(5), stock(5));
    on(CREATE_CART, { cart: { id: NEW_CART_ID } });
    on(ADD_LINE(NEW_CART_ID), rawCart(NEW_CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 2 }]));
    on(CART(NEW_CART_ID), rawCart(NEW_CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 2 }]));

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 2 });

    expect(result).toMatchObject({ ok: true, data: { id: NEW_CART_ID, item_count: 2 } });
    expect(callsTo(CREATE_CART)[0]?.[1]).toMatchObject({
      body: { region_id: REGION_ID },
      headers: { authorization: 'Bearer jwt-token' },
    });
    expect(jar.values.get(CART_COOKIE)).toBe(NEW_CART_ID);
    expect(callsTo(ADD_LINE(NEW_CART_ID))[0]?.[1]).toMatchObject({
      body: { variant_id: VARIANT_ID, quantity: 2 },
    });
    expectRevalidated();
  });

  it('resolves the variant stock with one uncached products call filtered by the variant', async () => {
    on(PRODUCTS, stock(5), stock(5));
    on(CREATE_CART, { cart: { id: NEW_CART_ID } });
    on(ADD_LINE(NEW_CART_ID), {});
    on(CART(NEW_CART_ID), rawCart(NEW_CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 1 }]));

    await addToCart({ variantId: VARIANT_ID, quantity: 1 });

    expect(callsTo(PRODUCTS)[0]?.[1]).toEqual({
      query: { variants: { id: VARIANT_ID }, fields: STOCK_FIELDS, limit: 1 },
      cache: 'no-store',
    });
  });

  it('adds to the existing cart from the cookie', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    const before = rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 1 }]);
    const after = rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 3 }]);
    on(CART(CART_ID), before, after);
    on(PRODUCTS, stock(5), stock(5), stock(5));
    on(ADD_LINE(CART_ID), after);

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 2 });

    expect(result).toMatchObject({ ok: true, data: { id: CART_ID, item_count: 3 } });
    expect(callsTo(CREATE_CART)).toHaveLength(0);
    expectRevalidated();
  });

  it('refuses a quantity that takes the line above the stock and adds nothing', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    on(CART(CART_ID), rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 3 }]));
    on(PRODUCTS, stock(5), stock(5));

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 3 });

    expect(result).toEqual({
      ok: false,
      error: { code: 'out_of_stock', message: 'You already have 3 in your bag; the most you can add is 2.' },
    });
    expect(callsTo(ADD_LINE(CART_ID))).toHaveLength(0);
    expectNotRevalidated();
  });

  it('refuses a variant without stock and creates no cart', async () => {
    on(PRODUCTS, stock(0));

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 1 });

    expect(result).toEqual({
      ok: false,
      error: { code: 'out_of_stock', message: 'This option is out of stock. Choose another option.' },
    });
    expect(callsTo(CREATE_CART)).toHaveLength(0);
    expectNotRevalidated();
  });

  it('refuses a variant that is not sold (missing from the products response)', async () => {
    on(PRODUCTS, { products: [] });

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 1 });

    expect(result).toMatchObject({ ok: false, error: { code: 'out_of_stock' } });
    expect(callsTo(CREATE_CART)).toHaveLength(0);
  });

  it.each([0, 11, 1.5])('rejects quantity %s with a validation error on quantity', async (quantity) => {
    const result = await addToCart({ variantId: VARIANT_ID, quantity });

    expect(result).toMatchObject({ ok: false, error: { code: 'validation' } });
    expect(!result.ok && result.error.fieldErrors?.quantity).toBe('Choose a quantity from 1 to 10.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a Medusa 404 through toActionError instead of throwing', async () => {
    on(PRODUCTS, stock(5));
    on(CREATE_CART, { cart: { id: NEW_CART_ID } });
    on(
      ADD_LINE(NEW_CART_ID),
      new FetchError(productNotFound.body.message, productNotFound.statusText, productNotFound.status),
    );

    const result = await addToCart({ variantId: VARIANT_ID, quantity: 1 });

    expect(result).toEqual({
      ok: false,
      error: { code: 'not_found', message: 'We could not find that. Go back and try again.' },
    });
    expectNotRevalidated();
  });
});

describe('updateLineItem', () => {
  beforeEach(() => {
    jar.values.set(CART_COOKIE, CART_ID);
  });

  it('refuses a quantity above the line max_quantity', async () => {
    on(CART(CART_ID), rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 2 }]));
    on(PRODUCTS, stock(4));

    const result = await updateLineItem({ lineId: LINE_ID, quantity: 5 });

    expect(result).toEqual({
      ok: false,
      error: { code: 'out_of_stock', message: 'Only 4 available. Choose 4 or fewer.' },
    });
    expect(callsTo(UPDATE_LINE)).toHaveLength(0);
    expectNotRevalidated();
  });

  it('rejects quantity 0 with a validation error', async () => {
    const result = await updateLineItem({ lineId: LINE_ID, quantity: 0 });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'validation', fieldErrors: { quantity: expect.any(String) } },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the new quantity and returns the fresh bag', async () => {
    on(
      CART(CART_ID),
      rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 2 }]),
      rawCart(CART_ID, [{ id: LINE_ID, variant_id: VARIANT_ID, quantity: 4 }]),
    );
    on(PRODUCTS, stock(4), stock(4));
    on(UPDATE_LINE, {});

    const result = await updateLineItem({ lineId: LINE_ID, quantity: 4 });

    expect(callsTo(UPDATE_LINE)[0]?.[1]).toMatchObject({ body: { quantity: 4 } });
    expect(result).toMatchObject({ ok: true, data: { item_count: 4 } });
    expectRevalidated();
  });

  it('answers cart_missing without a cart cookie', async () => {
    jar.values.clear();

    const result = await updateLineItem({ lineId: LINE_ID, quantity: 2 });

    expect(result).toEqual({
      ok: false,
      error: { code: 'cart_missing', message: 'Your bag has expired. Add the items again to continue.' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('removeLineItem', () => {
  it('deletes the line and returns the fresh bag', async () => {
    jar.values.set(CART_COOKIE, CART_ID);
    on(DELETE_LINE, { id: LINE_ID, deleted: true });
    on(CART(CART_ID), rawCart(CART_ID, []));

    const result = await removeLineItem({ lineId: LINE_ID });

    expect(callsTo(DELETE_LINE)).toHaveLength(1);
    expect(result).toMatchObject({ ok: true, data: { id: CART_ID, items: [] } });
    expectRevalidated();
  });

  it('answers cart_missing without a cart cookie', async () => {
    const result = await removeLineItem({ lineId: LINE_ID });

    expect(result).toEqual({
      ok: false,
      error: { code: 'cart_missing', message: 'Your bag has expired. Add the items again to continue.' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expectNotRevalidated();
  });
});
