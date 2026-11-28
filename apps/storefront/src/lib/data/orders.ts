import 'server-only';
import type { GetCustomerOrder, GetOrder, ListCustomerOrders } from '@stella-shop/contracts';
import { getCustomer } from '@/lib/data/customer';
import { authHeaders, getLastOrderId } from '@/lib/medusa/cookies';
import { isNotFoundError } from '@/lib/medusa/mappers/catalog';
import {
  type MedusaOrder,
  ORDER_FIELDS,
  ORDER_LIST_FIELDS,
  toOrderSummary,
  toOrderView,
} from '@/lib/medusa/mappers/order';
import { sdk } from '@/lib/medusa/sdk';

/** Orders per page on /account/orders. */
const ORDERS_PAGE_SIZE = 10;

/** GET /store/orders/:id. Medusa 2.23 does not authenticate this route, so callers gate access. 404 → null. */
async function fetchOrder(id: string): Promise<MedusaOrder | null> {
  try {
    const { order } = await sdk.client.fetch<{ order: MedusaOrder }>(
      `/store/orders/${encodeURIComponent(id)}`,
      {
        query: { fields: ORDER_FIELDS },
        headers: await authHeaders(),
        cache: 'no-store',
      },
    );
    return order;
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

/**
 * Confirmation page read: the order is visible only with a matching _stella_last_order cookie or to the signed-in
 * customer who owns it. Anyone else gets null without a backend call for the order.
 */
export const getOrder: GetOrder = async (id) => {
  if ((await getLastOrderId()) === id) {
    const order = await fetchOrder(id);
    return order ? toOrderView(order) : null;
  }
  return getCustomerOrder(id);
};

export const listCustomerOrders: ListCustomerOrders = async ({ page: requestedPage }) => {
  const customer = await getCustomer();
  if (!customer) throw new Error('listCustomerOrders requires a signed-in customer.');
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 ? requestedPage : 1;
  const { orders, count } = await sdk.client.fetch<{ orders: MedusaOrder[]; count: number }>(
    '/store/orders',
    {
      query: {
        limit: ORDERS_PAGE_SIZE,
        offset: (page - 1) * ORDERS_PAGE_SIZE,
        order: '-created_at',
        fields: ORDER_LIST_FIELDS,
      },
      headers: await authHeaders(),
      cache: 'no-store',
    },
  );
  return {
    orders: orders.map(toOrderSummary),
    page,
    total: count,
    total_pages: Math.max(1, Math.ceil(count / ORDERS_PAGE_SIZE)),
  };
};

export const getCustomerOrder: GetCustomerOrder = async (id) => {
  const customer = await getCustomer();
  if (!customer) return null;
  const order = await fetchOrder(id);
  if (!order || order.customer_id !== customer.id) return null;
  return toOrderView(order);
};
