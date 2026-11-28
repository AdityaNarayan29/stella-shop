import 'server-only';
import type { GetCart } from '@stella-shop/contracts';
import { authHeaders, deleteCartId, getCartId } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import { CART_FIELDS, STOCK_FIELDS, toCartView, toVariantStock } from '@/lib/medusa/mappers/cart';
import { sdk } from '@/lib/medusa/sdk';

export { addToCart, removeLineItem, updateLineItem } from '@/lib/data/cart-actions';

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Distinct product ids of the cart's lines, in line order. */
function lineProductIds(rawCart: unknown): string[] {
  const outer = isRecord(rawCart) ? rawCart : {};
  const cart = isRecord(outer.cart) ? outer.cart : outer;
  const items = Array.isArray(cart.items) ? cart.items : [];
  const ids = new Set<string>();
  for (const item of items) {
    if (isRecord(item) && typeof item.product_id === 'string' && item.product_id !== '')
      ids.add(item.product_id);
  }
  return [...ids];
}

/**
 * Drops a stale cart cookie. Cookies cannot be set while a Server Component renders, so a failure is ignored there:
 * the cookie stays until the next addToCart replaces it.
 */
async function forgetCart(): Promise<void> {
  try {
    await deleteCartId();
  } catch {
    // Not inside a Server Action or Route Handler.
  }
}

/** GET /store/carts/:id; null when Medusa no longer knows the cart. Other failures throw. */
async function retrieveCart(cartId: string): Promise<unknown | null> {
  try {
    return await sdk.client.fetch<unknown>(`/store/carts/${encodeURIComponent(cartId)}`, {
      query: { fields: CART_FIELDS },
      headers: await authHeaders(),
      cache: 'no-store',
    });
  } catch (err) {
    const { code } = toActionError(err);
    if (code === 'cart_missing' || code === 'not_found') return null;
    throw err;
  }
}

/** The bag from the cart cookie, with stock from ONE products call; null when missing or completed. */
export const getCart: GetCart = async () => {
  const cartId = await getCartId();
  if (!cartId) return null;

  const rawCart = await retrieveCart(cartId);
  const productIds = rawCart === null ? [] : lineProductIds(rawCart);
  const rawStock =
    productIds.length === 0
      ? { products: [] }
      : await sdk.client.fetch<unknown>('/store/products', {
          query: { id: productIds, fields: STOCK_FIELDS, limit: productIds.length },
          cache: 'no-store',
        });

  const view = rawCart === null ? null : toCartView(rawCart, toVariantStock(rawStock));
  if (view === null) await forgetCart();
  return view;
};
