import 'server-only';
import type { ListPaymentProviders, ListShippingOptions } from '@stella-shop/contracts';
import { getRegion } from '@/lib/data/regions';
import { authHeaders, getCartId } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import {
  SHIPPING_OPTION_FIELDS,
  toPaymentProviderViews,
  toShippingOptionViews,
} from '@/lib/medusa/mappers/checkout';
import { sdk } from '@/lib/medusa/sdk';

export {
  initPayment,
  setCheckoutAddress,
  setCheckoutEmail,
  setShippingMethod,
} from '@/lib/data/checkout-actions';
export { placeOrder } from '@/lib/data/place-order-action';

/** Shipping options for the current cart, cheapest first; [] without a cart cookie or when Medusa lost the cart. */
export const listShippingOptions: ListShippingOptions = async () => {
  const cartId = await getCartId();
  if (!cartId) return [];
  try {
    const raw = await sdk.client.fetch<unknown>('/store/shipping-options', {
      query: { cart_id: cartId, fields: SHIPPING_OPTION_FIELDS },
      headers: await authHeaders(),
      cache: 'no-store',
    });
    return toShippingOptionViews(raw);
  } catch (err) {
    const { code } = toActionError(err);
    if (code === 'cart_missing' || code === 'not_found') return [];
    throw err;
  }
};

/** Payment providers enabled in the UAE region that the storefront has a label for. */
export const listPaymentProviders: ListPaymentProviders = async () => {
  const region = await getRegion();
  const raw = await sdk.client.fetch<unknown>('/store/payment-providers', {
    query: { region_id: region.id },
    cache: 'no-store',
  });
  return toPaymentProviderViews(raw);
};
