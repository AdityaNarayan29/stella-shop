'use server';
import 'server-only';
import {
  type ActionError,
  type ActionErrorCode,
  type ActionResult,
  type CartView,
  ERROR_MAPPING,
  type InitPayment,
  type SetCheckoutAddress,
  type SetCheckoutEmail,
  type SetShippingMethod,
} from '@stella-shop/contracts';
import { refresh, revalidatePath } from 'next/cache';
import { z } from 'zod';
import { checkoutAddressSchema, checkoutEmailSchema } from '@/lib/checkout/schemas';
import { getCart } from '@/lib/data/cart';
import { getCheckoutCart, listShippingOptions } from '@/lib/data/checkout-queries';
import { authHeaders } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import { sdk } from '@/lib/medusa/sdk';
import { requiredString, toFieldErrors } from '@/lib/validation';

/**
 * Checkout step actions (contracts/src/storefront-data.ts → E7). Each one refuses a bag with problem lines, saves
 * its step, then re-validates the later steps: Medusa drops a shipping method that no longer applies when the cart
 * changes, and deletes the payment session when the totals move, so the session is re-created for the same
 * provider. The returned CartView's next_step tells the page where to go.
 */

const shippingSchema = z.object({ shippingOptionId: requiredString() });
const paymentSchema = z.object({ providerId: requiredString() });

const CHECKOUT_INCOMPLETE: ActionError = {
  code: 'checkout_incomplete',
  message: 'Something in your bag needs attention. Go back to your bag to fix it.',
};

function contractError(code: ActionErrorCode): ActionError {
  const row = ERROR_MAPPING.find((r) => r.code === code);
  return { code, message: row?.message ?? '' };
}

function fail(error: ActionError): ActionResult<CartView> {
  return { ok: false, error };
}

function validationFailure(error: z.ZodError): ActionResult<CartView> {
  return fail({ ...contractError('validation'), fieldErrors: toFieldErrors(error) });
}

function cartPath(cartId: string): string {
  return `/store/carts/${encodeURIComponent(cartId)}`;
}

/** The bag, or the error that stops checkout: no bag → cart_missing, problem lines → checkout_incomplete. */
async function checkoutCart(): Promise<{ cart: CartView } | { error: ActionError }> {
  const cart = await getCart();
  if (!cart) return { error: contractError('cart_missing') };
  if (cart.has_issues) return { error: CHECKOUT_INCOMPLETE };
  return { cart };
}

/** Creates the cart's payment collection when it has none (Medusa returns the existing one) and a session. */
async function createSession(cartId: string, providerId: string): Promise<void> {
  const headers = await authHeaders();
  const { payment_collection } = await sdk.client.fetch<{ payment_collection: { id: string } }>(
    '/store/payment-collections',
    { method: 'POST', body: { cart_id: cartId }, headers },
  );
  await sdk.client.fetch(
    `/store/payment-collections/${encodeURIComponent(payment_collection.id)}/payment-sessions`,
    {
      method: 'POST',
      body: { provider_id: providerId },
      headers,
    },
  );
}

/**
 * After a change to an earlier step: re-render, and when the bag had a payment session that no longer matches the
 * totals, re-create it for the same provider. Returns the fresh bag.
 */
async function afterChange(before: CartView): Promise<ActionResult<CartView>> {
  let cart = await getCheckoutCart();
  if (!cart) return fail(contractError('cart_missing'));
  const provider = before.payment_provider_id;
  if (provider && cart.next_step === 'payment') {
    await createSession(cart.id, provider);
    cart = (await getCheckoutCart()) ?? cart;
  }
  refresh();
  revalidatePath('/', 'layout');
  return { ok: true, data: cart };
}

export const setCheckoutEmail: SetCheckoutEmail = async (input) => {
  const parsed = checkoutEmailSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  try {
    const loaded = await checkoutCart();
    if ('error' in loaded) return fail(loaded.error);
    await sdk.client.fetch(cartPath(loaded.cart.id), {
      method: 'POST',
      body: { email: parsed.data.email },
      headers: await authHeaders(),
    });
    return await afterChange(loaded.cart);
  } catch (err) {
    return fail(toActionError(err));
  }
};

export const setCheckoutAddress: SetCheckoutAddress = async (input) => {
  const parsed = checkoutAddressSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  try {
    const loaded = await checkoutCart();
    if ('error' in loaded) return fail(loaded.error);
    const address = parsed.data;
    await sdk.client.fetch(cartPath(loaded.cart.id), {
      method: 'POST',
      body: { shipping_address: address, billing_address: address },
      headers: await authHeaders(),
    });
    return await afterChange(loaded.cart);
  } catch (err) {
    return fail(toActionError(err));
  }
};

export const setShippingMethod: SetShippingMethod = async (input) => {
  const parsed = shippingSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  try {
    const loaded = await checkoutCart();
    if ('error' in loaded) return fail(loaded.error);
    const offered = await listShippingOptions();
    if (!offered.some((option) => option.id === parsed.data.shippingOptionId)) {
      return fail({
        code: 'validation',
        message: 'Choose a delivery option.',
        fieldErrors: { shippingOptionId: 'Choose a delivery option.' },
      });
    }
    await sdk.client.fetch(`${cartPath(loaded.cart.id)}/shipping-methods`, {
      method: 'POST',
      body: { option_id: parsed.data.shippingOptionId },
      headers: await authHeaders(),
    });
    return await afterChange(loaded.cart);
  } catch (err) {
    return fail(toActionError(err));
  }
};

export const initPayment: InitPayment = async (input) => {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  try {
    const loaded = await checkoutCart();
    if ('error' in loaded) return fail(loaded.error);
    if (!loaded.cart.shipping_method) return fail(CHECKOUT_INCOMPLETE);
    await createSession(loaded.cart.id, parsed.data.providerId);
    const cart = await getCheckoutCart();
    if (!cart) return fail(contractError('cart_missing'));
    refresh();
    return { ok: true, data: cart };
  } catch (err) {
    return fail(toActionError(err));
  }
};
