import { expect, test } from '@playwright/test';
import { COOKIES } from '@stella-shop/contracts';
import { cartViaApi, storeRequest } from '../helpers';

test('cartViaApi creates an AED cart with the requested line and sets the cart cookie', async ({
  context,
}) => {
  const cart = await cartViaApi({
    items: [{ handle: 'aurora-x5-smartphone', variantTitle: '128 GB / Sand', quantity: 2 }],
    context,
  });

  const { cart: stored } = await storeRequest<{
    cart: {
      region_id: string;
      currency_code: string;
      items: Array<{ id: string; variant_id: string; quantity: number; product_handle: string }>;
    };
  }>(`/store/carts/${cart.cartId}`);
  expect(stored.region_id).toBe(cart.regionId);
  expect(stored.currency_code).toBe('aed');
  expect(stored.items).toHaveLength(1);
  expect(stored.items[0]).toMatchObject({
    id: cart.lines[0]?.id,
    variant_id: cart.lines[0]?.variantId,
    quantity: 2,
    product_handle: 'aurora-x5-smartphone',
  });
  expect(cart.lines[0]?.variantTitle).toBe('128 GB / Sand');

  const cookie = (await context.cookies()).find((candidate) => candidate.name === COOKIES.cartId.name);
  expect(cookie?.value).toBe(cart.cartId);
});
