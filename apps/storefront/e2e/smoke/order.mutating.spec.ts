import { expect, test } from '@playwright/test';
import { createCustomerViaApi, customerToken, placeOrderViaApi, storeRequest } from '../helpers';

// Mutating: each order reserves one unit of date-pistachio-granola (stock 100).

test('placeOrderViaApi places a guest order and returns its id', async () => {
  const { orderId, email } = await placeOrderViaApi();
  expect(orderId).toMatch(/^order_/);

  const { order } = await storeRequest<{ order: { id: string; email: string; currency_code: string } }>(
    `/store/orders/${orderId}`,
  );
  expect(order).toMatchObject({ id: orderId, email, currency_code: 'aed' });
});

test('placeOrderViaApi places an order owned by the given customer', async () => {
  const customer = await createCustomerViaApi();
  const { orderId } = await placeOrderViaApi({ customer });

  const token = await customerToken(customer);
  const { orders } = await storeRequest<{ orders: Array<{ id: string }> }>('/store/orders', { token });
  expect(orders.map((order) => order.id)).toContain(orderId);
});
