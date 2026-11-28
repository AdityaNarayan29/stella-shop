import type { MapOrderStatus, OrderStatusDisplay } from '@stella-shop/contracts';

const CANCELLED: OrderStatusDisplay = { label: 'Cancelled', tag: 'paused' };
const DELIVERED: OrderStatusDisplay = { label: 'Delivered', tag: 'complete' };
const SHIPPED: OrderStatusDisplay = { label: 'Shipped', tag: 'active' };
const PLACED: OrderStatusDisplay = { label: 'Placed', tag: 'queued' };

const SHIPPED_FULFILLMENT_STATUSES: ReadonlySet<string> = new Set([
  'shipped',
  'partially_shipped',
  'partially_delivered',
]);

/** Implements ORDER_STATUS_TABLE (contracts/src/storefront-data.ts): first matching row wins. */
export const mapOrderStatus: MapOrderStatus = (status, fulfillment_status) => {
  if (status === 'canceled') return { ...CANCELLED };
  if (fulfillment_status === 'delivered') return { ...DELIVERED };
  if (SHIPPED_FULFILLMENT_STATUSES.has(fulfillment_status)) return { ...SHIPPED };
  return { ...PLACED };
};
