import { type CartItemInput, cartViaApi } from './cart';
import { customerToken, type TestCustomer, uniqueEmail } from './customer';
import { storeRequest } from './http';

/** A valid UAE address (province is one of the seven emirates, postal code empty). */
export const TEST_ADDRESS = {
  first_name: 'Layla',
  last_name: 'Haddad',
  address_1: 'Villa 12, Street 4',
  city: 'Dubai',
  province: 'Dubai',
  postal_code: '',
  country_code: 'ae',
  phone: '+971501234567',
};

/** Default order line: a plentiful fixture (stock 100) that no stock or price spec owns. */
export const DEFAULT_ORDER_ITEMS: CartItemInput[] = [{ handle: 'date-pistachio-granola', quantity: 1 }];

/**
 * Places an order through the Store API, step for step like the backend checkout integration test: cart, address,
 * standard delivery, pp_system_default payment session, complete. Signed in as `customer` when given, otherwise
 * as a guest with a unique email. Reserves stock, so specs that call it belong in the mutating project.
 */
export async function placeOrderViaApi(
  input: { customer?: Pick<TestCustomer, 'email' | 'password'>; items?: CartItemInput[] } = {},
): Promise<{ orderId: string; cartId: string; email: string }> {
  const token = input.customer ? await customerToken(input.customer) : undefined;
  const email = input.customer?.email ?? uniqueEmail();
  const { cartId, regionId } = await cartViaApi({ items: input.items ?? DEFAULT_ORDER_ITEMS, token });

  await storeRequest(`/store/carts/${cartId}`, {
    body: { email, shipping_address: TEST_ADDRESS, billing_address: TEST_ADDRESS },
    token,
  });

  const { shipping_options } = await storeRequest<{
    shipping_options: Array<{ id: string; type?: { code?: string } }>;
  }>(`/store/shipping-options?cart_id=${cartId}`, { token });
  const standard = shipping_options.find((option) => option.type?.code === 'standard');
  if (!standard) throw new Error(`No standard shipping option for cart ${cartId}.`);
  await storeRequest(`/store/carts/${cartId}/shipping-methods`, { body: { option_id: standard.id }, token });

  const { payment_collection } = await storeRequest<{ payment_collection: { id: string } }>(
    '/store/payment-collections',
    { body: { cart_id: cartId }, token },
  );
  await storeRequest(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
    body: { provider_id: 'pp_system_default' },
    token,
  });

  const completed = await storeRequest<{
    type: string;
    order?: { id: string };
    error?: { message?: string };
  }>(`/store/carts/${cartId}/complete`, { body: {}, token });
  if (completed.type !== 'order' || !completed.order) {
    throw new Error(
      `Cart ${cartId} did not complete in region ${regionId}: ${JSON.stringify(completed.error)}`,
    );
  }
  return { orderId: completed.order.id, cartId, email };
}
