/**
 * Per-line quantity cap for the bag (contracts/src/storefront-data.ts → AddToCart, UpdateLineItem). Pure and
 * isomorphic: the bag actions use it on the server, client components may use it to pre-check input.
 */

/** Most units of one variant a single bag line may hold, whatever the stock. */
export const LINE_QUANTITY_LIMIT = 10;

export type LineCapResult = { ok: true } | { ok: false; message: string };

/** min(10, max(0, available)), or 10 when stock is not managed (`available` null). */
export function lineCap(available: number | null): number {
  if (available === null) return LINE_QUANTITY_LIMIT;
  return Math.min(LINE_QUANTITY_LIMIT, Math.max(0, available));
}

/**
 * Checks an add to the bag: quantity already on the line + quantity added must stay within the line cap.
 * `available` is the variant's inventory quantity, or null when inventory is not managed.
 */
export function checkLineCap(input: {
  existingQuantity: number;
  adding: number;
  available: number | null;
}): LineCapResult {
  const { existingQuantity, adding, available } = input;
  if (available !== null && available <= 0) {
    return { ok: false, message: 'This option is out of stock. Choose another option.' };
  }
  const cap = lineCap(available);
  if (existingQuantity + adding <= cap) return { ok: true };
  const most = cap - existingQuantity;
  if (most <= 0) return { ok: false, message: 'You already have the most we can sell of this item.' };
  return {
    ok: false,
    message: `You already have ${existingQuantity} in your bag; the most you can add is ${most}.`,
  };
}

/** Checks a quantity change on an existing line against its `max_quantity`. */
export function checkUpdateCap(input: { quantity: number; maxQuantity: number }): LineCapResult {
  const { quantity, maxQuantity } = input;
  if (quantity <= maxQuantity) return { ok: true };
  return { ok: false, message: `Only ${maxQuantity} available. Choose ${maxQuantity} or fewer.` };
}
