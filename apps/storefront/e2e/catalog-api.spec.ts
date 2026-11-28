import { expect, test } from '@playwright/test';
import {
  CATALOG_PAGE_SIZES,
  CATALOG_SORTS,
  type CatalogResponse,
  type MedusaErrorBody,
  type ProductCard,
} from '@stella-shop/contracts';
import { aeRegionId, E2E_BACKEND_URL, publishableKey } from './helpers';

/**
 * E2 Catalog core acceptance on the full seed, against the built backend: GET /store/catalog/products
 * (contracts/openapi.yaml, contracts/src/catalog.ts). Counts are relative, never absolute, so the spec holds as the
 * mock catalog grows; fixture facts come from contracts/seed.md.
 */

type Params = Record<string, string | string[]>;

async function rawCatalog(params: Params, key: string | null = publishableKey()) {
  const url = new URL('/store/catalog/products', E2E_BACKEND_URL);
  for (const [name, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(name, item);
  }
  const headers: Record<string, string> = { accept: 'application/json' };
  if (key) headers['x-publishable-api-key'] = key;
  const response = await fetch(url, { headers });
  return { status: response.status, body: (await response.json()) as unknown };
}

async function catalog(params: Params = {}): Promise<CatalogResponse> {
  const { status, body } = await rawCatalog({ region_id: await aeRegionId(), ...params });
  expect(status, JSON.stringify(body).slice(0, 300)).toBe(200);
  return body as CatalogResponse;
}

async function everything(params: Params = {}): Promise<ProductCard[]> {
  const first = await catalog({ ...params, page_size: '48' });
  const cards = [...first.products];
  for (let page = 2; page <= first.total_pages; page += 1) {
    cards.push(...(await catalog({ ...params, page_size: '48', page: String(page) })).products);
  }
  return cards;
}

const handles = (cards: ProductCard[]) => cards.map((card) => card.handle);

function expectCardShape(card: ProductCard) {
  expect(Object.keys(card).sort()).toEqual(
    [
      'id',
      'handle',
      'title',
      'subtitle',
      'brand',
      'thumbnail',
      'price',
      'original_price',
      'on_sale',
      'discount_percent',
      'in_stock',
      'variant_count',
      'default_variant_id',
      'category_handle',
      'released',
    ].sort(),
  );
  expect(card.price.currency_code).toBe('aed');
  expect(card.variant_count).toBeGreaterThanOrEqual(1);
  expect(card.released).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  // Quick add only for single-variant products.
  if (card.variant_count === 1) expect(card.default_variant_id).toEqual(expect.any(String));
  else expect(card.default_variant_id).toBeNull();
  if (card.on_sale) {
    expect(card.original_price?.amount).toBeGreaterThan(card.price.amount);
    expect(card.discount_percent).toEqual(expect.any(Number));
  } else {
    expect(card.original_price).toBeNull();
    expect(card.discount_percent).toBeNull();
  }
}

test.describe('GET /store/catalog/products', () => {
  test('answers the contract shape with default page size 24 and featured order', async () => {
    const response = await catalog();
    expect(Object.keys(response).sort()).toEqual(
      ['category', 'facets', 'page', 'page_size', 'products', 'total', 'total_pages'].sort(),
    );
    expect(response.page).toBe(1);
    expect(response.page_size).toBe(24);
    expect(response.total_pages).toBe(Math.ceil(response.total / 24));
    expect(response.category).toBeNull();
    expect(response.products.length).toBe(Math.min(24, response.total));
    for (const card of response.products) expectCardShape(card);

    const multi = response.products.find((card) => card.handle === 'aurora-x5-smartphone');
    expect(multi).toMatchObject({
      brand: 'Aurora',
      variant_count: 4,
      default_variant_id: null,
      in_stock: true,
    });
  });

  test('on_sale lists Halo Buds Pro at 279.20 with original 349 and -20%', async () => {
    const cards = await everything({ on_sale: '1' });
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => card.on_sale)).toBe(true);
    expect(cards.find((card) => card.handle === 'halo-buds-pro')).toMatchObject({
      price: { amount: 279.2, currency_code: 'aed' },
      original_price: { amount: 349, currency_code: 'aed' },
      discount_percent: 20,
    });
  });

  test('in_stock hides zephyr-desk-fan, which is listed out of stock without the filter', async () => {
    const all = await everything();
    expect(all.find((card) => card.handle === 'zephyr-desk-fan')?.in_stock).toBe(false);
    const inStock = await everything({ in_stock: 'true' });
    expect(handles(inStock)).not.toContain('zephyr-desk-fan');
    expect(inStock.every((card) => card.in_stock)).toBe(true);
    expect(inStock.length).toBe(all.filter((card) => card.in_stock).length);
  });

  test('a category includes its descendants and echoes the category; facets list its children', async () => {
    const response = await catalog({ category: 'mobiles-tablets', page_size: '48' });
    expect(response.category).toMatchObject({ handle: 'mobiles-tablets', parent_handle: null });
    expect(handles(response.products)).toContain('aurora-x5-smartphone');
    expect(response.facets.categories.map((facet) => facet.value)).toContain('smartphones');
    const child = await catalog({ category: 'smartphones' });
    expect(child.category).toMatchObject({ handle: 'smartphones', parent_handle: 'mobiles-tablets' });
  });

  test('collections filter, and unknown category, collection or region answer 404', async () => {
    expect(handles(await everything({ collection: 'featured' }))).toEqual(
      expect.arrayContaining(['aurora-x5-smartphone', 'halo-buds-pro', 'dune-cast-iron-pan']),
    );
    expect(handles(await everything({ collection: 'new-arrivals' }))).toEqual(
      expect.arrayContaining(['sahara-linen-shirt', 'oud-noir-eau-de-parfum', 'marina-yoga-mat']),
    );
    const regionId = await aeRegionId();
    const notFound: Params[] = [
      { region_id: regionId, category: 'no-such-category' },
      { region_id: regionId, collection: 'no-such-collection' },
      { region_id: 'reg_does_not_exist' },
    ];
    for (const params of notFound) {
      const { status, body } = await rawCatalog(params);
      expect(status).toBe(404);
      expect((body as MedusaErrorBody).type).toBe('not_found');
    }
  });

  test('exclude_id removes exactly one product', async () => {
    const all = await everything();
    const target = all.find((card) => card.handle === 'dune-cast-iron-pan');
    expect(target).toBeDefined();
    const rest = await everything({ exclude_id: target?.id ?? '' });
    expect(rest.length).toBe(all.length - 1);
    expect(handles(rest)).not.toContain('dune-cast-iron-pan');
  });

  test('q is trimmed, case-insensitive and matches the brand', async () => {
    // "Bayt Pantry" is only the brand of date-pistachio-granola, not part of its title.
    expect(handles(await everything({ q: '  BAYT ' }))).toContain('date-pistachio-granola');
    const none = await catalog({ q: 'zzzz-no-match-zzzz' });
    expect(none).toMatchObject({ total: 0, total_pages: 0, products: [], facets: { price: null } });
  });

  test('brand filters while the brand facet ignores it; price facet ignores the price filter', async () => {
    const unfiltered = await catalog();
    const byBrand = await everything({ brand: ['Aurora', 'Zephyr'] });
    expect(new Set(byBrand.map((card) => card.brand))).toEqual(new Set(['Aurora', 'Zephyr']));
    const withBrand = await catalog({ brand: ['Aurora', 'Zephyr'] });
    expect(withBrand.facets.brands).toEqual(unfiltered.facets.brands);
    const labels = unfiltered.facets.brands.map((facet) => facet.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));

    const priced = await catalog({ price_min: '100', price_max: '300', page_size: '48' });
    expect(priced.facets.price).toEqual(unfiltered.facets.price);
    for (const card of priced.products) {
      expect(card.price.amount).toBeGreaterThanOrEqual(100);
      expect(card.price.amount).toBeLessThanOrEqual(300);
    }
  });

  test('categories facet counts apply every filter', async () => {
    const sale = await catalog({ on_sale: '1' });
    const total = sale.facets.categories.reduce((sum, facet) => sum + facet.count, 0);
    expect(total).toBe(sale.total);
    expect(sale.facets.categories.every((facet) => facet.count > 0)).toBe(true);
  });

  test('every sort orders the whole result as documented', async () => {
    expect(CATALOG_SORTS).toEqual(['featured', 'newest', 'price_asc', 'price_desc', 'name_asc']);
    const prices = (cards: ProductCard[]) => cards.map((card) => card.price.amount);

    const asc = prices(await everything({ sort: 'price_asc' }));
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const desc = prices(await everything({ sort: 'price_desc' }));
    expect(desc).toEqual([...desc].sort((a, b) => b - a));

    const newest = (await everything({ sort: 'newest' })).map((card) => card.released);
    expect(newest).toEqual([...newest].sort().reverse());

    const names = (await everything({ sort: 'name_asc' })).map((card) => card.title.toLowerCase());
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));

    expect(handles(await everything({ sort: 'featured' }))).toEqual(handles(await everything()));
  });

  test('pagination: allowed page sizes and an empty page beyond the last', async () => {
    expect(CATALOG_PAGE_SIZES).toEqual([12, 24, 48]);
    const first = await catalog({ page_size: '12' });
    expect(first.page_size).toBe(12);
    expect(first.products.length).toBe(Math.min(12, first.total));
    const beyond = await catalog({ page: String(first.total_pages + 1), page_size: '12' });
    expect(beyond).toMatchObject({ products: [], total: first.total, total_pages: first.total_pages });
  });

  test('invalid queries answer 400 invalid_data, and a missing publishable key is rejected', async () => {
    const regionId = await aeRegionId();
    const invalid: Params[] = [
      {},
      { region_id: regionId, q: '   ' },
      { region_id: regionId, q: 'a'.repeat(101) },
      { region_id: regionId, sort: 'cheapest' },
      { region_id: regionId, page_size: '10' },
      { region_id: regionId, page: '0' },
      { region_id: regionId, page: '1001' },
      { region_id: regionId, price_min: '-1' },
      { region_id: regionId, price_min: '500', price_max: '100' },
      { region_id: regionId, in_stock: 'yes' },
      { region_id: regionId, brand: Array.from({ length: 21 }, (_, index) => `Brand ${index}`) },
    ];
    for (const params of invalid) {
      const { status, body } = await rawCatalog(params);
      expect(status, JSON.stringify(params).slice(0, 120)).toBe(400);
      expect((body as MedusaErrorBody).type).toBe('invalid_data');
    }
    const { status } = await rawCatalog({ region_id: regionId }, null);
    expect(status).toBe(400);
  });
});
