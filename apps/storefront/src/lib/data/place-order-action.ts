'use server';
import 'server-only';
import { type ActionError, ERROR_MAPPING, type PlaceOrder } from '@stella-shop/contracts';
import { revalidatePath } from 'next/cache';
import { getCart } from '@/lib/data/cart';
import { getCheckoutCart } from '@/lib/data/checkout-queries';
import { authHeaders, deleteCartId, getCartId, getLastOrderId, setLastOrderId } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import { sdk } from '@/lib/medusa/sdk';

type CompleteResponse =
  | { type: 'order'; order: { id: string } }
  | { type: 'cart'; error?: { message?: string; name?: string; type?: string } };

const INCOMPLETE: ActionError = {
  code: 'checkout_incomplete',
  message: 'Something in your bag needs attention. Go back to your bag to fix it.',
};

function mapped(code: ActionError['code']): ActionError {
  return { code, message: ERROR_MAPPING.find((row) => row.code === code)?.message ?? '' };
}

/** out_of_stock naming the line that ran out, when the refreshed bag says which one. */
async function outOfStock(): Promise<ActionError> {
  const cart = await getCart().catch(() => null);
  const line = cart?.items.find((item) => item.issue !== null);
  return line
    ? {
        code: 'out_of_stock',
        message: `${line.product_title} is out of stock. Go back to your bag to remove it.`,
      }
    : mapped('out_of_stock');
}

/** A completion that came back as a cart (Medusa 2.23 answers 200 with the error inside). */
async function completionError(error: { message?: string; type?: string } | undefined): Promise<ActionError> {
  const text = `${error?.type ?? ''} ${error?.message ?? ''}`;
  if (/inventory|stock|insufficient/i.test(text)) return outOfStock();
  if (/payment/i.test(text)) return mapped('payment_failed');
  return mapped('unknown');
}

/**
 * Completes the cart (PRD F6 → F8). On success forgets the bag, remembers the order for the confirmation page and
 * returns its id. A retry after success (bag cookie already gone) returns the same order from the last-order
 * cookie; Medusa itself returns the existing order for an already completed cart, so a double submit is one order.
 */
export const placeOrder: PlaceOrder = async () => {
  try {
    if (!(await getCartId())) {
      const lastOrder = await getLastOrderId();
      return lastOrder
        ? { ok: true, data: { orderId: lastOrder } }
        : { ok: false, error: mapped('cart_missing') };
    }
    const cartId = (await getCartId()) ?? '';
    // getCart is null for a cart that is already completed (a retry after a lost response): completing it again
    // returns the existing order, so only an open cart is checked first.
    const cart = await getCheckoutCart();
    if (cart && (cart.has_issues || cart.next_step !== 'review')) return { ok: false, error: INCOMPLETE };

    const result = await sdk.client.fetch<CompleteResponse>(
      `/store/carts/${encodeURIComponent(cart?.id ?? cartId)}/complete`,
      { method: 'POST', headers: await authHeaders() },
    );
    if (result.type !== 'order') return { ok: false, error: await completionError(result.error) };

    await deleteCartId();
    await setLastOrderId(result.order.id);
    revalidatePath('/', 'layout');
    return { ok: true, data: { orderId: result.order.id } };
  } catch (err) {
    const error = toActionError(err);
    return { ok: false, error: error.code === 'out_of_stock' ? await outOfStock() : error };
  }
};
