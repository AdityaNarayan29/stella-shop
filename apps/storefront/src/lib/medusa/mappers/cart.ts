import {
  type Address,
  type CartView,
  type CheckoutStep,
  type Emirate,
  type LineItemIssue,
  type LineItemView,
  type Money,
  type Totals,
  UAE_EMIRATES,
} from '@stella-shop/contracts';
import { lineCap } from '@/lib/cart/line-cap';

/**
 * Mappers for the bag: GET /store/carts/:id (CART_FIELDS) plus ONE GET /store/products?id[]=… (STOCK_FIELDS) for
 * the stock of the cart's lines, which cart line items do not carry. Pure: no server-only, no fetching. Raw
 * responses come in as `unknown` and are narrowed field by field.
 */

/**
 * `fields` for GET /store/carts/:id. Relations use `*` because Medusa's store allowlist drops fields such as
 * `items.compare_at_unit_price` when they are named one by one (Medusa 2.23.1); `*items` carries created_at,
 * compare_at_unit_price, product_handle, product_title, variant_title, thumbnail, unit_price and total.
 */
export const CART_FIELDS = [
  'id',
  'region_id',
  'email',
  'customer_id',
  'completed_at',
  'currency_code',
  'item_total',
  'shipping_total',
  'discount_total',
  'tax_total',
  'total',
  '*items',
  '*shipping_address',
  '*shipping_methods',
  '*payment_collection.payment_sessions',
].join(',');

/** `fields` for the one GET /store/products?id[]=<line product ids> call getCart makes for stock. */
export const STOCK_FIELDS = 'id,status,variants.id,variants.manage_inventory,+variants.inventory_quantity';

export interface VariantStock {
  productId: string;
  /** min(10, max(0, available)), or 10 when not managed. */
  maxQuantity: number;
  /** Inventory quantity, or null when inventory is not managed. */
  available: number | null;
  /** The product has exactly one variant (its variant title is not shown). */
  singleVariant: boolean;
}

/** variant id → stock. A variant missing from the map is unavailable (unpublished or out of the sales channel). */
export type VariantStockMap = Map<string, VariantStock>;

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown): RawRecord {
  return isRecord(value) ? value : {};
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function money(amount: unknown): Money {
  return { amount: num(amount), currency_code: 'aed' };
}

/** GET /store/products (STOCK_FIELDS) → stock per variant. Products that are not published are left out. */
export function toVariantStock(rawProductsResponse: unknown): VariantStockMap {
  const stock: VariantStockMap = new Map();
  for (const rawProduct of list(record(rawProductsResponse).products)) {
    const product = record(rawProduct);
    const productId = str(product.id);
    if (!productId || (product.status !== undefined && product.status !== 'published')) continue;
    const variants = list(product.variants).map(record);
    for (const variant of variants) {
      const variantId = str(variant.id);
      if (!variantId) continue;
      const available = variant.manage_inventory === false ? null : num(variant.inventory_quantity);
      stock.set(variantId, {
        productId,
        maxQuantity: lineCap(available),
        available,
        singleVariant: variants.length === 1,
      });
    }
  }
  return stock;
}

function lineIssue(quantity: number, stock: VariantStock | undefined): LineItemIssue | null {
  if (!stock) return 'unavailable';
  if (stock.available === null) return null;
  if (stock.available <= 0) return 'out_of_stock';
  if (quantity > stock.available) return 'exceeds_stock';
  return null;
}

/**
 * Single-variant products carry no variant title worth showing. Without stock data (unavailable line) fall back
 * to the seed convention: a single variant is titled like its product.
 */
function variantTitle(item: RawRecord, stock: VariantStock | undefined): string | null {
  const title = str(item.variant_title).trim();
  if (!title || stock?.singleVariant) return null;
  if (!stock && title === str(item.product_title).trim()) return null;
  return title;
}

function toLineItemView(item: RawRecord, stockMap: VariantStockMap): LineItemView {
  const variantId = str(item.variant_id);
  const stock = stockMap.get(variantId);
  const quantity = num(item.quantity);
  const unitPrice = num(item.unit_price);
  const compareAt = numOrNull(item.compare_at_unit_price);
  return {
    id: str(item.id),
    product_id: str(item.product_id),
    product_handle: str(item.product_handle),
    product_title: str(item.product_title),
    variant_id: variantId,
    variant_title: variantTitle(item, stock),
    thumbnail: strOrNull(item.thumbnail),
    quantity,
    unit_price: money(unitPrice),
    original_unit_price: compareAt !== null && compareAt > unitPrice ? money(compareAt) : null,
    total: money(item.total),
    max_quantity: stock ? stock.maxQuantity : 0,
    issue: lineIssue(quantity, stock),
  };
}

function toEmirate(province: unknown): Emirate | null {
  const value = str(province).trim().toLowerCase();
  return UAE_EMIRATES.find((emirate) => emirate.toLowerCase() === value) ?? null;
}

/**
 * Medusa creates an empty shipping address (country only) with every cart in a single-country region, so an
 * address counts as set only once it has a street address and a UAE emirate.
 */
function toAddress(raw: unknown): Address | null {
  const address = record(raw);
  const address1 = str(address.address_1).trim();
  const province = toEmirate(address.province);
  if (!address1 || !province) return null;
  return {
    id: str(address.id),
    first_name: str(address.first_name),
    last_name: str(address.last_name),
    phone: str(address.phone),
    address_1: str(address.address_1),
    address_2: str(address.address_2),
    city: str(address.city),
    province,
    country_code: 'ae',
    postal_code: '',
  };
}

function toTotals(cart: RawRecord): Totals {
  return {
    // Medusa's item_subtotal is tax-exclusive; item_total is the VAT-inclusive sum of lines.
    item_subtotal: money(cart.item_total),
    shipping_total: money(cart.shipping_total),
    discount_total: money(cart.discount_total),
    tax_total: money(cart.tax_total),
    total: money(cart.total),
  };
}

function toShippingMethod(cart: RawRecord): CartView['shipping_method'] {
  const method = list(cart.shipping_methods).map(record)[0];
  if (!method) return null;
  return {
    shipping_option_id: str(method.shipping_option_id),
    name: str(method.name),
    price: money(method.amount),
  };
}

function pendingPaymentSession(cart: RawRecord): RawRecord | null {
  const sessions = list(record(cart.payment_collection).payment_sessions).map(record);
  return sessions.find((session) => session.status === 'pending') ?? null;
}

function nextStep(
  view: Pick<CartView, 'email' | 'shipping_address' | 'shipping_method' | 'totals'>,
  session: RawRecord | null,
  shippingOptionIds: string[] | undefined,
): CheckoutStep {
  if (!view.email) return 'contact';
  if (!view.shipping_address) return 'address';
  const method = view.shipping_method;
  if (!method) return 'delivery';
  if (shippingOptionIds && !shippingOptionIds.includes(method.shipping_option_id)) return 'delivery';
  if (!session || !strOrNull(session.provider_id)) return 'payment';
  if (num(session.amount, Number.NaN) !== view.totals.total.amount) return 'payment';
  return 'review';
}

/**
 * GET /store/carts/:id (CART_FIELDS) + stock → CartView; null when the cart is completed (or not a cart).
 * `opts.shippingOptionIds`: the options currently offered for the cart; when given, a method whose option is no
 * longer offered sends next_step back to 'delivery'.
 */
export function toCartView(
  rawCart: unknown,
  stock: VariantStockMap,
  opts: { shippingOptionIds?: string[] } = {},
): CartView | null {
  const outer = record(rawCart);
  const cart = isRecord(outer.cart) ? outer.cart : outer;
  const id = str(cart.id);
  if (!id || cart.completed_at) return null;

  const items = list(cart.items)
    .map(record)
    .sort((a, b) => str(b.created_at).localeCompare(str(a.created_at)))
    .map((item) => toLineItemView(item, stock));
  const session = pendingPaymentSession(cart);
  const base = {
    email: strOrNull(cart.email),
    shipping_address: toAddress(cart.shipping_address),
    shipping_method: toShippingMethod(cart),
    totals: toTotals(cart),
  };

  return {
    id,
    region_id: str(cart.region_id),
    customer_id: strOrNull(cart.customer_id),
    items,
    item_count: items.reduce((sum, item) => sum + item.quantity, 0),
    ...base,
    payment_provider_id: session ? strOrNull(session.provider_id) : null,
    next_step: nextStep(base, session, opts.shippingOptionIds),
    has_issues: items.some((item) => item.issue !== null),
  };
}
