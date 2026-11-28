import type { ProductCard } from '@stella-shop/contracts';

/** Single-variant, in stock, on sale (seed: halo-buds-pro, 349 → 279.20, -20%). */
export const saleSingleVariantCard: ProductCard = {
  id: 'prod_halo_buds_pro',
  handle: 'halo-buds-pro',
  title: 'Halo Buds Pro',
  subtitle: 'Noise-cancelling earbuds',
  brand: 'Halo Audio',
  thumbnail: 'http://localhost:9000/static/halo-buds-pro.svg',
  price: { amount: 279.2, currency_code: 'aed' },
  original_price: { amount: 349, currency_code: 'aed' },
  on_sale: true,
  discount_percent: 20,
  in_stock: true,
  variant_count: 1,
  default_variant_id: 'variant_halo_buds_pro',
  category_handle: 'audio',
  released: '2025-03-01',
};

/** Multi-variant, in stock, not on sale (seed: aurora-x5-smartphone); no default variant, so no quick add. */
export const multiVariantCard: ProductCard = {
  id: 'prod_aurora_x5',
  handle: 'aurora-x5-smartphone',
  title: 'Aurora X5 Smartphone',
  subtitle: null,
  brand: 'Aurora',
  thumbnail: 'http://localhost:9000/static/aurora-x5-smartphone.png',
  price: { amount: 1899, currency_code: 'aed' },
  original_price: null,
  on_sale: false,
  discount_percent: null,
  in_stock: true,
  variant_count: 4,
  default_variant_id: null,
  category_handle: 'smartphones',
  released: '2025-06-10',
};

/** Out of stock (seed: zephyr-desk-fan); given a default variant so only the stock rule hides quick add. */
export const outOfStockCard: ProductCard = {
  id: 'prod_zephyr_desk_fan',
  handle: 'zephyr-desk-fan',
  title: 'Zephyr Quiet Desk Fan',
  subtitle: null,
  brand: 'Zephyr',
  thumbnail: null,
  price: { amount: 149, currency_code: 'aed' },
  original_price: null,
  on_sale: false,
  discount_percent: null,
  in_stock: false,
  variant_count: 1,
  default_variant_id: 'variant_zephyr_white',
  category_handle: 'small-appliances',
  released: '2024-11-20',
};
