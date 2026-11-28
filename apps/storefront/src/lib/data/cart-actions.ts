'use server';
import 'server-only';
import {
  type ActionError,
  type ActionErrorCode,
  type ActionResult,
  type AddToCart,
  type CartView,
  ERROR_MAPPING,
  type RemoveLineItem,
  type UpdateLineItem,
} from '@stella-shop/contracts';
import { refresh, revalidatePath } from 'next/cache';
import { z } from 'zod';
import { checkLineCap, checkUpdateCap, LINE_QUANTITY_LIMIT } from '@/lib/cart/line-cap';
import { getCart } from '@/lib/data/cart';
import { getRegion } from '@/lib/data/regions';
import { authHeaders, getCartId, setCartId } from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import { STOCK_FIELDS, toVariantStock } from '@/lib/medusa/mappers/cart';
import { sdk } from '@/lib/medusa/sdk';
import { requiredString, toFieldErrors } from '@/lib/validation';

const QUANTITY_MESSAGE = `Choose a quantity from 1 to ${LINE_QUANTITY_LIMIT}.`;
const OUT_OF_STOCK_MESSAGE = 'This option is out of stock. Choose another option.';

const quantitySchema = z
  .number({ error: QUANTITY_MESSAGE })
  .int({ error: QUANTITY_MESSAGE })
  .min(1, { error: QUANTITY_MESSAGE })
  .max(LINE_QUANTITY_LIMIT, { error: QUANTITY_MESSAGE });

const addSchema = z.object({ variantId: requiredString(), quantity: quantitySchema });
const updateSchema = z.object({ lineId: requiredString(), quantity: quantitySchema });
const removeSchema = z.object({ lineId: requiredString() });

/** The contract copy for a code: the first ERROR_MAPPING row with that code (cart_missing → 'Your bag has expired…'). */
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

/** POST /store/carts in the UAE region; the signed-in customer (if any) owns it. Sets the cart cookie. */
async function createCart(): Promise<string> {
  const region = await getRegion();
  const { cart } = await sdk.client.fetch<{ cart: { id: string } }>('/store/carts', {
    method: 'POST',
    body: { region_id: region.id },
    headers: await authHeaders(),
  });
  await setCartId(cart.id);
  return cart.id;
}

/**
 * Inventory of one variant: GET /store/products filtered by `variants[id]` (Medusa 2.23.1 store products filter)
 * with STOCK_FIELDS. null when the variant is not sold (unpublished or outside the sales channel), otherwise the
 * inventory quantity, or null-managed stock as `{ available: null }`.
 */
async function variantAvailability(variantId: string): Promise<{ available: number | null } | null> {
  const rawStock = await sdk.client.fetch<unknown>('/store/products', {
    query: { variants: { id: variantId }, fields: STOCK_FIELDS, limit: 1 },
    cache: 'no-store',
  });
  const stock = toVariantStock(rawStock).get(variantId);
  return stock ? { available: stock.available } : null;
}

/** After a mutation: re-render the page and the layout (header bag badge), then return the fresh bag. */
async function freshCart(): Promise<ActionResult<CartView>> {
  refresh();
  revalidatePath('/', 'layout');
  const cart = await getCart();
  return cart ? { ok: true, data: cart } : fail(contractError('cart_missing'));
}

export const addToCart: AddToCart = async (input) => {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { variantId, quantity } = parsed.data;

  try {
    const current = await getCart();
    const availability = await variantAvailability(variantId);
    if (!availability) return fail({ code: 'out_of_stock', message: OUT_OF_STOCK_MESSAGE });

    const existingQuantity = current?.items.find((item) => item.variant_id === variantId)?.quantity ?? 0;
    const cap = checkLineCap({ existingQuantity, adding: quantity, available: availability.available });
    if (!cap.ok) return fail({ code: 'out_of_stock', message: cap.message });

    const cartId = current?.id ?? (await createCart());
    await sdk.client.fetch(`${cartPath(cartId)}/line-items`, {
      method: 'POST',
      body: { variant_id: variantId, quantity },
      headers: await authHeaders(),
    });
    return await freshCart();
  } catch (err) {
    return fail(toActionError(err));
  }
};

export const updateLineItem: UpdateLineItem = async (input) => {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { lineId, quantity } = parsed.data;

  try {
    if (!(await getCartId())) return fail(contractError('cart_missing'));
    const cart = await getCart();
    if (!cart) return fail(contractError('cart_missing'));
    const line = cart.items.find((item) => item.id === lineId);
    if (!line) return fail(contractError('not_found'));

    const cap = checkUpdateCap({ quantity, maxQuantity: line.max_quantity });
    if (!cap.ok) return fail({ code: 'out_of_stock', message: cap.message });

    await sdk.client.fetch(`${cartPath(cart.id)}/line-items/${encodeURIComponent(lineId)}`, {
      method: 'POST',
      body: { quantity },
      headers: await authHeaders(),
    });
    return await freshCart();
  } catch (err) {
    return fail(toActionError(err));
  }
};

export const removeLineItem: RemoveLineItem = async (input) => {
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { lineId } = parsed.data;

  try {
    const cartId = await getCartId();
    if (!cartId) return fail(contractError('cart_missing'));
    await sdk.client.fetch(`${cartPath(cartId)}/line-items/${encodeURIComponent(lineId)}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
    return await freshCart();
  } catch (err) {
    return fail(toActionError(err));
  }
};
