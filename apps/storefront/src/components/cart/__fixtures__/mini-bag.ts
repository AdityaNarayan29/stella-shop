import type { CartView, LineItemView, Money } from '@stella-shop/contracts';

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });

const zero = aed(0);

export const auroraLine: LineItemView = {
  id: 'cali_aurora',
  product_id: 'prod_aurora',
  product_handle: 'aurora-x5-smartphone',
  product_title: 'Aurora X5 Smartphone',
  variant_id: 'variant_aurora_256_midnight',
  variant_title: '256 GB / Midnight',
  thumbnail: 'http://localhost:9000/static/aurora-x5-smartphone-1.svg',
  quantity: 2,
  unit_price: aed(1899),
  original_unit_price: null,
  total: aed(3798),
  max_quantity: 10,
  issue: null,
};

export const chaiLine: LineItemView = {
  id: 'cali_chai',
  product_id: 'prod_chai',
  product_handle: 'karak-co-chai-blend',
  product_title: 'Karak Co. Chai Blend',
  variant_id: 'variant_chai',
  variant_title: null,
  thumbnail: null,
  quantity: 1,
  unit_price: aed(39.5),
  original_unit_price: null,
  total: aed(39.5),
  max_quantity: 10,
  issue: null,
};

export const miniBagCart: CartView = {
  id: 'cart_mini',
  region_id: 'reg_uae',
  email: null,
  customer_id: null,
  items: [auroraLine, chaiLine],
  item_count: 3,
  totals: {
    item_subtotal: aed(3837.5),
    shipping_total: zero,
    discount_total: zero,
    tax_total: aed(182.74),
    total: aed(3837.5),
  },
  shipping_address: null,
  shipping_method: null,
  payment_provider_id: null,
  next_step: 'contact',
  has_issues: false,
};

/** The same cart with one line the shopper must fix before checkout. */
export const miniBagCartWithIssues: CartView = {
  ...miniBagCart,
  items: [{ ...auroraLine, issue: 'out_of_stock' }, chaiLine],
  has_issues: true,
};
