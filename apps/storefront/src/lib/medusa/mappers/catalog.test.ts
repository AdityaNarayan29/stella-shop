import type { CatalogResponse } from '@stella-shop/contracts';
import { describe, expect, it } from 'vitest';
import emptyFixture from './__fixtures__/catalog-empty.json';
import productsFixture from './__fixtures__/catalog-products.json';
import { isNotFoundError, toCatalogResponse, toCatalogSearchParams, toProductCard } from './catalog';

const expected: CatalogResponse = {
  products: [
    {
      id: 'prod_01JD7XHALOBUDSPRO0000000AB',
      handle: 'halo-buds-pro',
      title: 'Halo Buds Pro',
      subtitle: 'Wireless noise-cancelling earbuds',
      brand: 'Halo Audio',
      thumbnail: 'http://localhost:9000/static/halo-buds-pro-1.svg',
      price: { amount: 279.2, currency_code: 'aed' },
      original_price: { amount: 349, currency_code: 'aed' },
      on_sale: true,
      discount_percent: 20,
      in_stock: true,
      variant_count: 1,
      default_variant_id: 'variant_01JD7XHALOBUDSPRO000000AB',
      category_handle: 'audio',
      released: '2026-06-12',
    },
    {
      id: 'prod_01JD7XPULSEFITWATCH0000AB',
      handle: 'pulsewear-fit-watch',
      title: 'Pulsewear Fit Watch',
      subtitle: null,
      brand: 'Pulsewear',
      thumbnail: 'http://localhost:9000/static/pulsewear-fit-watch-1.svg',
      price: { amount: 799, currency_code: 'aed' },
      original_price: null,
      on_sale: false,
      discount_percent: null,
      in_stock: true,
      variant_count: 3,
      default_variant_id: null,
      category_handle: 'wearables',
      released: '2026-06-04',
    },
  ],
  page: 1,
  page_size: 24,
  total: 2,
  total_pages: 1,
  facets: {
    brands: [
      { value: 'Halo Audio', label: 'Halo Audio', count: 1 },
      { value: 'Pulsewear', label: 'Pulsewear', count: 1 },
    ],
    price: { min: 279.2, max: 799 },
    categories: [
      { value: 'audio', label: 'Audio', count: 1 },
      { value: 'wearables', label: 'Wearables', count: 1 },
    ],
  },
  category: {
    id: 'pcat_electronics',
    handle: 'electronics',
    name: 'Electronics & Audio',
    parent_handle: null,
  },
};

describe('toCatalogSearchParams', () => {
  it('omits undefined and false, sends true as "1", keeps brand as an array and numbers as strings', () => {
    expect(
      toCatalogSearchParams({
        region_id: 'r',
        brand: ['A', 'B'],
        in_stock: true,
        on_sale: false,
        price_min: 0,
        price_max: undefined,
      }),
    ).toEqual({ region_id: 'r', brand: ['A', 'B'], in_stock: '1', price_min: '0' });
  });

  it('passes q, sort and paging through', () => {
    expect(
      toCatalogSearchParams({ region_id: 'r', q: 'halo buds', sort: 'price_asc', page: 2, page_size: 48 }),
    ).toEqual({ region_id: 'r', q: 'halo buds', sort: 'price_asc', page: '2', page_size: '48' });
  });
});

describe('toCatalogResponse', () => {
  it('maps the category fixture into the view model', () => {
    expect(toCatalogResponse(productsFixture)).toEqual(expected);
  });

  it('drops unknown keys on products and the body', () => {
    const [first] = productsFixture.products;
    const raw = {
      ...productsFixture,
      debug: { took_ms: 4 },
      products: [{ ...first, sort_rank: 3, variants: [] }],
    };
    const mapped = toCatalogResponse(raw);
    expect(mapped.products[0]).toEqual(expected.products[0]);
    expect(Object.keys(mapped).sort()).toEqual(
      ['category', 'facets', 'page', 'page_size', 'products', 'total', 'total_pages'].sort(),
    );
  });

  it('maps the empty fixture with a null price facet', () => {
    expect(toCatalogResponse(emptyFixture)).toEqual({
      products: [],
      page: 1,
      page_size: 24,
      total: 0,
      total_pages: 0,
      facets: { brands: [], price: null, categories: [] },
      category: null,
    });
  });

  it('defaults missing facets and category', () => {
    const { facets: _facets, category: _category, ...rest } = productsFixture;
    const mapped = toCatalogResponse(rest);
    expect(mapped.facets).toEqual({ brands: [], price: null, categories: [] });
    expect(mapped.category).toBeNull();
  });
});

describe('toProductCard', () => {
  it('always uses AED', () => {
    const [first] = productsFixture.products;
    const card = toProductCard({ ...first, price: { amount: 10, currency_code: 'usd' } });
    expect(card.price).toEqual({ amount: 10, currency_code: 'aed' });
  });
});

describe('isNotFoundError', () => {
  it('is true only for status 404', () => {
    expect(isNotFoundError({ status: 404, message: 'Not found' })).toBe(true);
    expect(isNotFoundError({ status: 500 })).toBe(false);
    expect(isNotFoundError(new Error('boom'))).toBe(false);
    expect(isNotFoundError(null)).toBe(false);
  });
});
