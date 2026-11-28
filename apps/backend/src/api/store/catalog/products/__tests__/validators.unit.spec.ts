import { StoreCatalogProductsQuery } from '../validators';

const base = { region_id: 'reg_1' };

function parse(input: Record<string, unknown>) {
  return StoreCatalogProductsQuery.safeParse(input);
}

function parseOk(input: Record<string, unknown>) {
  const result = parse(input);
  if (!result.success) {
    throw new Error(`expected success, got ${result.error.message}`);
  }
  return result.data;
}

describe('StoreCatalogProductsQuery', () => {
  it('applies defaults and sets no other keys', () => {
    const data = parseOk(base);
    expect(data).toStrictEqual({ region_id: 'reg_1', sort: 'featured', page: 1, page_size: 24 });
    expect(Object.keys(data).sort()).toEqual(['page', 'page_size', 'region_id', 'sort']);
  });

  it('requires a non-empty region_id', () => {
    expect(parse({}).success).toBe(false);
    expect(parse({ region_id: '' }).success).toBe(false);
  });

  it('rejects unknown keys', () => {
    expect(parse({ ...base, colour: 'red' }).success).toBe(false);
  });

  describe('q', () => {
    it('trims the search text', () => {
      expect(parseOk({ ...base, q: '  aurora  ' }).q).toBe('aurora');
    });

    it('rejects text that is empty after trim', () => {
      expect(parse({ ...base, q: '   ' }).success).toBe(false);
    });

    it('accepts 100 chars and rejects 101', () => {
      expect(parseOk({ ...base, q: 'a'.repeat(100) }).q).toHaveLength(100);
      expect(parse({ ...base, q: 'a'.repeat(101) }).success).toBe(false);
    });
  });

  describe('brand', () => {
    it('wraps a single brand in an array', () => {
      expect(parseOk({ ...base, brand: 'Aurora' }).brand).toEqual(['Aurora']);
    });

    it('keeps an array of brands', () => {
      expect(parseOk({ ...base, brand: ['A', 'B'] }).brand).toEqual(['A', 'B']);
    });

    it('accepts 20 brands and rejects 21', () => {
      const brands = (n: number) => Array.from({ length: n }, (_, i) => `Brand ${i}`);
      expect(parseOk({ ...base, brand: brands(20) }).brand).toHaveLength(20);
      expect(parse({ ...base, brand: brands(21) }).success).toBe(false);
    });
  });

  describe('price_min / price_max', () => {
    it('coerces string bounds to numbers', () => {
      const data = parseOk({ ...base, price_min: '50', price_max: '100' });
      expect(data.price_min).toBe(50);
      expect(data.price_max).toBe(100);
    });

    it('accepts equal bounds and a single bound', () => {
      expect(parseOk({ ...base, price_min: '50', price_max: '50' }).price_max).toBe(50);
      expect(parseOk({ ...base, price_max: '0' }).price_max).toBe(0);
      expect(parseOk({ ...base, price_min: '279.2' }).price_min).toBe(279.2);
    });

    it('rejects price_max below price_min', () => {
      expect(parse({ ...base, price_min: '100', price_max: '50' }).success).toBe(false);
    });

    it.each(['-1', 'abc', '', 'Infinity'])('rejects %p', (value) => {
      expect(parse({ ...base, price_min: value }).success).toBe(false);
      expect(parse({ ...base, price_max: value }).success).toBe(false);
    });
  });

  describe.each(['in_stock', 'on_sale'])('%s', (key) => {
    it.each([
      ['1', true],
      ['true', true],
      ['0', false],
      ['false', false],
    ])('parses %p as %p', (value, expected) => {
      expect(parseOk({ ...base, [key]: value })[key as 'in_stock' | 'on_sale']).toBe(expected);
    });

    it.each(['yes', '', 'TRUE'])('rejects %p', (value) => {
      expect(parse({ ...base, [key]: value }).success).toBe(false);
    });
  });

  describe('sort', () => {
    it.each(['featured', 'newest', 'price_asc', 'price_desc', 'name_asc'])('accepts %p', (sort) => {
      expect(parseOk({ ...base, sort }).sort).toBe(sort);
    });

    it('rejects an unknown sort', () => {
      expect(parse({ ...base, sort: 'cheapest' }).success).toBe(false);
    });
  });

  describe('page', () => {
    it('coerces a page number', () => {
      expect(parseOk({ ...base, page: '2' }).page).toBe(2);
      expect(parseOk({ ...base, page: '1000' }).page).toBe(1000);
    });

    it.each(['0', '1001', '1.5', 'abc', ''])('rejects %p', (page) => {
      expect(parse({ ...base, page }).success).toBe(false);
    });
  });

  describe('page_size', () => {
    it.each([
      ['12', 12],
      ['24', 24],
      ['48', 48],
    ])('accepts %p', (pageSize, expected) => {
      expect(parseOk({ ...base, page_size: pageSize }).page_size).toBe(expected);
    });

    it.each(['30', '0', 'abc'])('rejects %p', (pageSize) => {
      expect(parse({ ...base, page_size: pageSize }).success).toBe(false);
    });
  });

  describe('handles', () => {
    it('accepts unknown handles (the route answers 404)', () => {
      const data = parseOk({
        ...base,
        category: 'no-such-handle',
        collection: 'no-such-collection',
        exclude_id: 'prod_1',
      });
      expect(data.category).toBe('no-such-handle');
      expect(data.collection).toBe('no-such-collection');
      expect(data.exclude_id).toBe('prod_1');
    });

    it.each(['category', 'collection', 'exclude_id'])('rejects an empty %s', (key) => {
      expect(parse({ ...base, [key]: '' }).success).toBe(false);
    });
  });
});
