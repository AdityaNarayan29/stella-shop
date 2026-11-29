import type { CartView, LineItemView, Money } from '@stella-shop/contracts';

/** Checkout cart fixtures for the shell components, built from seed fixture products (contracts/seed.md). */

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });

/** Single-variant product on sale: variant_title is null. */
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
  max_quantity: 10,
  issue: null,
};

/** Two lines with standard delivery chosen: 477.20 + 20.00 = 497.20, VAT 23.68 included. */
export const deliveryChosenCart: CartView = {
  id: 'cart_checkout',
  region_id: 'reg_ae',
  email: 'shopper@stella.test',
  customer_id: null,
  items: [yogaMatLine, haloBudsLine],
  item_count: 3,
  totals: {
    item_subtotal: aed(477.2),
    shipping_total: aed(20),
    discount_total: aed(0),
    tax_total: aed(23.68),
    total: aed(497.2),
  },
  shipping_address: null,
  shipping_method: { shipping_option_id: 'so_standard', name: 'Standard delivery', price: aed(20) },
  payment_provider_id: null,
  next_step: 'payment',
  has_issues: false,
};

/** Same lines before a delivery option is chosen: shipping_method null, total = subtotal. */
export const noDeliveryCart: CartView = {
  ...deliveryChosenCart,
  totals: {
    item_subtotal: aed(477.2),
    shipping_total: aed(0),
    discount_total: aed(0),
    tax_total: aed(22.72),
    total: aed(477.2),
  },
  shipping_method: null,
  next_step: 'delivery',
};
