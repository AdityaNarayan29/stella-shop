import { LEAF_CATEGORIES } from '../categories';
import { COLLECTIONS, collectionMembers } from '../collections';
import { FIXTURES } from '../fixtures';
import { catalogForMode, productMetadata } from '../index';
import { salePrice, weekendDeals } from '../price-lists';

const { FIXTURE_HANDLES } = require('@stella-shop/contracts') as { FIXTURE_HANDLES: readonly string[] };

interface Row {
  title: string;
  brand: string;
  category: string;
  options: Array<[string, string[]]>;
  /** [option values joined with "/", price, stock] */
  variants: Array<[string, number, number]>;
  collections: string[];
  sale?: number;
}

// The fixture table from contracts/seed.md.
const SEED_MD_FIXTURES: Record<string, Row> = {
  'aurora-x5-smartphone': {
    title: 'Aurora X5 Smartphone',
    brand: 'Aurora',
    category: 'smartphones',
    options: [
      ['Storage', ['128 GB', '256 GB']],
      ['Colour', ['Midnight', 'Sand']],
    ],
    variants: [
      ['128 GB/Midnight', 1899, 20],
      ['128 GB/Sand', 1899, 20],
      ['256 GB/Midnight', 2199, 5],
      ['256 GB/Sand', 2199, 0],
    ],
    collections: ['featured'],
  },
  'halo-buds-pro': {
    title: 'Halo Buds Pro',
    brand: 'Halo Audio',
    category: 'audio',
    options: [],
    variants: [['', 349, 40]],
    collections: ['featured'],
    sale: 20,
  },
  'sahara-linen-shirt': {
    title: 'Sahara Linen Shirt',
    brand: 'Sahara Thread',
    category: 'men',
    options: [
      ['Size', ['S', 'M', 'L', 'XL']],
      ['Colour', ['White', 'Olive']],
    ],
    variants: ['S', 'M', 'L', 'XL'].flatMap((s) =>
      ['White', 'Olive'].map((c): [string, number, number] => [`${s}/${c}`, 129, 10]),
    ),
    collections: ['new-arrivals'],
  },
  'dune-cast-iron-pan': {
    title: 'Dune Cast Iron Pan 28 cm',
    brand: 'Dune & Co',
    category: 'cookware',
    options: [],
    variants: [['', 189, 25]],
    collections: ['featured'],
  },
  'oud-noir-eau-de-parfum': {
    title: 'Oud Noir Eau de Parfum',
    brand: 'Oud Noir',
    category: 'fragrance',
    options: [['Volume', ['50 ml', '100 ml']]],
    variants: [
      ['50 ml', 245, 30],
      ['100 ml', 395, 12],
    ],
    collections: ['new-arrivals'],
    sale: 15,
  },
  'little-falcon-building-set': {
    title: 'Little Falcon Building Set',
    brand: 'Little Falcon',
    category: 'toys',
    options: [],
    variants: [['', 159, 18]],
    collections: [],
  },
  'marina-yoga-mat': {
    title: 'Marina Yoga Mat',
    brand: 'Marina Active',
    category: 'fitness',
    options: [['Colour', ['Sea Blue', 'Sand', 'Charcoal']]],
    variants: [
      ['Sea Blue', 99, 3],
      ['Sand', 99, 8],
      ['Charcoal', 99, 8],
    ],
    collections: ['new-arrivals'],
  },
  'date-pistachio-granola': {
    title: 'Date & Pistachio Granola 500 g',
    brand: 'Bayt Pantry',
    category: 'pantry',
    options: [],
    variants: [['', 32, 100]],
    collections: [],
  },
  'zephyr-desk-fan': {
    title: 'Zephyr Quiet Desk Fan',
    brand: 'Zephyr',
    category: 'small-appliances',
    options: [['Colour', ['White', 'Black']]],
    variants: [
      ['White', 149, 0],
      ['Black', 149, 0],
    ],
    collections: [],
  },
  'karak-co-chai-blend': {
    title: 'Karak Chai Blend 250 g',
    brand: 'Karak Co.',
    category: 'beverages',
    options: [],
    variants: [['', 29, 50]],
    collections: [],
  },
};

describe('fixture products', () => {
  it('are exactly the contract FIXTURE_HANDLES, in order', () => {
    expect(FIXTURES.map((p) => p.handle)).toEqual([...FIXTURE_HANDLES]);
    expect(FIXTURES.map((p) => p.handle)).toContain('karak-co-chai-blend');
  });

  it.each(Object.entries(SEED_MD_FIXTURES))('%s equals the seed.md table', (handle, row) => {
    const p = FIXTURES.find((f) => f.handle === handle);
    expect(p).toBeDefined();
    if (!p) return;
    expect({ title: p.title, brand: p.brand, category: p.category }).toEqual({
      title: row.title,
      brand: row.brand,
      category: row.category,
    });
    expect(p.options.map((o) => [o.title, o.values])).toEqual(row.options);
    const variants = p.variants.map((v) => [
      p.options.map((o) => v.options[o.title]).join('/'),
      v.price,
      v.stock,
    ]);
    expect(variants).toEqual(row.variants);
    for (const v of p.variants) {
      expect(Object.keys(v.options).sort()).toEqual(p.options.map((o) => o.title).sort());
    }
    expect(p.collections ?? []).toEqual(row.collections);
    expect(p.sale_percent).toBe(row.sale);
  });

  it('keeps the stock edge cases E2E relies on', () => {
    const stockOf = (handle: string, values: string[]) =>
      FIXTURES.find((p) => p.handle === handle)?.variants.find((v) =>
        values.every((value) => Object.values(v.options).includes(value)),
      )?.stock;
    expect(stockOf('aurora-x5-smartphone', ['256 GB', 'Sand'])).toBe(0);
    expect(stockOf('aurora-x5-smartphone', ['256 GB', 'Midnight'])).toBe(5);
    expect(FIXTURES.find((p) => p.handle === 'zephyr-desk-fan')?.variants.map((v) => v.stock)).toEqual([
      0, 0,
    ]);
  });

  it('attaches every fixture to a leaf category', () => {
    const leaves = new Set(LEAF_CATEGORIES.map((c) => c.handle));
    for (const p of FIXTURES) {
      expect(leaves.has(p.category)).toBe(true);
    }
  });

  it('has unique SKUs, unique sort ranks, specs, 2–4 images and a 2–3 paragraph description', () => {
    const skus = FIXTURES.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
    expect(new Set(FIXTURES.map((p) => p.sort_rank)).size).toBe(FIXTURES.length);
    for (const p of FIXTURES) {
      expect(p.specs.length).toBeGreaterThanOrEqual(3);
      expect(p.specs.length).toBeLessThanOrEqual(6);
      expect(p.image_count).toBeGreaterThanOrEqual(2);
      expect(p.image_count).toBeLessThanOrEqual(4);
      const paragraphs = p.description.split('\n\n');
      expect(paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(paragraphs.length).toBeLessThanOrEqual(3);
    }
  });

  it('has unique released dates in 2026-06', () => {
    const dates = FIXTURES.map((p) => p.released);
    expect(new Set(dates).size).toBe(dates.length);
    for (const d of dates) {
      expect(d).toMatch(/^2026-06-(0[1-9]|[12]\d|30)$/);
    }
  });

  it('builds metadata with seed_key = handle and released', () => {
    const p = FIXTURES[0];
    if (!p) throw new Error('no fixtures');
    expect(productMetadata(p)).toEqual({
      seed_key: 'aurora-x5-smartphone',
      brand: 'Aurora',
      released: '2026-06-03',
      specs: p.specs,
    });
  });
});

describe('collections', () => {
  it('are featured and new-arrivals with the fixture members', () => {
    expect(COLLECTIONS).toEqual([
      { handle: 'featured', title: 'Featured' },
      { handle: 'new-arrivals', title: 'New arrivals' },
    ]);
    expect(collectionMembers(FIXTURES, 'featured')).toEqual([
      'aurora-x5-smartphone',
      'halo-buds-pro',
      'dune-cast-iron-pan',
    ]);
    expect(collectionMembers(FIXTURES, 'new-arrivals')).toEqual([
      'sahara-linen-shirt',
      'oud-noir-eau-de-parfum',
      'marina-yoga-mat',
    ]);
  });
});

describe('Weekend deals price list', () => {
  it('is a sale list with the fixture discounts', () => {
    const list = weekendDeals(FIXTURES);
    expect({ title: list.title, type: list.type, status: list.status }).toEqual({
      title: 'Weekend deals',
      type: 'sale',
      status: 'active',
    });
    expect(list.prices).toEqual([
      { handle: 'halo-buds-pro', sku: 'HALO-BUDS-PRO', percent: 20, original: 349, amount: 279.2 },
      {
        handle: 'oud-noir-eau-de-parfum',
        sku: 'OUD-NOIR-EDP-50',
        percent: 15,
        original: 245,
        amount: 208.25,
      },
      {
        handle: 'oud-noir-eau-de-parfum',
        sku: 'OUD-NOIR-EDP-100',
        percent: 15,
        original: 395,
        amount: 335.75,
      },
    ]);
  });

  it('computes sale prices to the fils without float drift', () => {
    expect(salePrice(349, 20)).toBe(279.2);
    expect(salePrice(12.5, 10)).toBe(11.25);
    expect(salePrice(1899, 30)).toBe(1329.3);
  });
});

describe('catalogForMode', () => {
  // Full mode adds every category file's products after the fixtures, so it is
  // covered by rules.unit.spec.ts; only minimal mode is exactly the fixtures.
  it('minimal returns the tree, collections, fixtures and sale list', () => {
    const catalog = catalogForMode('minimal');
    expect(catalog.products).toBe(FIXTURES);
    expect(catalog.categories).toHaveLength(8);
    expect(catalog.collections).toHaveLength(2);
    expect(catalog.salePriceList.prices).toHaveLength(3);
  });

  // Exact full-mode contents are pinned in rules.unit.spec.ts; here full only has to be a superset of minimal.
  it('full keeps the tree, collections, every fixture and the fixture sale prices, with counts >= minimal', () => {
    const catalog = catalogForMode('full');
    expect(catalog.categories).toHaveLength(8);
    expect(catalog.collections).toHaveLength(2);
    expect(catalog.products.length).toBeGreaterThanOrEqual(FIXTURES.length);
    for (const fixture of FIXTURES) {
      expect(catalog.products).toContain(fixture);
    }
    const fixtureSales = weekendDeals(FIXTURES).prices;
    expect(catalog.salePriceList.prices.length).toBeGreaterThanOrEqual(fixtureSales.length);
    expect(catalog.salePriceList.prices).toEqual(expect.arrayContaining(fixtureSales));
  });
});
