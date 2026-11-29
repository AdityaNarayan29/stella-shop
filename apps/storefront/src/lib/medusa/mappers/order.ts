import {
  type Address,
  type Emirate,
  type LineItemView,
  type Money,
  type OrderSummary,
  type OrderView,
  SEED_COMMERCE,
  type Totals,
  UAE_EMIRATES,
} from '@stella-shop/contracts';
import { PAYMENT_PROVIDER_LABELS } from '@/lib/medusa/mappers/checkout';
import { mapOrderStatus } from './order-status';

/**
 * `fields` for GET /store/orders/:id (getOrder, getCustomerOrder). Explicit so the response only carries what
 * toOrderView reads. Relations use `*` because Medusa's store allowlist drops `items.compare_at_unit_price` and
 * `payment_collections.payments.provider_id` when they are named one by one (Medusa 2.23).
 */
export const ORDER_FIELDS = [
  'id',
  'display_id',
  'created_at',
  'status',
  'fulfillment_status',
  'email',
  'customer_id',
  'currency_code',
  'item_total',
  'shipping_total',
  'discount_total',
  'tax_total',
  'total',
  '*items',
  '*shipping_address',
  'shipping_methods.name',
  'shipping_methods.amount',
  'shipping_methods.total',
  '*payment_collections.payments',
].join(',');

/** `fields` for GET /store/orders (listCustomerOrders): what toOrderSummary reads. */
export const ORDER_LIST_FIELDS = [
  'id',
  'display_id',
  'created_at',
  'status',
  'fulfillment_status',
  'currency_code',
  'total',
  '*items',
].join(',');

/** The subset of a Medusa order line item (ORDER_FIELDS) the storefront reads. */
export interface MedusaOrderLineItem {
  id: string;
  quantity: number;
  product_id?: string | null;
  product_handle?: string | null;
  product_title?: string | null;
  variant_id?: string | null;
  variant_title?: string | null;
  thumbnail?: string | null;
  unit_price?: number | null;
  compare_at_unit_price?: number | null;
  /** Line total, VAT incl. */
  total?: number | null;
}

/** The subset of a Medusa order address the storefront reads. */
export interface MedusaOrderAddress {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  address_1?: string | null;
  address_2?: string | null;
  city?: string | null;
  province?: string | null;
  country_code?: string | null;
  postal_code?: string | null;
}

/** The subset of Medusa's StoreOrder (ORDER_FIELDS / ORDER_LIST_FIELDS) the storefront reads. */
export interface MedusaOrder {
  id: string;
  display_id: number;
  created_at: string;
  status: string;
  fulfillment_status: string;
  total: number;
  items?: MedusaOrderLineItem[] | null;
  email?: string | null;
  customer_id?: string | null;
  item_total?: number | null;
  shipping_total?: number | null;
  discount_total?: number | null;
  tax_total?: number | null;
  shipping_address?: MedusaOrderAddress | null;
  shipping_methods?: { name: string; amount?: number | null; total?: number | null }[] | null;
  payment_collections?: { payments?: { provider_id: string }[] | null }[] | null;
}

function money(amount: number | null | undefined): Money {
  return { amount: amount ?? 0, currency_code: 'aed' };
}

function toEmirate(province: string | null | undefined, orderId: string): Emirate {
  const value = province?.trim().toLowerCase();
  const emirate = UAE_EMIRATES.find((candidate) => candidate.toLowerCase() === value);
  if (!emirate) throw new Error(`Order ${orderId} has a shipping address outside the UAE emirates.`);
  return emirate;
}

function toAddress(address: MedusaOrderAddress | null | undefined, orderId: string): Address {
  if (!address) throw new Error(`Order ${orderId} has no shipping address.`);
  return {
    id: address.id,
    first_name: address.first_name ?? '',
    last_name: address.last_name ?? '',
    phone: address.phone ?? '',
    address_1: address.address_1 ?? '',
    address_2: address.address_2 ?? '',
    city: address.city ?? '',
    province: toEmirate(address.province, orderId),
    country_code: 'ae',
    postal_code: '',
  };
}

/**
 * Single-variant products carry the product title as their variant title (seed convention), so that title is
 * not shown again.
 */
function variantTitle(item: MedusaOrderLineItem): string | null {
  const title = item.variant_title?.trim();
  if (!title || title === item.product_title?.trim()) return null;
  return title;
}

function toLineItemView(item: MedusaOrderLineItem): LineItemView {
  const unitPrice = item.unit_price ?? 0;
  const compareAt = item.compare_at_unit_price;
  return {
    id: item.id,
    product_id: item.product_id ?? '',
    product_handle: item.product_handle ?? '',
    product_title: item.product_title ?? '',
    variant_id: item.variant_id ?? '',
    variant_title: variantTitle(item),
    thumbnail: item.thumbnail ?? null,
    quantity: item.quantity,
    unit_price: money(unitPrice),
    original_unit_price: compareAt != null && compareAt > unitPrice ? money(compareAt) : null,
    total: money(item.total),
    max_quantity: item.quantity,
    issue: null,
  };
}

function toTotals(order: MedusaOrder): Totals {
  return {
    // Medusa's item_subtotal is tax-exclusive; item_total is the VAT-inclusive sum of lines.
    item_subtotal: money(order.item_total),
    shipping_total: money(order.shipping_total),
    discount_total: money(order.discount_total),
    tax_total: money(order.tax_total),
    total: money(order.total),
  };
}

function shippingMethod(order: MedusaOrder): OrderView['shipping_method'] {
  const method = order.shipping_methods?.[0];
  if (!method) throw new Error(`Order ${order.id} has no shipping method.`);
  return { name: method.name, price: money(method.total ?? method.amount) };
}

function paymentLabel(order: MedusaOrder): string {
  const payments = (order.payment_collections ?? []).flatMap((collection) => collection.payments ?? []);
  const providerId = payments[0]?.provider_id;
  if (!providerId) return '';
  const labels: Record<string, string> = SEED_COMMERCE.payment_provider_labels;
  return labels[providerId] ?? PAYMENT_PROVIDER_LABELS[providerId] ?? providerId;
}

export function toOrderSummary(order: MedusaOrder): OrderSummary {
  return {
    id: order.id,
    display_id: order.display_id,
    created_at: order.created_at,
    status: mapOrderStatus(order.status, order.fulfillment_status),
    item_count: (order.items ?? []).reduce((sum, item) => sum + item.quantity, 0),
    total: money(order.total),
  };
}

export function toOrderView(order: MedusaOrder): OrderView {
  return {
    ...toOrderSummary(order),
    email: order.email ?? '',
    items: (order.items ?? []).map(toLineItemView),
    shipping_address: toAddress(order.shipping_address, order.id),
    shipping_method: shippingMethod(order),
    payment_label: paymentLabel(order),
    totals: toTotals(order),
    customer_id: order.customer_id ?? null,
  };
}
