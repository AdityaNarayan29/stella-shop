import { LEAF_CATEGORIES } from '../categories';
import { collectionMembers } from '../collections';
import { FIXTURES } from '../fixtures';
import { catalogForMode } from '../index';
import { weekendDeals } from '../price-lists';
import { checkCatalog } from '../rules';
import type { SeedProduct } from '../types';

/**
 * Every catalog-wide full-seed rule from contracts/seed.md ("Full-seed rules (E3)"), asserted one rule per test
 * over catalogForMode('full').products. The expected values are written out from seed.md here instead of imported
 * from rules.ts, so a failing test names the rule it broke and a drift in rules.ts is caught too.
 */

const full = catalogForMode('full').products;
const fixtureHandles = new Set(FIXTURES.map((f) => f.handle));
const isFixture = (p: SeedProduct) => fixtureHandles.has(p.handle);

const topLevelByLeaf = new Map(LEAF_CATEGORIES.map((leaf) => [leaf.handle, leaf.parent.handle]));
const topLevelOf = (p: SeedProduct) => topLevelByLeaf.get(p.category) ?? `unknown leaf "${p.category}"`;

/** Duplicated values, each listed once. */
function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) dupes.add(value);
    seen.add(value);
  }
  return [...dupes];
}

/** Integer fils, or NaN when the price is not a whole number of fils. */
function toFils(price: number): number {
  const fils = Math.round(price * 100);
  return Math.abs(fils - price * 100) > 1e-6 ? Number.NaN : fils;
}

// seed.md → Category tree / Brands.
const TOP_LEVEL = [
  'mobiles-tablets',
  'electronics',
  'home-kitchen',
  'beauty-fragrance',
  'fashion',
  'kids-toys',
  'sports-fitness',
  'grocery',
] as const;

const BRANDS: Record<string, readonly string[]> = {
  'mobiles-tablets': ['Aurora', 'Nimbus Mobile', 'Falconet', 'Sanad'],
  electronics: ['Halo Audio', 'Pulsewear', 'Mirage Home', 'Sanad'],
  'home-kitchen': ['Dune & Co', 'Saffron House', 'Corniche', 'Zephyr'],
  'beauty-fragrance': ['Oud Noir', 'Lumière Sands', 'Petal & Pearl', 'Musk Atelier'],
  fashion: ['Sahara Thread', 'Marina Loom', 'Qamar', 'Souk Street'],
  'kids-toys': ['Little Falcon', 'Oasis Kids', 'Starling Play'],
  'sports-fitness': ['Marina Active', 'Jebel Gear', 'Kite Beach'],
  grocery: ['Bayt Pantry', 'Liwa Farms', 'Karak Co.'],
};

// seed.md → Price ranges by category (AED, inclusive), per leaf.
const PRICE_RANGES: Record<string, [number, number]> = {
  smartphones: [499, 5499],
  tablets: [799, 3999],
  'mobile-accessories': [29, 249],
  audio: [99, 1499],
  wearables: [199, 1999],
  'smart-home': [79, 899],
  cookware: [49, 699],
  'home-decor': [39, 599],
  'small-appliances': [99, 1299],
  fragrance: [89, 899],
  skincare: [35, 349],
  makeup: [25, 199],
  men: [39, 699],
  women: [39, 699],
  'bags-accessories': [39, 699],
  toys: [29, 499],
  'baby-care': [29, 499],
  fitness: [25, 1999],
  outdoor: [25, 1999],
  pantry: [9, 129],
  beverages: [9, 129],
};

// seed.md → Price endings table (base prices, fixtures exempt).
const wholeEndingIn = (digit: number) => (fils: number) => fils % 100 === 0 && (fils / 100) % 10 === digit;
const ENDINGS: Record<string, { rule: string; ok: (fils: number) => boolean }> = {
  'mobiles-tablets': { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  electronics: { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  'home-kitchen': { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  'beauty-fragrance': { rule: 'whole AED ending in 5', ok: wholeEndingIn(5) },
  fashion: { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  'kids-toys': { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  'sports-fitness': { rule: 'whole AED ending in 9', ok: wholeEndingIn(9) },
  grocery: { rule: 'AED ending in .50', ok: (fils) => fils % 100 === 50 },
};

const ALLOWED_OPTION_TITLES = ['Colour', 'Size', 'Storage', 'Volume', 'Weight', 'Pack'];

describe('full catalog (catalogForMode("full"))', () => {
  it('passes checkCatalog with no violations', () => {
    expect(checkCatalog(full)).toEqual([]);
  });

  describe('totals', () => {
    it('has 150-170 products', () => {
      expect(full.length).toBeGreaterThanOrEqual(150);
      expect(full.length).toBeLessThanOrEqual(170);
    });

    it('has exactly 28 products in mobiles-tablets', () => {
      expect(full.filter((p) => topLevelOf(p) === 'mobiles-tablets')).toHaveLength(28);
    });

    it.each(TOP_LEVEL.filter((h) => h !== 'mobiles-tablets'))('has 18-20 products in %s', (handle) => {
      const count = full.filter((p) => topLevelOf(p) === handle).length;
      expect(count).toBeGreaterThanOrEqual(18);
      expect(count).toBeLessThanOrEqual(20);
    });

    it('attaches every product to one of the 21 leaf categories', () => {
      expect(LEAF_CATEGORIES).toHaveLength(21);
      expect(full.filter((p) => !topLevelByLeaf.has(p.category)).map((p) => p.handle)).toEqual([]);
    });

    it('has at least 5 products in every leaf', () => {
      const short = LEAF_CATEGORIES.map((leaf) => ({
        leaf: leaf.handle,
        count: full.filter((p) => p.category === leaf.handle).length,
      })).filter(({ count }) => count < 5);
      expect(short).toEqual([]);
    });
  });

  describe('variants and options', () => {
    it('gives at least 60% of products 2 or more variants', () => {
      const withVariants = full.filter((p) => p.variants.length >= 2).length;
      expect(withVariants / full.length).toBeGreaterThanOrEqual(0.6);
    });

    it('uses only the allowed option titles', () => {
      const bad = full.flatMap((p) =>
        p.options
          .filter((o) => !ALLOWED_OPTION_TITLES.includes(o.title))
          .map((o) => `${p.handle}: ${o.title}`),
      );
      expect(bad).toEqual([]);
    });
  });

  describe('prices', () => {
    it('keeps every variant price within its leaf range', () => {
      expect(Object.keys(PRICE_RANGES).sort()).toEqual(LEAF_CATEGORIES.map((l) => l.handle).sort());
      const outside = full.flatMap((p) => {
        const [min, max] = PRICE_RANGES[p.category] ?? [Number.NaN, Number.NaN];
        return p.variants
          .filter((v) => !(v.price >= min && v.price <= max))
          .map((v) => `${p.category} ${v.sku} ${v.price} not in ${min}-${max}`);
      });
      expect(outside).toEqual([]);
    });

    it.each(TOP_LEVEL)('ends every non-fixture base price in %s per the price-ending table', (handle) => {
      const ending = ENDINGS[handle];
      if (!ending) throw new Error(`no ending rule for ${handle}`);
      const products = full.filter((p) => topLevelOf(p) === handle && !isFixture(p));
      expect(products.length).toBeGreaterThan(0);
      const bad = products
        .flatMap((p) => p.variants)
        .filter((v) => !ending.ok(toFils(v.price)))
        .map((v) => `${v.sku} ${v.price} is not ${ending.rule}`);
      expect(bad).toEqual([]);
    });
  });

  describe('sale list and collections', () => {
    const deals = weekendDeals(full);
    const saleHandles = new Set(deals.prices.map((price) => price.handle));

    it('puts 18-22 products in "Weekend deals"', () => {
      expect(deals.title).toBe('Weekend deals');
      expect(saleHandles.size).toBeGreaterThanOrEqual(18);
      expect(saleHandles.size).toBeLessThanOrEqual(22);
    });

    it('discounts every Weekend deals price by 10-30%', () => {
      const bad = deals.prices.filter((price) => price.percent < 10 || price.percent > 30);
      expect(bad.map((price) => `${price.sku} ${price.percent}%`)).toEqual([]);
    });

    it('covers every variant of each sale product', () => {
      const expected = full
        .filter((p) => saleHandles.has(p.handle))
        .flatMap((p) => p.variants.map((v) => v.sku));
      expect(deals.prices.map((price) => price.sku).sort()).toEqual(expected.sort());
    });

    it('has 10-14 featured products', () => {
      const members = collectionMembers(full, 'featured');
      expect(members.length).toBeGreaterThanOrEqual(10);
      expect(members.length).toBeLessThanOrEqual(14);
    });

    it('has 10-14 new-arrivals products', () => {
      const members = collectionMembers(full, 'new-arrivals');
      expect(members.length).toBeGreaterThanOrEqual(10);
      expect(members.length).toBeLessThanOrEqual(14);
    });

    it('puts no product in two collections', () => {
      const featured = new Set(collectionMembers(full, 'featured'));
      const both = collectionMembers(full, 'new-arrivals').filter((h) => featured.has(h));
      expect(both).toEqual([]);
      expect(full.filter((p) => (p.collections ?? []).length > 1).map((p) => p.handle)).toEqual([]);
    });
  });

  describe('stock', () => {
    const variants = full.flatMap((p) => p.variants);
    const fullyOut = full.filter((p) => p.variants.length > 0 && p.variants.every((v) => v.stock === 0));

    it('has stock 0 on 8-12% of all variants', () => {
      const share = variants.filter((v) => v.stock === 0).length / variants.length;
      expect(share).toBeGreaterThanOrEqual(0.08);
      expect(share).toBeLessThanOrEqual(0.12);
    });

    it('has at least 3 fully out-of-stock products, including zephyr-desk-fan', () => {
      expect(fullyOut.length).toBeGreaterThanOrEqual(3);
      expect(fullyOut.map((p) => p.handle)).toContain('zephyr-desk-fan');
    });
  });

  describe('every product', () => {
    it('has 2-4 images', () => {
      const bad = full.filter((p) => !(p.image_count >= 2 && p.image_count <= 4));
      expect(bad.map((p) => `${p.handle}: ${p.image_count}`)).toEqual([]);
    });

    it('has 3-6 specs', () => {
      const bad = full.filter((p) => p.specs.length < 3 || p.specs.length > 6);
      expect(bad.map((p) => `${p.handle}: ${p.specs.length}`)).toEqual([]);
    });

    it('has a 2-3 paragraph description', () => {
      const bad = full.filter((p) => {
        const paragraphs = p.description.split('\n\n');
        return (
          paragraphs.length < 2 || paragraphs.length > 3 || paragraphs.some((para) => para.trim() === '')
        );
      });
      expect(bad.map((p) => p.handle)).toEqual([]);
    });

    it('has a released date within 2026-01-01..2026-11-15', () => {
      const bad = full.filter((p) => {
        const valid =
          /^\d{4}-\d{2}-\d{2}$/.test(p.released) &&
          new Date(`${p.released}T00:00:00Z`).toISOString().slice(0, 10) === p.released;
        return !valid || p.released < '2026-01-01' || p.released > '2026-11-15';
      });
      expect(bad.map((p) => `${p.handle}: ${p.released}`)).toEqual([]);
    });

    it('has a released date no other product uses', () => {
      expect(duplicates(full.map((p) => p.released))).toEqual([]);
    });

    it('uses a brand from the seed.md brand table for its top-level category', () => {
      const bad = full
        .filter((p) => !(BRANDS[topLevelOf(p)] ?? []).includes(p.brand))
        .map((p) => `${p.handle}: ${p.brand} in ${topLevelOf(p)}`);
      expect(bad).toEqual([]);
    });
  });

  describe('uniqueness', () => {
    it('has unique handles', () => {
      expect(duplicates(full.map((p) => p.handle))).toEqual([]);
    });

    it('has unique titles', () => {
      expect(duplicates(full.map((p) => p.title))).toEqual([]);
    });

    it('has unique skus', () => {
      expect(duplicates(full.flatMap((p) => p.variants.map((v) => v.sku)))).toEqual([]);
    });
  });

  describe('fixtures', () => {
    it.each(FIXTURES.map((f) => [f.handle, f] as const))(
      'keeps %s unchanged, field by field',
      (handle, fixture) => {
        const found = full.find((p) => p.handle === handle);
        expect(found).toBeDefined();
        if (!found) return;
        const fields = [...new Set([...Object.keys(fixture), ...Object.keys(found)])].sort() as Array<
          keyof SeedProduct
        >;
        for (const field of fields) {
          expect({ handle, field, value: found[field] }).toStrictEqual({
            handle,
            field,
            value: fixture[field],
          });
        }
      },
    );

    it('minimal mode is exactly FIXTURES', () => {
      expect(catalogForMode('minimal').products).toStrictEqual(FIXTURES);
    });
  });
});
