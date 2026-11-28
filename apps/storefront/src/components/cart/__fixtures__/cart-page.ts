import type { CartView, LineItemView, Money, Totals } from '@stella-shop/contracts';

/** Bag fixtures for the /cart page and its components, built from seed fixture products (contracts/seed.md). */

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });

function totals(itemSubtotal: number): Totals {
  return {
    item_subtotal: aed(itemSubtotal),
    shipping_total: aed(0),
    discount_total: aed(0),
    tax_total: aed(Math.round((itemSubtotal / 21) * 100) / 100),
    total: aed(itemSubtotal),
  };
}

/** Single-variant product on sale (349 → 279.20): variant_title is null. */
export const haloBudsLine: LineItemView = {
  id: 'cali_halo',
  product_id: 'prod_halo',
  product_handle: 'halo-buds-pro',
  product_title: 'Halo Buds Pro',
  variant_id: 'variant_halo',
  variant_title: null,
  thumbnail: 'http://localhost:9000/static/halo-buds-pro-1.svg',
  quantity: 1,
  unit_price: aed(279.2),
  original_unit_price: aed(349),
  total: aed(279.2),
  max_quantity: 10,
  issue: null,
};

/** Multi-variant product at full price, quantity 2. */
export const yogaMatLine: LineItemView = {
  id: 'cali_mat',
  product_id: 'prod_mat',
  product_handle: 'marina-yoga-mat',
  product_title: 'Marina Yoga Mat',
  variant_id: 'variant_mat_sea_blue',
  variant_title: 'Sea Blue',
  thumbnail: 'http://localhost:9000/static/marina-yoga-mat-1.svg',
  quantity: 2,
  unit_price: aed(99),
  original_unit_price: null,
  total: aed(198),
  max_quantity: 3,
  issue: null,
};

function cart(items: LineItemView[], itemSubtotal: number): CartView {
  return {
    id: 'cart_01',
    region_id: 'reg_ae',
    email: null,
    customer_id: null,
    items,
    item_count: items.reduce((sum, item) => sum + item.quantity, 0),
    totals: totals(itemSubtotal),
    shipping_address: null,
    shipping_method: null,
    payment_provider_id: null,
    next_step: 'contact',
    has_issues: items.some((item) => item.issue !== null),
  };
}

/** Halo Buds Pro alone: item_subtotal 279.20 (Medusa item_total, VAT incl.). */
export const haloBudsCart: CartView = cart([haloBudsLine], 279.2);

/** Two healthy lines, newest first: the yoga mat was added after the buds. */
export const twoLineCart: CartView = cart([yogaMatLine, haloBudsLine], 477.2);

export const outOfStockLine: LineItemView = { ...yogaMatLine, max_quantity: 0, issue: 'out_of_stock' };
export const exceedsStockLine: LineItemView = {
  ...yogaMatLine,
  quantity: 3,
  max_quantity: 2,
  issue: 'exceeds_stock',
};
export const unavailableLine: LineItemView = { ...haloBudsLine, issue: 'unavailable' };

/** A bag with a problem line: checkout is blocked. */
export const problemCart: CartView = cart([outOfStockLine, haloBudsLine], 477.2);

export const emptyCart: CartView = cart([], 0);
