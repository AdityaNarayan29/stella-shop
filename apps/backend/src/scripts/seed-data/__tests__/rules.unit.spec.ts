import { CATEGORIES, LEAF_CATEGORIES } from '../categories';
import { FIXTURES } from '../fixtures';
import { matrixVariants } from '../helpers';
import { CATEGORY_PRODUCTS, catalogForMode } from '../index';
import {
  ALLOWED_OPTION_TITLES,
  allowedReleasedDates,
  BRANDS_BY_CATEGORY,
  CATALOG_RANGES,
  CATEGORY_QUOTAS,
  checkCatalog,
  checkCategory,
  checkProduct,
  PRICE_ENDING_BY_CATEGORY,
  PRICE_RANGES_BY_LEAF,
  type PriceEnding,
  priceFollowsEnding,
  TOP_LEVEL_HANDLES,
  type TopLevelHandle,
  topLevelOf,
} from '../rules';
import type { SeedProduct } from '../types';

// ---------------------------------------------------------------------------------------------------------------
// A generated catalog that satisfies every rule, so each failing case below changes exactly one thing.
// ---------------------------------------------------------------------------------------------------------------

function defined<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('test data: missing value');
  return value;
}
const nth = <T>(items: readonly T[], index: number): T => defined(items[index]);

function endingPrice(min: number, ending: PriceEnding): number {
  if (ending === 'fils-50') {
    return Math.floor(min) + 0.5 >= min ? Math.floor(min) + 0.5 : Math.floor(min) + 1.5;
  }
  const digit = ending === 'whole-9' ? 9 : 5;
  return min + ((digit - (min % 10) + 10) % 10);
}

const fixturesOf = (handle: TopLevelHandle) => FIXTURES.filter((f) => topLevelOf(f.category) === handle);
const isMulti = (i: number) => i % 4 !== 3;

function validCategory(handle: TopLevelHandle): SeedProduct[] {
  const q = CATEGORY_QUOTAS[handle];
  const fixtures = fixturesOf(handle);
  const leaves = LEAF_CATEGORIES.filter((l) => l.parent.handle === handle);
  const dates = allowedReleasedDates(q.releasedResidue);
  const count = q.products.min - fixtures.length;
  const need = {
    featured: q.featured - fixtures.filter((f) => f.collections?.includes('featured')).length,
    newArrivals: q.newArrivals - fixtures.filter((f) => f.collections?.includes('new-arrivals')).length,
    sale: q.sale - fixtures.filter((f) => f.sale_percent !== undefined).length,
    fullyOut: q.fullyOutOfStock - fixtures.filter((f) => f.variants.every((v) => v.stock === 0)).length,
  };

  const products: SeedProduct[] = [];
  for (let i = 0; i < count; i++) {
    const leaf = nth(leaves, i % leaves.length);
    const price = endingPrice(
      defined(PRICE_RANGES_BY_LEAF[leaf.handle]).min,
      PRICE_ENDING_BY_CATEGORY[handle],
    );
    const options = isMulti(i) ? [{ title: 'Colour', values: ['Black', 'White', 'Grey'] }] : [];
    const collection =
      i < need.featured ? 'featured' : i < need.featured + need.newArrivals ? 'new-arrivals' : undefined;
    products.push({
      handle: `t-${handle}-${i}`,
      title: `Test ${handle} ${i}`,
      brand: nth(BRANDS_BY_CATEGORY[handle], 0),
      description: 'First paragraph.\n\nSecond paragraph.',
      category: leaf.handle,
      options,
      variants: matrixVariants({ skuPrefix: `${q.skuPrefix}T${i}`, options, price, stock: 20 }),
      specs: [
        { label: 'One', value: '1' },
        { label: 'Two', value: '2' },
        { label: 'Three', value: '3' },
      ],
      sort_rank: q.sortRankBase + 1 + i,
      ...(collection ? { collections: [collection] } : {}),
      ...(i >= count - need.sale ? { sale_percent: 10 as const } : {}),
      image_count: 2,
      released: nth(dates, i),
    });
  }

  const multi = products.filter((_, i) => isMulti(i));
  for (const p of multi.slice(0, need.fullyOut)) {
    for (const v of p.variants) v.stock = 0;
  }
  const all = [...fixtures, ...products];
  const variants = all.flatMap((p) => p.variants);
  let missing = Math.ceil(variants.length * 0.08) - variants.filter((v) => v.stock === 0).length;
  for (const p of multi.slice(need.fullyOut)) {
    if (missing <= 0) break;
    nth(p.variants, p.variants.length - 1).stock = 0;
    missing--;
  }
  return products;
}

const VALID = Object.fromEntries(TOP_LEVEL_HANDLES.map((h) => [h, validCategory(h)])) as Record<
  TopLevelHandle,
  SeedProduct[]
>;
const validCatalog = (): SeedProduct[] => [...FIXTURES, ...TOP_LEVEL_HANDLES.flatMap((h) => clone(VALID[h]))];
const clone = <T>(value: T): T => structuredClone(value);

/** A multi-variant (Colour × 3) electronics audio product, non-fixture. */
const baseMulti = (): SeedProduct => clone(nth(VALID.electronics, 0));
/** A single-variant electronics product, non-fixture. */
const baseSingle = (): SeedProduct => clone(nth(VALID.electronics, 3));

// ---------------------------------------------------------------------------------------------------------------

describe('rule tables', () => {
  it('lists the top-level handles in rank order', () => {
    expect([...TOP_LEVEL_HANDLES]).toEqual(CATEGORIES.map((c) => c.handle));
    expect(CATEGORIES.map((c) => c.rank)).toEqual(TOP_LEVEL_HANDLES.map((_, rank) => rank));
  });

  it('allows exactly the seed.md option titles', () => {
    expect([...ALLOWED_OPTION_TITLES]).toEqual(['Colour', 'Size', 'Storage', 'Volume', 'Weight', 'Pack']);
  });

  it('has a price range for every leaf, and the seed.md brand table', () => {
    expect(Object.keys(PRICE_RANGES_BY_LEAF).sort()).toEqual(LEAF_CATEGORIES.map((l) => l.handle).sort());
    expect(PRICE_RANGES_BY_LEAF.smartphones).toEqual({ min: 499, max: 5499 });
    expect(PRICE_RANGES_BY_LEAF.beverages).toEqual({ min: 9, max: 129 });
    expect(BRANDS_BY_CATEGORY['mobiles-tablets']).toContain('Sanad');
    expect(BRANDS_BY_CATEGORY.electronics).toContain('Sanad');
    expect(Object.values(BRANDS_BY_CATEGORY).flat()).toHaveLength(29);
    for (const fixture of FIXTURES) {
      expect(BRANDS_BY_CATEGORY[defined(topLevelOf(fixture.category))]).toContain(fixture.brand);
    }
  });

  it('applies the price-ending table', () => {
    expect(priceFollowsEnding(1899, 'whole-9')).toBe(true);
    expect(priceFollowsEnding(1895, 'whole-9')).toBe(false);
    expect(priceFollowsEnding(19.9, 'whole-9')).toBe(false);
    expect(priceFollowsEnding(245, 'whole-5')).toBe(true);
    expect(priceFollowsEnding(249, 'whole-5')).toBe(false);
    expect(priceFollowsEnding(12.5, 'fils-50')).toBe(true);
    expect(priceFollowsEnding(12, 'fils-50')).toBe(false);
    expect(priceFollowsEnding(12.505, 'fils-50')).toBe(false);
    expect(PRICE_ENDING_BY_CATEGORY['beauty-fragrance']).toBe('whole-5');
    expect(PRICE_ENDING_BY_CATEGORY.grocery).toBe('fils-50');
  });

  it('has quotas whose sums fall within the catalog-wide ranges', () => {
    const quotas = Object.values(CATEGORY_QUOTAS);
    const sum = (pick: (q: (typeof quotas)[number]) => number) => quotas.reduce((n, q) => n + pick(q), 0);
    expect(sum((q) => q.sale)).toBe(20);
    expect(sum((q) => q.featured)).toBe(11);
    expect(sum((q) => q.newArrivals)).toBe(12);
    expect(sum((q) => q.fullyOutOfStock)).toBe(3);
    expect(sum((q) => q.sale)).toBeGreaterThanOrEqual(CATALOG_RANGES.sale.min);
    expect(sum((q) => q.sale)).toBeLessThanOrEqual(CATALOG_RANGES.sale.max);
    expect(sum((q) => q.featured)).toBeGreaterThanOrEqual(CATALOG_RANGES.featured.min);
    expect(sum((q) => q.featured)).toBeLessThanOrEqual(CATALOG_RANGES.featured.max);
    expect(sum((q) => q.newArrivals)).toBeGreaterThanOrEqual(CATALOG_RANGES.newArrivals.min);
    expect(sum((q) => q.newArrivals)).toBeLessThanOrEqual(CATALOG_RANGES.newArrivals.max);
    expect(sum((q) => q.fullyOutOfStock)).toBeGreaterThanOrEqual(CATALOG_RANGES.minFullyOutOfStock);
    expect(sum((q) => q.products.min)).toBeGreaterThanOrEqual(CATALOG_RANGES.products.min);
    expect(sum((q) => q.products.max)).toBeLessThanOrEqual(CATALOG_RANGES.products.max);
    expect(CATEGORY_QUOTAS['mobiles-tablets'].products).toEqual({ min: 28, max: 28 });
  });

  it('has quotas no lower than each category fixtures already use', () => {
    for (const handle of TOP_LEVEL_HANDLES) {
      const q = CATEGORY_QUOTAS[handle];
      const fixtures = fixturesOf(handle);
      expect(fixtures.filter((f) => f.sale_percent !== undefined).length).toBeLessThanOrEqual(q.sale);
      expect(fixtures.filter((f) => f.collections?.includes('featured')).length).toBeLessThanOrEqual(
        q.featured,
      );
      expect(fixtures.filter((f) => f.collections?.includes('new-arrivals')).length).toBeLessThanOrEqual(
        q.newArrivals,
      );
    }
  });

  it('gives each category a distinct sku prefix, residue = rank and sort_rank base = 1000 + rank * 100', () => {
    TOP_LEVEL_HANDLES.forEach((handle, rank) => {
      expect(CATEGORY_QUOTAS[handle].releasedResidue).toBe(rank);
      expect(CATEGORY_QUOTAS[handle].sortRankBase).toBe(1000 + rank * 100);
    });
    const prefixes = Object.values(CATEGORY_QUOTAS).map((q) => q.skuPrefix);
    expect(prefixes).toEqual(['MT-', 'EL-', 'HK-', 'BF-', 'FA-', 'KT-', 'SF-', 'GR-']);
  });
});

describe('allowedReleasedDates', () => {
  const sets = TOP_LEVEL_HANDLES.map((_, rank) => allowedReleasedDates(rank));

  it('gives 8 disjoint sets of at least 28 in-range dates', () => {
    const all = sets.flat();
    expect(new Set(all).size).toBe(all.length);
    for (const dates of sets) {
      expect(dates.length).toBeGreaterThanOrEqual(28);
      for (const d of dates) {
        expect(d >= '2026-01-01' && d <= '2026-11-15').toBe(true);
      }
    }
    expect(sets[0]?.[0]).toBe('2026-01-01');
    expect(sets[1]?.[0]).toBe('2026-01-02');
    expect(sets[0]?.[1]).toBe('2026-01-09');
  });

  it('excludes every fixture date and covers all other days', () => {
    const all = new Set(sets.flat());
    for (const f of FIXTURES) {
      expect(all.has(f.released)).toBe(false);
    }
    // 2026-01-01..2026-11-15 is 319 days.
    expect(all.size).toBe(319 - FIXTURES.length);
  });
});

describe('checkProduct', () => {
  it('passes every fixture and the generated products', () => {
    for (const fixture of FIXTURES) {
      expect(checkProduct(fixture)).toEqual([]);
    }
    expect(checkProduct(baseMulti())).toEqual([]);
    expect(checkProduct(baseSingle())).toEqual([]);
  });

  it('exempts fixtures from the price-ending rule only', () => {
    const granola = defined(FIXTURES.find((f) => f.handle === 'date-pistachio-granola'));
    expect(granola.variants[0]?.price).toBe(32);
    expect(checkProduct(granola)).toEqual([]);
    expect(checkProduct({ ...clone(granola), handle: 'other-granola' })).toEqual([
      'other-granola: variant BAYT-GRAN-DP-500 price 32 must be AED ending in .50 (grocery)',
    ]);
  });

  const cases: Array<[string, (p: SeedProduct) => SeedProduct, (p: SeedProduct) => string]> = [
    [
      'option title not allowed',
      (p) => ({
        ...p,
        options: [{ title: 'Finish', values: ['Black', 'White', 'Grey'] }],
        variants: p.variants.map((v) => ({ ...v, options: { Finish: defined(v.options.Colour) } })),
      }),
      (p) => `${p.handle}: option title "Finish" is not allowed`,
    ],
    [
      'product with options has one variant',
      (p) => ({ ...p, variants: p.variants.slice(0, 1) }),
      (p) => `${p.handle}: a product with options needs at least 2 variants`,
    ],
    [
      'variant misses an option value',
      (p) => {
        nth(p.variants, 0).options = {};
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} needs exactly one value for each of Colour`,
    ],
    [
      'variant has a value outside the option',
      (p) => {
        nth(p.variants, 0).options = { Colour: 'Pink' };
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} has "Pink", not a value of option Colour`,
    ],
    [
      'repeated option combination',
      (p) => {
        nth(p.variants, 1).options = { Colour: 'Black' };
        return p;
      },
      (p) => `${p.handle}: option combination "Black" is repeated`,
    ],
    [
      'category is not a leaf',
      (p) => ({ ...p, category: 'electronics' }),
      (p) => `${p.handle}: category "electronics" is not a leaf category`,
    ],
    [
      'brand from another category',
      (p) => ({ ...p, brand: 'Zephyr' }),
      (p) => `${p.handle}: brand "Zephyr" is not allowed in electronics`,
    ],
    [
      'price above the leaf range',
      (p) => {
        nth(p.variants, 0).price = 1509;
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} price 1509 is outside 99-1499 for audio`,
    ],
    [
      'price below the leaf range',
      (p) => {
        nth(p.variants, 0).price = 89;
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} price 89 is outside 99-1499 for audio`,
    ],
    [
      'price ending',
      (p) => {
        nth(p.variants, 0).price = 150;
        return p;
      },
      (p) =>
        `${p.handle}: variant ${nth(p.variants, 0).sku} price 150 must be whole AED ending in 9 (electronics)`,
    ],
    [
      'negative stock',
      (p) => {
        nth(p.variants, 0).stock = -1;
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} stock -1 must be an integer 0-200`,
    ],
    [
      'stock above 200',
      (p) => {
        nth(p.variants, 0).stock = 201;
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} stock 201 must be an integer 0-200`,
    ],
    [
      'fractional stock',
      (p) => {
        nth(p.variants, 0).stock = 2.5;
        return p;
      },
      (p) => `${p.handle}: variant ${nth(p.variants, 0).sku} stock 2.5 must be an integer 0-200`,
    ],
    ['one image', (p) => ({ ...p, image_count: 1 }), (p) => `${p.handle}: image_count 1 must be 2-4`],
    ['five images', (p) => ({ ...p, image_count: 5 }), (p) => `${p.handle}: image_count 5 must be 2-4`],
    [
      'two specs',
      (p) => ({ ...p, specs: p.specs.slice(0, 2) }),
      (p) => `${p.handle}: has 2 specs; needs 3-6`,
    ],
    [
      'seven specs',
      (p) => ({ ...p, specs: [...p.specs, ...p.specs, { label: 'Seven', value: '7' }] }),
      (p) => `${p.handle}: has 7 specs; needs 3-6`,
    ],
    [
      'empty spec value',
      (p) => ({ ...p, specs: [...p.specs.slice(0, 2), { label: 'Weight', value: ' ' }] }),
      (p) => `${p.handle}: every spec needs a non-empty label and value`,
    ],
    [
      'one-paragraph description',
      (p) => ({ ...p, description: 'Only one paragraph.' }),
      (p) => `${p.handle}: description must be 2-3 non-empty paragraphs separated by a blank line`,
    ],
    [
      'four-paragraph description',
      (p) => ({ ...p, description: 'A.\n\nB.\n\nC.\n\nD.' }),
      (p) => `${p.handle}: description must be 2-3 non-empty paragraphs separated by a blank line`,
    ],
    [
      'empty paragraph',
      (p) => ({ ...p, description: 'A.\n\n \n\nC.' }),
      (p) => `${p.handle}: description must be 2-3 non-empty paragraphs separated by a blank line`,
    ],
    [
      'URL in description',
      (p) => ({ ...p, description: 'A.\n\nSee https://example.com for more.' }),
      (p) => `${p.handle}: description must not contain URLs`,
    ],
    [
      'released after 2026-11-15',
      (p) => ({ ...p, released: '2026-11-16' }),
      (p) => `${p.handle}: released "2026-11-16" must be an ISO date within 2026-01-01..2026-11-15`,
    ],
    [
      'released before 2026',
      (p) => ({ ...p, released: '2025-12-31' }),
      (p) => `${p.handle}: released "2025-12-31" must be an ISO date within 2026-01-01..2026-11-15`,
    ],
    [
      'released not a real date',
      (p) => ({ ...p, released: '2026-02-30' }),
      (p) => `${p.handle}: released "2026-02-30" must be an ISO date within 2026-01-01..2026-11-15`,
    ],
    [
      'two collections',
      (p) => ({ ...p, collections: ['featured', 'new-arrivals'] }),
      (p) => `${p.handle}: is in 2 collections; Medusa allows one`,
    ],
    [
      'sale_percent not in the list',
      (p) => ({ ...p, sale_percent: 12 as SeedProduct['sale_percent'] }),
      (p) => `${p.handle}: sale_percent 12 must be one of 10, 15, 20, 25, 30`,
    ],
  ];

  it.each(cases)('reports %s', (_name, mutate, message) => {
    const product = mutate(baseMulti());
    expect(checkProduct(product)).toEqual([message(product)]);
  });

  it('reports a single-variant product whose variant has options', () => {
    const p = baseSingle();
    nth(p.variants, 0).options = { Colour: 'Black' };
    expect(checkProduct(p)).toEqual([
      `${p.handle}: a single-variant product needs exactly one variant with options {}`,
    ]);
  });

  it('reports a product without options that has two variants', () => {
    const p = baseSingle();
    p.variants.push({ ...nth(p.variants, 0), sku: `${nth(p.variants, 0).sku}-2` });
    expect(checkProduct(p)).toEqual([
      `${p.handle}: a single-variant product needs exactly one variant with options {}`,
    ]);
  });
});

describe('checkCategory', () => {
  it.each(TOP_LEVEL_HANDLES)('passes a valid %s built around its fixtures', (handle) => {
    expect(checkCategory(handle, VALID[handle])).toEqual([]);
  });

  it('reports an empty category file (fixtures alone are short of the quota)', () => {
    expect(checkCategory('grocery', [])).toContain('grocery: has 2 products; needs 18-20');
  });

  const run = (mutate: (products: SeedProduct[]) => SeedProduct[] | undefined) => {
    const products = clone(VALID.electronics);
    return checkCategory('electronics', mutate(products) ?? products);
  };

  it('includes product-level violations', () => {
    expect(
      run((ps) => {
        nth(ps, 0).image_count = 9;
        return ps;
      }),
    ).toContain(`${nth(VALID.electronics, 0).handle}: image_count 9 must be 2-4`);
  });

  it('reports a product count off quota', () => {
    const extras = [0, 1, 2].map((i) => {
      const extra = { ...clone(nth(VALID.electronics, 3)), handle: `x-extra-${i}`, sort_rank: 1190 + i };
      nth(extra.variants, 0).sku = `EL-EXTRA-${i}`;
      extra.released = nth(allowedReleasedDates(1), 30 + i);
      return extra;
    });
    expect(run((ps) => [...ps, ...extras])).toContain('electronics: has 21 products; needs 18-20');
    expect(run((ps) => ps.slice(0, 16))).toContain('electronics: has 17 products; needs 18-20');
    expect(checkCategory('mobiles-tablets', clone(VALID['mobiles-tablets']).slice(1))).toContain(
      'mobiles-tablets: has 27 products; needs 28',
    );
  });

  it('reports a leaf with fewer than 5 products', () => {
    const errors = run((ps) => {
      defined(ps.find((p) => p.category === 'smart-home')).category = 'wearables';
      return ps;
    });
    expect(errors).toContain('electronics: leaf smart-home has 4 products; needs at least 5');
  });

  it('reports fewer than 60% of products with variants', () => {
    const errors = run((ps) =>
      ps.map((p) => ({ ...p, options: [], variants: [{ ...nth(p.variants, 0), options: {}, stock: 20 }] })),
    );
    expect(errors).toContain('electronics: 0 of 18 products have variants; needs at least 60%');
  });

  it('reports sale, featured and new-arrivals counts off quota', () => {
    const errors = run((ps) => {
      const onSale = defined(ps.find((p) => p.sale_percent !== undefined));
      delete onSale.sale_percent;
      defined(ps.find((p) => p.collections?.includes('featured'))).collections = undefined;
      defined(ps.find((p) => p.collections === undefined && p !== onSale)).collections = ['new-arrivals'];
      return ps;
    });
    expect(errors).toContain('electronics: sale count is 2; quota is 3');
    expect(errors).toContain('electronics: featured count is 1; quota is 2');
    expect(errors).toContain('electronics: new-arrivals count is 2; quota is 1');
  });

  it('reports a fully-out-of-stock count off quota', () => {
    const errors = run((ps) => {
      for (const v of defined(ps.find((p) => p.variants.every((x) => x.stock === 0))).variants) v.stock = 20;
      return ps;
    });
    expect(errors).toContain('electronics: fully out of stock count is 0; quota is 1');
  });

  it('reports a stock-0 variant share outside 8-12%', () => {
    const products = clone(VALID.electronics);
    for (const p of products.filter((x) => x.variants.some((v) => v.stock > 0))) {
      for (const v of p.variants) v.stock = 20;
    }
    const variants = [...fixturesOf('electronics'), ...products].flatMap((p) => p.variants);
    const zero = variants.filter((v) => v.stock === 0).length;
    expect(checkCategory('electronics', products)).toContain(
      `electronics: ${zero} of ${variants.length} variants have stock 0; needs 8-12%`,
    );
  });

  it('reports a wrong sku prefix and a repeated sku', () => {
    const errors = run((ps) => {
      nth(nth(ps, 0).variants, 0).sku = 'XX-1';
      nth(nth(ps, 1).variants, 0).sku = nth(nth(ps, 2).variants, 0).sku;
      return ps;
    });
    expect(errors).toContain('electronics: sku XX-1 must start with EL-');
    expect(errors).toContain(
      `electronics: sku ${nth(nth(VALID.electronics, 2).variants, 0).sku} is used more than once`,
    );
  });

  it('reports a released date outside the rank set and a repeated date', () => {
    const otherRank = nth(allowedReleasedDates(0), 0);
    const errors = run((ps) => {
      nth(ps, 0).released = otherRank;
      nth(ps, 1).released = nth(ps, 2).released;
      return ps;
    });
    expect(errors).toContain(
      `electronics: ${nth(VALID.electronics, 0).handle} released ${otherRank} is not an allowed date for rank 1`,
    );
    expect(errors).toContain(
      `electronics: released date ${nth(VALID.electronics, 2).released} is used more than once`,
    );
  });

  it('reports a sort_rank outside the band and a repeated sort_rank', () => {
    const errors = run((ps) => {
      nth(ps, 0).sort_rank = 1100;
      nth(ps, 1).sort_rank = nth(ps, 2).sort_rank;
      return ps;
    });
    expect(errors).toContain(
      `electronics: ${nth(VALID.electronics, 0).handle} sort_rank 1100 is outside 1101-1199`,
    );
    expect(errors).toContain(
      `electronics: sort_rank ${nth(VALID.electronics, 2).sort_rank} is used more than once`,
    );
  });

  it('reports a reused fixture handle and a product from another category', () => {
    const errors = run((ps) => {
      nth(ps, 0).handle = 'halo-buds-pro';
      nth(ps, 1).category = 'cookware';
      return ps;
    });
    expect(errors).toContain(
      'electronics: halo-buds-pro is a fixture handle; fixtures come from fixtures.ts only',
    );
    expect(errors).toContain('electronics: handle halo-buds-pro is used more than once');
    expect(errors).toContain(
      `electronics: ${nth(VALID.electronics, 1).handle} is in "cookware", not a leaf of electronics`,
    );
  });

  it('reports a handle that is not kebab-case and a repeated handle', () => {
    const errors = run((ps) => {
      nth(ps, 0).handle = 'Bad_Handle';
      nth(ps, 1).handle = nth(ps, 2).handle;
      return ps;
    });
    expect(errors).toContain('electronics: handle "Bad_Handle" is not kebab-case');
    expect(errors).toContain(
      `electronics: handle ${nth(VALID.electronics, 2).handle} is used more than once`,
    );
  });
});

describe('checkCatalog', () => {
  it('passes a valid catalog (fixtures + every category)', () => {
    const catalog = validCatalog();
    expect(catalog).toHaveLength(154);
    expect(checkCatalog(catalog)).toEqual([]);
  });

  const byHandle = (catalog: SeedProduct[], handle: string) =>
    defined(catalog.find((p) => p.handle === handle));
  const generated = (catalog: SeedProduct[]) => catalog.filter((p) => p.handle.startsWith('t-'));

  it('reports a total outside 150-170 and a category count off quota', () => {
    const catalog = validCatalog().filter((p) => !/^t-grocery-(1[1-5])$/.test(p.handle));
    const errors = checkCatalog(catalog);
    expect(errors).toContain('catalog: product count is 149; needs 150-170');
    expect(errors).toContain('catalog: grocery has 13 products; needs 18-20');
  });

  it('reports mobiles-tablets not exactly 28', () => {
    const catalog = validCatalog().filter((p) => p.handle !== 't-mobiles-tablets-26');
    expect(checkCatalog(catalog)).toContain('catalog: mobiles-tablets has 27 products; needs 28');
  });

  it('reports fewer than 60% with variants', () => {
    const catalog = validCatalog().map((p) =>
      p.handle.startsWith('t-')
        ? { ...p, options: [], variants: [{ ...nth(p.variants, 0), options: {} }] }
        : p,
    );
    const withVariants = catalog.filter((p) => p.variants.length >= 2).length;
    expect(checkCatalog(catalog)).toContain(
      `catalog: ${withVariants} of 154 products have variants; needs at least 60%`,
    );
  });

  it('reports sale, featured and new-arrivals counts outside their ranges', () => {
    const catalog = validCatalog().map((p) => {
      if (!p.handle.startsWith('t-')) return p;
      const { sale_percent: _sale, collections: _collections, ...rest } = p;
      return rest;
    });
    const errors = checkCatalog(catalog);
    expect(errors).toContain('catalog: sale count is 2; needs 18-22');
    expect(errors).toContain('catalog: featured count is 3; needs 10-14');
    expect(errors).toContain('catalog: new-arrivals count is 3; needs 10-14');
  });

  it('reports a stock-0 variant share outside 8-12% and too few fully out of stock', () => {
    const catalog = validCatalog();
    for (const p of generated(catalog)) {
      for (const v of p.variants) v.stock = 20;
    }
    const variants = catalog.flatMap((p) => p.variants);
    const zero = variants.filter((v) => v.stock === 0).length;
    const errors = checkCatalog(catalog);
    expect(errors).toContain(`catalog: ${zero} of ${variants.length} variants have stock 0; needs 8-12%`);
    expect(errors).toContain('catalog: 1 products are fully out of stock; needs at least 3');
  });

  it('reports zephyr-desk-fan in stock and a changed fixture', () => {
    const catalog = validCatalog().map((p) =>
      p.handle === 'zephyr-desk-fan' ? { ...p, variants: p.variants.map((v) => ({ ...v, stock: 5 })) } : p,
    );
    const errors = checkCatalog(catalog);
    expect(errors).toContain('catalog: zephyr-desk-fan must be fully out of stock');
    expect(errors).toContain('catalog: fixture zephyr-desk-fan differs from fixtures.ts');
  });

  it('reports a missing fixture', () => {
    const catalog = validCatalog().filter((p) => p.handle !== 'karak-co-chai-blend');
    expect(checkCatalog(catalog)).toContain('catalog: fixture karak-co-chai-blend is missing');
  });

  it('reports repeated handles, titles, skus and released dates across categories', () => {
    const catalog = validCatalog();
    const a = byHandle(catalog, 't-electronics-0');
    const b = byHandle(catalog, 't-grocery-0');
    b.title = a.title;
    b.released = a.released;
    nth(b.variants, 0).sku = nth(a.variants, 0).sku;
    const c = byHandle(catalog, 't-fashion-0');
    c.handle = 't-kids-toys-0';
    const errors = checkCatalog(catalog);
    expect(errors).toContain(`catalog: title "${a.title}" is used more than once`);
    expect(errors).toContain(`catalog: released date ${a.released} is used more than once`);
    expect(errors).toContain(`catalog: sku ${nth(a.variants, 0).sku} is used more than once`);
    expect(errors).toContain('catalog: handle t-kids-toys-0 is used more than once');
  });
});

describe('full-mode wiring', () => {
  // These hold whatever the category files contain, so each E3 category task can fill its own file.
  it('has exactly one product file per top-level category', () => {
    expect(Object.keys(CATEGORY_PRODUCTS).sort()).toEqual([...TOP_LEVEL_HANDLES].sort());
    for (const handle of TOP_LEVEL_HANDLES) {
      expect(Array.isArray(CATEGORY_PRODUCTS[handle])).toBe(true);
    }
  });

  it('seeds the fixtures then every category file in rank order in full mode, and only the fixtures in minimal', () => {
    expect(catalogForMode('full').products).toEqual([
      ...FIXTURES,
      ...TOP_LEVEL_HANDLES.flatMap((handle) => CATEGORY_PRODUCTS[handle]),
    ]);
    expect(catalogForMode('minimal').products).toBe(FIXTURES);
  });
});
