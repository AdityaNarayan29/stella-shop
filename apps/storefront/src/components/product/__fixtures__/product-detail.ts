import type { Money, ProductDetail, ProductVariant } from '@stella-shop/contracts';

/** ProductDetail view models for the contracts/seed.md fixtures, as the products mapper would return them. */

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });
const IMAGE_BASE = 'http://localhost:9000/static';

function variant(
  id: string,
  title: string,
  options: Record<string, string>,
  price: number,
  maxQuantity: number,
  sale?: { original: number; percent: number },
): ProductVariant {
  return {
    id,
    title,
    sku: null,
    options,
    price: aed(price),
    original_price: sale ? aed(sale.original) : null,
    on_sale: sale !== undefined,
    discount_percent: sale ? sale.percent : null,
    in_stock: maxQuantity > 0,
    max_quantity: maxQuantity,
  };
}

export const aurora: ProductDetail = {
  id: 'prod_aurora',
  handle: 'aurora-x5-smartphone',
  title: 'Aurora X5 Smartphone',
  subtitle: null,
  brand: 'Aurora',
  description: 'A bright display and a long-lasting battery.\n\nTwo storage sizes, two finishes.',
  images: [
    {
      id: 'img_aurora_1',
      url: `${IMAGE_BASE}/aurora-x5-smartphone-1.svg`,
      alt: 'Aurora X5 Smartphone, Midnight',
    },
    {
      id: 'img_aurora_2',
      url: `${IMAGE_BASE}/aurora-x5-smartphone-2.svg`,
      alt: 'Aurora X5 Smartphone, Sand',
    },
    {
      id: 'img_aurora_3',
      url: `${IMAGE_BASE}/aurora-x5-smartphone-3.svg`,
      alt: 'Aurora X5 Smartphone, detail',
    },
  ],
  thumbnail: `${IMAGE_BASE}/aurora-x5-smartphone-1.svg`,
  options: [
    { id: 'opt_storage', title: 'Storage', values: ['128 GB', '256 GB'] },
    { id: 'opt_colour', title: 'Colour', values: ['Midnight', 'Sand'] },
  ],
  variants: [
    variant(
      'variant_aurora_128_midnight',
      '128 GB / Midnight',
      { Storage: '128 GB', Colour: 'Midnight' },
      1899,
      10,
    ),
    variant('variant_aurora_128_sand', '128 GB / Sand', { Storage: '128 GB', Colour: 'Sand' }, 1899, 10),
    variant(
      'variant_aurora_256_midnight',
      '256 GB / Midnight',
      { Storage: '256 GB', Colour: 'Midnight' },
      2199,
      5,
    ),
    variant('variant_aurora_256_sand', '256 GB / Sand', { Storage: '256 GB', Colour: 'Sand' }, 2199, 0),
  ],
  default_variant_id: 'variant_aurora_128_midnight',
  specs: [
    { label: 'Display', value: '6.4-inch OLED' },
    { label: 'Battery', value: '4,800 mAh' },
    { label: 'Weight', value: '182 g' },
  ],
  category: { handle: 'smartphones', name: 'Smartphones' },
  breadcrumbs: [
    { label: 'Home', href: '/' },
    { label: 'Mobiles & tablets', href: '/c/mobiles-tablets' },
    { label: 'Smartphones', href: '/c/smartphones' },
  ],
  in_stock: true,
  price_from: aed(1899),
};

export const haloBudsPro: ProductDetail = {
  id: 'prod_halo',
  handle: 'halo-buds-pro',
  title: 'Halo Buds Pro',
  subtitle: null,
  brand: 'Halo Audio',
  description: 'Wireless earbuds with active noise cancelling.',
  images: [
    { id: 'img_halo_1', url: `${IMAGE_BASE}/halo-buds-pro-1.svg`, alt: 'Halo Buds Pro' },
    { id: 'img_halo_2', url: `${IMAGE_BASE}/halo-buds-pro-2.svg`, alt: 'Halo Buds Pro in the case' },
  ],
  thumbnail: `${IMAGE_BASE}/halo-buds-pro-1.svg`,
  options: [],
  variants: [variant('variant_halo', 'Default', {}, 279.2, 10, { original: 349, percent: 20 })],
  default_variant_id: 'variant_halo',
  specs: [],
  category: { handle: 'audio', name: 'Audio' },
  breadcrumbs: [
    { label: 'Home', href: '/' },
    { label: 'Electronics', href: '/c/electronics' },
    { label: 'Audio', href: '/c/audio' },
  ],
  in_stock: true,
  price_from: aed(279.2),
};

export const zephyrDeskFan: ProductDetail = {
  id: 'prod_zephyr',
  handle: 'zephyr-desk-fan',
  title: 'Zephyr Quiet Desk Fan',
  subtitle: null,
  brand: 'Zephyr',
  description: 'A quiet three-speed desk fan.',
  images: [
    { id: 'img_zephyr_1', url: `${IMAGE_BASE}/zephyr-desk-fan-1.svg`, alt: 'Zephyr Quiet Desk Fan, White' },
    { id: 'img_zephyr_2', url: `${IMAGE_BASE}/zephyr-desk-fan-2.svg`, alt: 'Zephyr Quiet Desk Fan, Black' },
  ],
  thumbnail: `${IMAGE_BASE}/zephyr-desk-fan-1.svg`,
  options: [{ id: 'opt_zephyr_colour', title: 'Colour', values: ['White', 'Black'] }],
  variants: [
    variant('variant_zephyr_white', 'White', { Colour: 'White' }, 149, 0),
    variant('variant_zephyr_black', 'Black', { Colour: 'Black' }, 149, 0),
  ],
  default_variant_id: 'variant_zephyr_white',
  specs: [{ label: 'Speeds', value: '3' }],
  category: { handle: 'small-appliances', name: 'Small appliances' },
  breadcrumbs: [
    { label: 'Home', href: '/' },
    { label: 'Home & kitchen', href: '/c/home-kitchen' },
    { label: 'Small appliances', href: '/c/small-appliances' },
  ],
  in_stock: false,
  price_from: aed(149),
};

/** Test helper: the fixture variant with this title; throws so tests fail loudly on a typo. */
export function variantTitled(product: ProductDetail, title: string): ProductVariant {
  const found = product.variants.find((candidate) => candidate.title === title);
  if (!found) throw new Error(`No variant "${title}" on ${product.handle}`);
  return found;
}
