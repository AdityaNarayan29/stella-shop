import { COOKIES, type CustomerView } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import granolaFixture from '@/lib/medusa/mappers/__fixtures__/store-order-granola.json';
import haloFixture from '@/lib/medusa/mappers/__fixtures__/store-order-halo-buds-pro.json';
import ordersListFixture from '@/lib/medusa/mappers/__fixtures__/store-orders-list.json';
import { ORDER_FIELDS, ORDER_LIST_FIELDS, toOrderSummary, toOrderView } from '@/lib/medusa/mappers/order';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const getCustomerMock = vi.hoisted(() => vi.fn<() => Promise<CustomerView | null>>());
vi.mock('@/lib/data/customer', () => ({ getCustomer: getCustomerMock }));

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn(),
  };
});
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const { getCustomerOrder, getOrder, listCustomerOrders } = await import('@/lib/data/orders');

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const haloOrder = haloFixture.order;
const haloOwner: CustomerView = {
  id: haloOrder.customer_id,
  email: 'owner@stella.test',
  first_name: 'Halo',
  last_name: 'Owner',
  phone: null,
};
const otherCustomer: CustomerView = { ...haloOwner, id: granolaFixture.order.customer_id };

function signIn(customer: CustomerView) {
  jar.values.set(COOKIES.jwt.name, 'jwt-123');
  getCustomerMock.mockResolvedValue(customer);
}

const orderFetchOptions = (headers: Record<string, string>) => ({
  query: { fields: ORDER_FIELDS },
  headers,
  cache: 'no-store',
});

beforeEach(() => {
  fetchMock.mockReset();
  getCustomerMock.mockReset();
  getCustomerMock.mockResolvedValue(null);
  jar.values.clear();
});

describe('getOrder', () => {
  it('returns the order to a signed-out visitor whose _stella_last_order matches the id', async () => {
    jar.values.set(COOKIES.lastOrder.name, haloOrder.id);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getOrder(haloOrder.id)).resolves.toEqual(toOrderView(haloOrder));
    expect(fetchMock).toHaveBeenCalledWith(`/store/orders/${haloOrder.id}`, orderFetchOptions({}));
    expect(getCustomerMock).not.toHaveBeenCalled();
  });

  it('returns the order to a signed-in non-owner when the cookie matches', async () => {
    jar.values.set(COOKIES.lastOrder.name, haloOrder.id);
    signIn(otherCustomer);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getOrder(haloOrder.id)).resolves.toEqual(toOrderView(haloOrder));
  });

  it('returns null for a signed-in customer who does not own the order and has no matching cookie', async () => {
    jar.values.set(COOKIES.lastOrder.name, 'order_someone_else');
    signIn(otherCustomer);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getOrder(haloOrder.id)).resolves.toBeNull();
  });

  it('returns the order to its signed-in owner without a cookie, with the bearer header', async () => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getOrder(haloOrder.id)).resolves.toEqual(toOrderView(haloOrder));
    expect(fetchMock).toHaveBeenCalledWith(
      `/store/orders/${haloOrder.id}`,
      orderFetchOptions({ authorization: 'Bearer jwt-123' }),
    );
  });

  it('returns null without calling the backend when there is no matching cookie and no customer', async () => {
    jar.values.set(COOKIES.lastOrder.name, 'order_other');
    await expect(getOrder(haloOrder.id)).resolves.toBeNull();
    jar.values.clear();
    await expect(getOrder(haloOrder.id)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns null on a Medusa 404 (cookie path and owner path)', async () => {
    jar.values.set(COOKIES.lastOrder.name, 'order_missing');
    fetchMock.mockRejectedValueOnce(new FetchError('Not found', 'Not Found', 404));
    await expect(getOrder('order_missing')).resolves.toBeNull();

    jar.values.clear();
    signIn(haloOwner);
    fetchMock.mockRejectedValueOnce(new FetchError('Not found', 'Not Found', 404));
    await expect(getOrder('order_missing')).resolves.toBeNull();
  });

  it('rethrows a 500', async () => {
    jar.values.set(COOKIES.lastOrder.name, haloOrder.id);
    fetchMock.mockRejectedValueOnce(new FetchError('Server error', 'Internal Server Error', 500));
    await expect(getOrder(haloOrder.id)).rejects.toThrow('Server error');
  });
});

describe('listCustomerOrders', () => {
  const listResponse = (count: number) => ({ ...ordersListFixture, count });

  it('requests page 2 with limit 10, offset 10, newest first, bearer header and no-store', async () => {
    signIn(haloOwner);
    const pageTwo = ordersListFixture.orders.slice(0, 1);
    fetchMock.mockResolvedValueOnce({ ...listResponse(11), orders: pageTwo });
    const result = await listCustomerOrders({ page: 2 });
    expect(fetchMock).toHaveBeenCalledWith('/store/orders', {
      query: { limit: 10, offset: 10, order: '-created_at', fields: ORDER_LIST_FIELDS },
      headers: { authorization: 'Bearer jwt-123' },
      cache: 'no-store',
    });
    expect(result).toEqual({
      orders: pageTwo.map(toOrderSummary),
      page: 2,
      total: 11,
      total_pages: 2,
    });
  });

  it('maps the first page newest first', async () => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce(ordersListFixture);
    const result = await listCustomerOrders({ page: 1 });
    expect(result.orders).toEqual(ordersListFixture.orders.map(toOrderSummary));
    expect(result).toMatchObject({ page: 1, total: 2, total_pages: 1 });
  });

  it('reports one page for zero orders', async () => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce({ orders: [], count: 0, offset: 0, limit: 10 });
    await expect(listCustomerOrders({ page: 1 })).resolves.toEqual({
      orders: [],
      page: 1,
      total: 0,
      total_pages: 1,
    });
  });

  it.each([0, -3, 1.5, Number.NaN])('treats page %s as 1', async (page) => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce(ordersListFixture);
    const result = await listCustomerOrders({ page });
    expect(result.page).toBe(1);
    const [, options] = fetchMock.mock.calls[0] ?? [];
    expect(options.query.offset).toBe(0);
  });

  it('returns no orders for a page past the end, with the same totals', async () => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce({ orders: [], count: 11, offset: 40, limit: 10 });
    await expect(listCustomerOrders({ page: 5 })).resolves.toEqual({
      orders: [],
      page: 5,
      total: 11,
      total_pages: 2,
    });
  });

  it('throws for a signed-out visitor without calling the orders endpoint', async () => {
    await expect(listCustomerOrders({ page: 1 })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getCustomerOrder', () => {
  it("returns the customer's own order", async () => {
    signIn(haloOwner);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getCustomerOrder(haloOrder.id)).resolves.toEqual(toOrderView(haloOrder));
    expect(fetchMock).toHaveBeenCalledWith(
      `/store/orders/${haloOrder.id}`,
      orderFetchOptions({ authorization: 'Bearer jwt-123' }),
    );
  });

  it("returns null for another customer's order, even with a matching _stella_last_order", async () => {
    jar.values.set(COOKIES.lastOrder.name, haloOrder.id);
    signIn(otherCustomer);
    fetchMock.mockResolvedValueOnce(haloFixture);
    await expect(getCustomerOrder(haloOrder.id)).resolves.toBeNull();
  });

  it('returns null for a signed-out visitor without calling the backend', async () => {
    jar.values.set(COOKIES.lastOrder.name, haloOrder.id);
    await expect(getCustomerOrder(haloOrder.id)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns null on a Medusa 404 and rethrows a 500', async () => {
    signIn(haloOwner);
    fetchMock.mockRejectedValueOnce(new FetchError('Not found', 'Not Found', 404));
    await expect(getCustomerOrder('order_missing')).resolves.toBeNull();
    fetchMock.mockRejectedValueOnce(new FetchError('Server error', 'Internal Server Error', 500));
    await expect(getCustomerOrder(haloOrder.id)).rejects.toThrow('Server error');
  });
});
