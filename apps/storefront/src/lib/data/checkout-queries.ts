import 'server-only';
import type { CartView, ListPaymentProviders, ListShippingOptions } from '@stella-shop/contracts';
import { getCart } from '@/lib/data/cart';
import { getRegion } from '@/lib/data/regions';
import { env } from '@/lib/env';
import { authHeaders, getCartId } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import {
  SHIPPING_OPTION_FIELDS,
  STRIPE_PROVIDER_ID,
  toPaymentProviderViews,
  toShippingOptionViews,
  toStripeClientSecret,
} from '@/lib/medusa/mappers/checkout';
import { sdk } from '@/lib/medusa/sdk';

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
  const providers = toPaymentProviderViews(raw);
  // Card payments need the publishable key in the browser; without it the option cannot work, so hide it.
  return env.STRIPE_PUBLISHABLE_KEY ? providers : providers.filter((p) => p.id !== STRIPE_PROVIDER_ID);
};

/**
 * What the review step needs to take a card payment: the publishable key and the client secret of the cart's
 * Stripe PaymentIntent. null when Stripe is not configured or the cart has no Stripe session.
 */
export async function getStripePayment(): Promise<{ publishableKey: string; clientSecret: string } | null> {
  const publishableKey = env.STRIPE_PUBLISHABLE_KEY;
  const cartId = await getCartId();
  if (!publishableKey || !cartId) return null;
  const raw = await sdk.client.fetch<unknown>(`/store/carts/${encodeURIComponent(cartId)}`, {
    query: { fields: 'id,*payment_collection.payment_sessions' },
    headers: await authHeaders(),
    cache: 'no-store',
  });
  const clientSecret = toStripeClientSecret(raw);
  return clientSecret ? { publishableKey, clientSecret } : null;
}

/**
 * The bag with next_step checked against the shipping options offered now: a saved method whose option is no
 * longer offered sends the shopper back to delivery.
 */
export async function getCheckoutCart(): Promise<CartView | null> {
  const cart = await getCart();
  if (!cart?.shipping_method) return cart;
  const offered = (await listShippingOptions()).map((option) => option.id);
  if (offered.includes(cart.shipping_method.shipping_option_id)) return cart;
  const earlier: CartView['next_step'][] = ['contact', 'address', 'delivery'];
  return earlier.includes(cart.next_step) ? cart : { ...cart, next_step: 'delivery' };
}
