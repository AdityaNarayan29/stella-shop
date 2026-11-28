import { describe, expect, it } from 'vitest';
import auroraFixture from './__fixtures__/store-product-aurora-x5-smartphone.json';
import categoriesFixture from './__fixtures__/store-product-categories.json';
import haloFixture from './__fixtures__/store-product-halo-buds-pro.json';
import zephyrFixture from './__fixtures__/store-product-zephyr-desk-fan.json';
import { type MedusaCategory, toCategoryTree } from './category';
import { PRODUCT_FIELDS, toProductDetail } from './product';

const tree = toCategoryTree(categoriesFixture.product_categories as MedusaCategory[]);

function detail(fixture: unknown) {
  const product = toProductDetail(fixture, tree);
  if (!product) throw new Error('expected a product');
  return product;
}

function variantByTitle(product: ReturnType<typeof detail>, title: string) {
  const variant = product.variants.find((candidate) => candidate.title === title);
  if (!variant) throw new Error(`no variant ${title}`);
  return variant;
}

/** A deep copy of a fixture so a test can change it without touching the others. */
function copy<T>(fixture: T): T {
  return structuredClone(fixture);
}

describe('PRODUCT_FIELDS', () => {
  it('requests prices, stock, options, images and categories', () => {
    const fields = PRODUCT_FIELDS.split(',');
    for (const field of [
      '*variants.calculated_price',
      '+variants.inventory_quantity',
      'variants.manage_inventory',
      '*variants.options',
      '*options',
      '*options.values',
      '*images',
      '*categories',
      '*categories.parent_category',
      'metadata',
      'thumbnail',
    ]) {
      expect(fields).toContain(field);
    }
  });
});

describe('toProductDetail: aurora-x5-smartphone (multi-option, one OOS combination)', () => {
  const product = detail(auroraFixture);
  const [raw] = auroraFixture.products;

  it('orders options and values by first appearance across variants in seed order', () => {
    expect(product.options.map(({ title, values }) => ({ title, values }))).toEqual([
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Midnight', 'Sand'] },
    ]);
    expect(product.options.every((option) => option.id.startsWith('opt_'))).toBe(true);
  });

  it('keeps 4 variants in seed order with option maps', () => {
    expect(product.variants.map((variant) => variant.title)).toEqual([
      '128 GB / Midnight',
      '128 GB / Sand',
      '256 GB / Midnight',
      '256 GB / Sand',
    ]);
    expect(variantByTitle(product, '256 GB / Sand').options).toEqual({ Storage: '256 GB', Colour: 'Sand' });
    expect(variantByTitle(product, '128 GB / Midnight').sku).toBe('AUR-X5-128-MID');
  });

  it('caps max_quantity by stock and 10, and marks the OOS combination', () => {
    expect(variantByTitle(product, '256 GB / Sand')).toMatchObject({ in_stock: false, max_quantity: 0 });
    expect(variantByTitle(product, '256 GB / Midnight')).toMatchObject({ in_stock: true, max_quantity: 5 });
    expect(variantByTitle(product, '128 GB / Midnight')).toMatchObject({ in_stock: true, max_quantity: 10 });
  });

  it('defaults to the first in-stock variant and prices from the lowest variant', () => {
    expect(product.default_variant_id).toBe(variantByTitle(product, '128 GB / Midnight').id);
    expect(product.price_from).toEqual({ amount: 1899, currency_code: 'aed' });
    expect(variantByTitle(product, '256 GB / Midnight').price).toEqual({
      amount: 2199,
      currency_code: 'aed',
    });
    expect(product.in_stock).toBe(true);
  });

  it('builds Home / Mobiles & Tablets / Smartphones breadcrumbs with /c/ hrefs', () => {
    expect(product.category).toEqual({ handle: 'smartphones', name: 'Smartphones' });
    expect(product.breadcrumbs).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Mobiles & Tablets', href: '/c/mobiles-tablets' },
      { label: 'Smartphones', href: '/c/smartphones' },
    ]);
  });

  it('maps brand, specs, description and ranked images with alt text', () => {
    expect(product).toMatchObject({
      id: raw?.id,
      handle: 'aurora-x5-smartphone',
      title: 'Aurora X5 Smartphone',
      subtitle: null,
      brand: 'Aurora',
      thumbnail: raw?.thumbnail,
    });
    expect(product.description).toBe(raw?.description);
    expect(product.specs).toEqual(raw?.metadata.specs);
    expect(product.images.map((image) => image.alt)).toEqual([
      'Aurora X5 Smartphone',
      'Aurora X5 Smartphone, image 2',
      'Aurora X5 Smartphone, image 3',
      'Aurora X5 Smartphone, image 4',
    ]);
    expect(product.images[0]?.url).toMatch(/aurora-x5-smartphone-1\.svg$/);
  });

  it('sorts variants by variant_rank and images by rank, whatever the response order', () => {
    const shuffled = copy(auroraFixture);
    const [p] = shuffled.products;
    if (!p) throw new Error('fixture');
    p.variants.reverse();
    p.variants.forEach((variant, index) => {
      variant.variant_rank = p.variants.length - 1 - index;
    });
    p.images.reverse();
    const mapped = detail(shuffled);
    expect(mapped.variants.map((variant) => variant.title)).toEqual(product.variants.map((v) => v.title));
    expect(mapped.images.map((image) => image.url)).toEqual(product.images.map((image) => image.url));
  });

  it('falls back to Home / Category without a category tree', () => {
    expect(toProductDetail(auroraFixture)?.breadcrumbs).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Smartphones', href: '/c/smartphones' },
    ]);
  });

  it('drops invalid spec entries and treats unmanaged stock as 10', () => {
    const changed = copy(auroraFixture);
    const [p] = changed.products;
    if (!p) throw new Error('fixture');
    (p.metadata as Record<string, unknown>).specs = [
      { label: 'Display', value: 'OLED' },
      { label: 'x' },
      'bad',
    ];
    const [oos] = p.variants.slice(-1);
    if (!oos) throw new Error('fixture');
    oos.manage_inventory = false;
    const mapped = detail(changed);
    expect(mapped.specs).toEqual([{ label: 'Display', value: 'OLED' }]);
    expect(variantByTitle(mapped, '256 GB / Sand')).toMatchObject({ in_stock: true, max_quantity: 10 });
  });

  it('uses the thumbnail as the only image when there are no images', () => {
    const changed = copy(auroraFixture);
    const [p] = changed.products;
    if (!p) throw new Error('fixture');
    p.images = [];
    expect(detail(changed).images).toEqual([
      { id: 'thumbnail', url: p.thumbnail, alt: 'Aurora X5 Smartphone' },
    ]);
  });
});

describe('toProductDetail: halo-buds-pro (single variant on sale)', () => {
  const product = detail(haloFixture);

  it('maps the sale price with the backend rule and no options', () => {
    expect(product.options).toEqual([]);
    expect(product.variants).toHaveLength(1);
    expect(product.variants[0]).toMatchObject({
      on_sale: true,
      price: { amount: 279.2, currency_code: 'aed' },
      original_price: { amount: 349, currency_code: 'aed' },
      discount_percent: 20,
      options: {},
      in_stock: true,
      max_quantity: 10,
    });
    expect(product.price_from).toEqual({ amount: 279.2, currency_code: 'aed' });
    expect(product.brand).toBe('Halo Audio');
  });

  it('resolves the parent category from the tree', () => {
    expect(product.breadcrumbs.map((crumb) => crumb.label)).toEqual([
      'Home',
      'Electronics & Audio',
      'Headphones & Speakers',
    ]);
    expect(product.category?.handle).toBe('audio');
  });
});

describe('toProductDetail: zephyr-desk-fan (all variants out of stock)', () => {
  const product = detail(zephyrFixture);

  it('is out of stock with every max_quantity 0 and defaults to the first variant', () => {
    expect(product.in_stock).toBe(false);
    expect(product.variants.length).toBeGreaterThan(1);
    expect(product.variants.every((variant) => variant.max_quantity === 0 && !variant.in_stock)).toBe(true);
    expect(product.default_variant_id).toBe(product.variants[0]?.id);
    expect(product.options).toEqual([
      { id: expect.any(String), title: 'Colour', values: ['White', 'Black'] },
    ]);
  });
});

describe('toProductDetail: empty and malformed responses', () => {
  it('returns null for an empty products array', () => {
    expect(toProductDetail({ products: [], count: 0, offset: 0, limit: 1 })).toBeNull();
  });

  it('returns null for a body without products', () => {
    expect(toProductDetail(null)).toBeNull();
    expect(toProductDetail({})).toBeNull();
  });
});
