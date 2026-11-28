import type { LineItemView, Money, OrderSummary, OrderView } from '@stella-shop/contracts';

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });

/** On sale: original 349.00, now 279.20, quantity 2. SVG thumbnail from the file store. */
export const saleLine: LineItemView = {
  id: 'ordli_01',
  product_id: 'prod_halo',
  product_handle: 'halo-buds-pro',
  product_title: 'Halo Buds Pro',
  variant_id: 'variant_halo_white',
  variant_title: 'Pearl White',
  thumbnail: 'http://localhost:9000/static/halo-buds-pro-white.svg',
  quantity: 2,
  unit_price: aed(279.2),
  original_unit_price: aed(349),
  total: aed(558.4),
  max_quantity: 10,
  issue: null,
};

/** Full price, no thumbnail. */
export const regularLine: LineItemView = {
  id: 'ordli_02',
  product_id: 'prod_mat',
  product_handle: 'marina-yoga-mat',
  product_title: 'Marina Yoga Mat',
  variant_id: 'variant_mat_blue',
  variant_title: 'Sea Blue',
  thumbnail: null,
  quantity: 1,
  unit_price: aed(149.5),
  original_unit_price: null,
  total: aed(149.5),
  max_quantity: 10,
  issue: null,
};

/** Single-variant product (variant_title null) with a raster thumbnail. */
export const singleVariantLine: LineItemView = {
  id: 'ordli_03',
  product_id: 'prod_chai',
  product_handle: 'karak-co-chai-blend',
  product_title: 'Karak Co Chai Blend',
  variant_id: 'variant_chai',
  variant_title: null,
  thumbnail: 'http://localhost:9000/static/karak-co-chai-blend.png',
  quantity: 1,
  unit_price: aed(29),
  original_unit_price: null,
  total: aed(29),
  max_quantity: 10,
  issue: null,
};

export const orderFixture: OrderView = {
  id: 'order_01JDXYZ',
  display_id: 1042,
  created_at: '2026-11-28T21:30:00.000Z',
  status: { label: 'Placed', tag: 'queued' },
  item_count: 4,
  total: aed(761.9),
  email: 'layla@stella.test',
  customer_id: 'cus_01',
  items: [saleLine, regularLine, singleVariantLine],
  shipping_address: {
    id: 'caaddr_01',
    first_name: 'Layla',
    last_name: 'Haddad',
    phone: '+971501234567',
    address_1: 'Marina Gate 2, Al Marsa Street',
    address_2: 'Apartment 1804',
    city: 'Dubai Marina',
    province: 'Dubai',
    country_code: 'ae',
    postal_code: '',
  },
  shipping_method: { name: 'Standard delivery', price: aed(25) },
  payment_label: 'Pay on delivery (test)',
  totals: {
    item_subtotal: aed(736.9),
    shipping_total: aed(25),
    discount_total: aed(0),
    tax_total: aed(36.28),
    total: aed(761.9),
  },
};

/** Same order without a building line (address_2 is "" when not given). */
export const orderWithoutAddress2: OrderView = {
  ...orderFixture,
  shipping_address: { ...orderFixture.shipping_address, address_2: '' },
};

export const orderSummariesFixture: OrderSummary[] = [
  {
    id: 'order_01JDXYZ',
    display_id: 1042,
    created_at: '2026-11-28T21:30:00.000Z',
    status: { label: 'Placed', tag: 'queued' },
    item_count: 1,
    total: aed(279.2),
  },
  {
    id: 'order_01JCABC',
    display_id: 1007,
    created_at: '2026-10-03T06:00:00.000Z',
    status: { label: 'Delivered', tag: 'complete' },
    item_count: 3,
    total: aed(1899),
  },
];
