import type { ListingParams } from '@stella-shop/contracts';
import { describe, expect, it } from 'vitest';
import {
  clearFilters,
  hasActiveFilters,
  listingHref,
  parseListingParams,
  toCatalogQuery,
  toListingQuery,
  withFilters,
  withPage,
  withSort,
} from '@/lib/search-params';

const parse = (query: string) => parseListingParams(new URLSearchParams(query));

describe('parseListingParams: sort', () => {
  it('drops an unknown sort', () => {
    expect(parse('sort=foo')).toEqual({});
  });
  it('keeps a known sort', () => {
    expect(parse('sort=price_asc')).toEqual({ sort: 'price_asc' });
  });
  it('drops the default sort', () => {
    expect(parse('sort=featured')).toEqual({});
  });
});

describe('parseListingParams: page', () => {
  it.each(['abc', '0', '-2', '1.5', '1001', '', ' ', '1e2', '0x10'])('drops page=%s', (page) => {
    expect(parseListingParams({ page })).toEqual({});
  });
  it('keeps page=2 as a number', () => {
    expect(parse('page=2')).toEqual({ page: 2 });
  });
  it('keeps page=1000', () => {
    expect(parse('page=1000')).toEqual({ page: 1000 });
  });
  it('drops the default page=1', () => {
    expect(parse('page=1')).toEqual({});
  });
});

describe('parseListingParams: price', () => {
  it('drops a negative price_min and a non-numeric price_max', () => {
    expect(parse('price_min=-5&price_max=abc')).toEqual({});
  });
  it.each(['Infinity', 'NaN', '', '  '])('drops price_min=%s', (value) => {
    expect(parseListingParams({ price_min: value })).toEqual({});
  });
  it('keeps zero and decimals', () => {
    expect(parse('price_min=0&price_max=99.5')).toEqual({ price_min: 0, price_max: 99.5 });
  });
  it('swaps price_min > price_max', () => {
    expect(parse('price_min=500&price_max=100')).toEqual({ price_min: 100, price_max: 500 });
  });
});

describe('parseListingParams: brand', () => {
  it('trims, removes empties and dedupes in first-occurrence order', () => {
    expect(parse('brand=%20Halo%20&brand=Aurora&brand=Halo&brand=&brand=%20')).toEqual({
      brand: ['Halo', 'Aurora'],
    });
  });
  it('accepts a single string from a record', () => {
    expect(parseListingParams({ brand: 'Halo' })).toEqual({ brand: ['Halo'] });
  });
  it('drops the whole brand list when more than 20 values are given', () => {
    const brands = Array.from({ length: 21 }, (_, i) => `Brand ${i}`);
    expect(parseListingParams({ brand: brands })).toEqual({});
  });
  it('keeps exactly 20 brands', () => {
    const brands = Array.from({ length: 20 }, (_, i) => `Brand ${i}`);
    expect(parseListingParams({ brand: brands })).toEqual({ brand: brands });
  });
  it('passes unknown brands through', () => {
    expect(parse('brand=Nobody%20Makes%20This')).toEqual({ brand: ['Nobody Makes This'] });
  });
});

describe('parseListingParams: q, category, collection', () => {
  it('trims q', () => {
    expect(parse('q=%20%20pan%20%20')).toEqual({ q: 'pan' });
  });
  it('drops a whitespace-only q', () => {
    expect(parseListingParams({ q: '   \t ' })).toEqual({});
  });
  it('cuts a 150-char q to 100', () => {
    const result = parseListingParams({ q: 'a'.repeat(150) });
    expect(result.q).toBe('a'.repeat(100));
  });
  it('uses the first value when a scalar arrives as an array', () => {
    expect(parseListingParams({ q: ['first', 'second'], sort: ['newest', 'price_asc'] })).toEqual({
      q: 'first',
      sort: 'newest',
    });
  });
  it('trims category and drops an empty one', () => {
    expect(parseListingParams({ category: ' electronics ' })).toEqual({ category: 'electronics' });
    expect(parseListingParams({ category: '  ' })).toEqual({});
  });
  it('drops an unknown collection', () => {
    expect(parse('collection=sale')).toEqual({});
  });
  it('keeps a known collection', () => {
    expect(parse('collection=featured')).toEqual({ collection: 'featured' });
  });
});

describe('parseListingParams: flags', () => {
  it('drops in_stock=yes', () => {
    expect(parse('in_stock=yes')).toEqual({});
  });
  it.each(['1', 'true'])('reads in_stock=%s and on_sale=%s as true', (value) => {
    expect(parseListingParams({ in_stock: value, on_sale: value })).toEqual({
      in_stock: true,
      on_sale: true,
    });
  });
  it.each(['0', 'false', ''])('omits on_sale=%s', (value) => {
    expect(parseListingParams({ on_sale: value })).toEqual({});
  });
});

describe('parseListingParams: garbage input', () => {
  const long = 'x'.repeat(100_000);
  const inputs: unknown[] = [
    {},
    { sort: [], page: [], brand: [] },
    { q: '', category: '', collection: '', brand: '', price_min: '', price_max: '', sort: '', page: '' },
    { q: long, category: long, brand: Array.from({ length: 5000 }, () => long), page: long, price_min: long },
    { q: [undefined, 'x'], page: ['2', '3'], price_max: ['1e400'] },
    { constructor: 'x', __proto__: 'y', toString: 'z', hasOwnProperty: 'q' },
    { q: 42, brand: [null, 1, {}], page: { a: 1 } },
    new URLSearchParams(
      'q=%F0%9F%8D%95&brand=&brand=&page=99999999999999999999&price_min=--1&sort=__proto__',
    ),
    new URLSearchParams(`q=${long}&in_stock=1&in_stock=0&on_sale=TRUE`),
    null,
    undefined,
    'q=pan',
  ];

  it.each(inputs.map((input, i) => [i, input] as const))('never throws on garbage input #%i', (_i, input) => {
    expect(() => parseListingParams(input as Parameters<typeof parseListingParams>[0])).not.toThrow();
    const result = parseListingParams(input as Parameters<typeof parseListingParams>[0]);
    expect(typeof result).toBe('object');
  });

  it('never throws on random strings for every key', () => {
    let seed = 7;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const keys = [
      'q',
      'category',
      'collection',
      'brand',
      'price_min',
      'price_max',
      'in_stock',
      'on_sale',
      'sort',
      'page',
    ];
    for (let run = 0; run < 500; run++) {
      const search = new URLSearchParams();
      for (const key of keys) {
        const count = Math.floor(rand() * 3);
        for (let n = 0; n < count; n++) {
          const length = Math.floor(rand() * 30);
          search.append(
            key,
            Array.from({ length }, () => String.fromCharCode(Math.floor(rand() * 0x2fff))).join(''),
          );
        }
      }
      const parsed = parseListingParams(search);
      expect(parseListingParams(new URLSearchParams(toListingQuery(parsed)))).toEqual(parsed);
    }
  });
});

describe('toListingQuery and listingHref', () => {
  it('returns an empty string when nothing is set', () => {
    expect(toListingQuery({})).toBe('');
    expect(listingHref('/c/electronics', {})).toBe('/c/electronics');
  });
  it('omits defaults', () => {
    expect(toListingQuery({ sort: 'featured', page: 1 })).toBe('');
  });
  it('uses a stable key order, repeats brand keys and writes booleans as 1', () => {
    const params: ListingParams = {
      page: 3,
      sort: 'price_desc',
      on_sale: true,
      in_stock: true,
      price_max: 500,
      price_min: 10,
      brand: ['Halo', 'Aurora Labs'],
      collection: 'new-arrivals',
      category: 'electronics',
      q: 'buds & pods',
    };
    expect(toListingQuery(params)).toBe(
      'q=buds+%26+pods&category=electronics&collection=new-arrivals&brand=Halo&brand=Aurora+Labs' +
        '&price_min=10&price_max=500&in_stock=1&on_sale=1&sort=price_desc&page=3',
    );
  });
  it('builds an href with a query', () => {
    expect(listingHref('/search', { q: 'pan', page: 2 })).toBe('/search?q=pan&page=2');
  });
  it.each([
    'q=pan&brand=Halo&brand=Aurora&price_min=10.5&price_max=0&in_stock=true&on_sale=1&sort=name_asc&page=7',
    'collection=featured&category=home&sort=newest',
    'price_min=900&price_max=100',
    'q=%E2%9C%93%20%26%3D%3F&brand=A%26B',
    '',
  ])('round-trips %s', (query) => {
    const parsed = parse(query);
    expect(parseListingParams(new URLSearchParams(toListingQuery(parsed)))).toEqual(parsed);
  });
});

describe('param helpers', () => {
  const base: ListingParams = {
    q: 'pan',
    category: 'home',
    collection: 'featured',
    brand: ['Halo'],
    price_min: 10,
    price_max: 100,
    in_stock: true,
    on_sale: true,
    sort: 'newest',
    page: 4,
  };

  it('withFilters merges the patch, drops empty keys and always drops page', () => {
    expect(withFilters(base, { brand: [], price_min: undefined, on_sale: true })).toEqual({
      q: 'pan',
      category: 'home',
      collection: 'featured',
      price_max: 100,
      in_stock: true,
      on_sale: true,
      sort: 'newest',
    });
    expect(withFilters({ page: 2 }, {})).toEqual({});
  });

  it('withSort sets sort, removes featured and always drops page', () => {
    expect(withSort({ page: 3 }, 'price_asc')).toEqual({ sort: 'price_asc' });
    expect(withSort({ sort: 'newest', page: 3 }, 'featured')).toEqual({});
  });

  it('withPage sets the page and removes page 1', () => {
    expect(withPage({ sort: 'newest' }, 5)).toEqual({ sort: 'newest', page: 5 });
    expect(withPage({ page: 5 }, 1)).toEqual({});
  });

  it('clearFilters keeps sort and q/collection/category and drops every filter and page', () => {
    expect(clearFilters(base)).toEqual({
      q: 'pan',
      category: 'home',
      collection: 'featured',
      sort: 'newest',
    });
    expect(clearFilters({ brand: ['Halo'], page: 2 })).toEqual({});
  });

  it('hasActiveFilters is true only for brand, price, in_stock or on_sale', () => {
    expect(
      hasActiveFilters({ q: 'pan', sort: 'newest', page: 2, category: 'home', collection: 'featured' }),
    ).toBe(false);
    expect(hasActiveFilters({ brand: [] })).toBe(false);
    expect(hasActiveFilters({ brand: ['Halo'] })).toBe(true);
    expect(hasActiveFilters({ price_min: 0 })).toBe(true);
    expect(hasActiveFilters({ price_max: 50 })).toBe(true);
    expect(hasActiveFilters({ in_stock: true })).toBe(true);
    expect(hasActiveFilters({ on_sale: true })).toBe(true);
  });
});

describe('toCatalogQuery', () => {
  it('always sets page_size 24 and maps every param', () => {
    expect(
      toCatalogQuery(
        {
          q: 'pan',
          collection: 'new-arrivals',
          brand: ['Halo'],
          price_min: 1,
          price_max: 2,
          in_stock: true,
          on_sale: true,
          sort: 'price_asc',
          page: 2,
        },
        {},
      ),
    ).toEqual({
      q: 'pan',
      collection: 'new-arrivals',
      brand: ['Halo'],
      price_min: 1,
      price_max: 2,
      in_stock: true,
      on_sale: true,
      sort: 'price_asc',
      page: 2,
      page_size: 24,
    });
    expect(toCatalogQuery({}, {})).toEqual({ page_size: 24 });
  });

  it('lets scope.category win over params.category', () => {
    expect(toCatalogQuery({ category: 'home' }, { category: 'electronics' })).toEqual({
      category: 'electronics',
      page_size: 24,
    });
    expect(toCatalogQuery({ category: 'home' }, {})).toEqual({ category: 'home', page_size: 24 });
  });
});
