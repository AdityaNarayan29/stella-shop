import { isDeepStrictEqual } from 'node:util';
import { LEAF_CATEGORIES } from './categories';
import { FIXTURES } from './fixtures';
import type { SeedProduct } from './types';

/**
 * Full-seed rules from contracts/seed.md ("Full-seed rules (E3)") as pure data and pure checks. Each check returns
 * a list of violation messages (empty = valid), so the per-category Jest tests can assert `toEqual([])`.
 */

/** Top-level category handles in rank order (index = rank). */
export const TOP_LEVEL_HANDLES = [
  'mobiles-tablets',
  'electronics',
  'home-kitchen',
  'beauty-fragrance',
  'fashion',
  'kids-toys',
  'sports-fitness',
  'grocery',
] as const;
export type TopLevelHandle = (typeof TOP_LEVEL_HANDLES)[number];

export const ALLOWED_OPTION_TITLES = ['Colour', 'Size', 'Storage', 'Volume', 'Weight', 'Pack'] as const;

export const ALLOWED_SALE_PERCENTS = [10, 15, 20, 25, 30] as const;

/** Fictional brands per top-level category (seed.md → Brands). Sanad sells in two categories. */
export const BRANDS_BY_CATEGORY: Record<TopLevelHandle, readonly string[]> = {
  'mobiles-tablets': ['Aurora', 'Nimbus Mobile', 'Falconet', 'Sanad'],
  electronics: ['Halo Audio', 'Pulsewear', 'Mirage Home', 'Sanad'],
  'home-kitchen': ['Dune & Co', 'Saffron House', 'Corniche', 'Zephyr'],
  'beauty-fragrance': ['Oud Noir', 'Lumière Sands', 'Petal & Pearl', 'Musk Atelier'],
  fashion: ['Sahara Thread', 'Marina Loom', 'Qamar', 'Souk Street'],
  'kids-toys': ['Little Falcon', 'Oasis Kids', 'Starling Play'],
  'sports-fitness': ['Marina Active', 'Jebel Gear', 'Kite Beach'],
  grocery: ['Bayt Pantry', 'Liwa Farms', 'Karak Co.'],
};

export interface PriceRange {
  /** AED, inclusive. */
  min: number;
  /** AED, inclusive. */
  max: number;
}

/** Variant price ranges per leaf category (AED, inclusive). */
export const PRICE_RANGES_BY_LEAF: Record<string, PriceRange> = {
  smartphones: { min: 499, max: 5499 },
  tablets: { min: 799, max: 3999 },
  'mobile-accessories': { min: 29, max: 249 },
  audio: { min: 99, max: 1499 },
  wearables: { min: 199, max: 1999 },
  'smart-home': { min: 79, max: 899 },
  cookware: { min: 49, max: 699 },
  'home-decor': { min: 39, max: 599 },
  'small-appliances': { min: 99, max: 1299 },
  fragrance: { min: 89, max: 899 },
  skincare: { min: 35, max: 349 },
  makeup: { min: 25, max: 199 },
  men: { min: 39, max: 699 },
  women: { min: 39, max: 699 },
  'bags-accessories': { min: 39, max: 699 },
  toys: { min: 29, max: 499 },
  'baby-care': { min: 29, max: 499 },
  fitness: { min: 25, max: 1999 },
  outdoor: { min: 25, max: 1999 },
  pantry: { min: 9, max: 129 },
  beverages: { min: 9, max: 129 },
};

export type PriceEnding = 'whole-9' | 'whole-5' | 'fils-50';

/** Base price ending per top-level category (non-fixture products only; sale prices are never rounded). */
export const PRICE_ENDING_BY_CATEGORY: Record<TopLevelHandle, PriceEnding> = {
  'mobiles-tablets': 'whole-9',
  electronics: 'whole-9',
  'home-kitchen': 'whole-9',
  'beauty-fragrance': 'whole-5',
  fashion: 'whole-9',
  'kids-toys': 'whole-9',
  'sports-fitness': 'whole-9',
  grocery: 'fils-50',
};

const PRICE_ENDING_TEXT: Record<PriceEnding, string> = {
  'whole-9': 'whole AED ending in 9',
  'whole-5': 'whole AED ending in 5',
  'fils-50': 'AED ending in .50',
};

/** True when `price` follows the ending rule. Works in integer fils to avoid float drift. */
export function priceFollowsEnding(price: number, ending: PriceEnding): boolean {
  const fils = Math.round(price * 100);
  if (Math.abs(fils - price * 100) > 1e-6) {
    return false;
  }
  switch (ending) {
    case 'whole-9':
      return fils % 100 === 0 && (fils / 100) % 10 === 9;
    case 'whole-5':
      return fils % 100 === 0 && (fils / 100) % 10 === 5;
    case 'fils-50':
      return fils % 100 === 50;
  }
}

export interface CategoryQuota {
  /** Product count, inclusive range (mobiles-tablets is exactly 28). */
  products: { min: number; max: number };
  /** Products in the "Weekend deals" sale list. */
  sale: number;
  featured: number;
  newArrivals: number;
  /** Products whose every variant has stock 0. */
  fullyOutOfStock: number;
  /** Every non-fixture SKU starts with this. */
  skuPrefix: string;
  /** Non-fixture released dates have (day index from 2026-01-01) mod 8 === this (= category rank). */
  releasedResidue: number;
  /** Non-fixture sort_rank lies in [sortRankBase + 1, sortRankBase + 99] (= 1000 + rank * 100). */
  sortRankBase: number;
}

function quota(
  rank: number,
  products: { min: number; max: number },
  [sale, featured, newArrivals, fullyOutOfStock]: [number, number, number, number],
  skuPrefix: string,
): CategoryQuota {
  return {
    products,
    sale,
    featured,
    newArrivals,
    fullyOutOfStock,
    skuPrefix,
    releasedResidue: rank,
    sortRankBase: 1000 + rank * 100,
  };
}

const EXACTLY_28 = { min: 28, max: 28 };
const FROM_18_TO_20 = { min: 18, max: 20 };

/** Per-category quotas. Every count INCLUDES that category's fixtures. */
export const CATEGORY_QUOTAS: Record<TopLevelHandle, CategoryQuota> = {
  'mobiles-tablets': quota(0, EXACTLY_28, [3, 2, 2, 0], 'MT-'),
  electronics: quota(1, FROM_18_TO_20, [3, 2, 1, 1], 'EL-'),
  'home-kitchen': quota(2, FROM_18_TO_20, [2, 2, 1, 1], 'HK-'),
  'beauty-fragrance': quota(3, FROM_18_TO_20, [3, 1, 2, 0], 'BF-'),
  fashion: quota(4, FROM_18_TO_20, [3, 1, 2, 1], 'FA-'),
  'kids-toys': quota(5, FROM_18_TO_20, [2, 1, 1, 0], 'KT-'),
  'sports-fitness': quota(6, FROM_18_TO_20, [2, 1, 2, 0], 'SF-'),
  grocery: quota(7, FROM_18_TO_20, [2, 1, 1, 0], 'GR-'),
};

/** Catalog-wide ranges from seed.md (inclusive). */
export const CATALOG_RANGES = {
  products: { min: 150, max: 170 },
  sale: { min: 18, max: 22 },
  featured: { min: 10, max: 14 },
  newArrivals: { min: 10, max: 14 },
  minFullyOutOfStock: 3,
} as const;

export const RELEASED_FROM = '2026-01-01';
export const RELEASED_TO = '2026-11-15';
const DAY_MS = 24 * 60 * 60 * 1000;
const RELEASED_FROM_MS = Date.UTC(2026, 0, 1);

const FIXTURE_HANDLE_SET = new Set(FIXTURES.map((p) => p.handle));
const FIXTURE_DATES = new Set(FIXTURES.map((p) => p.released));

function isFixture(product: SeedProduct): boolean {
  return FIXTURE_HANDLE_SET.has(product.handle);
}

/**
 * Released dates a category of this rank may use: every date from 2026-01-01 to 2026-11-15 whose day index from
 * 2026-01-01 is congruent to `rank` mod 8, minus the fixture dates. Disjoint across ranks by construction.
 */
export function allowedReleasedDates(rank: number): string[] {
  const dates: string[] = [];
  for (let day = 0; ; day++) {
    const iso = new Date(RELEASED_FROM_MS + day * DAY_MS).toISOString().slice(0, 10);
    if (iso > RELEASED_TO) {
      break;
    }
    if (day % TOP_LEVEL_HANDLES.length === rank && !FIXTURE_DATES.has(iso)) {
      dates.push(iso);
    }
  }
  return dates;
}

function isIsoDateInRange(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return false;
  }
  return value >= RELEASED_FROM && value <= RELEASED_TO;
}

const LEAF_PARENT = new Map(
  LEAF_CATEGORIES.map((leaf) => [leaf.handle, leaf.parent.handle as TopLevelHandle]),
);
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const URL_PATTERN = /https?:\/\/|www\./i;

/** The top-level handle a leaf category belongs to, or undefined for an unknown leaf. */
export function topLevelOf(leafHandle: string): TopLevelHandle | undefined {
  return LEAF_PARENT.get(leafHandle);
}

function isFullyOutOfStock(product: SeedProduct): boolean {
  return product.variants.length > 0 && product.variants.every((v) => v.stock === 0);
}

function hasVariants(product: SeedProduct): boolean {
  return product.variants.length >= 2;
}

/** Duplicated values in `values`, each listed once, in first-seen order. */
function duplicates(values: readonly (string | number)[]): Array<string | number> {
  const seen = new Set<string | number>();
  const dupes = new Set<string | number>();
  for (const value of values) {
    if (seen.has(value)) {
      dupes.add(value);
    }
    seen.add(value);
  }
  return [...dupes];
}

function within(count: number, total: number, minPercent: number, maxPercent: number): boolean {
  return count * 100 >= total * minPercent && count * 100 <= total * maxPercent;
}

function checkOptions(product: SeedProduct): string[] {
  const errors: string[] = [];
  const allowed: readonly string[] = ALLOWED_OPTION_TITLES;
  for (const option of product.options) {
    if (!allowed.includes(option.title)) {
      errors.push(`option title "${option.title}" is not allowed`);
    }
  }

  if (product.options.length === 0) {
    const [only] = product.variants;
    if (product.variants.length !== 1 || !only || Object.keys(only.options).length !== 0) {
      errors.push('a single-variant product needs exactly one variant with options {}');
    }
    return errors;
  }

  if (product.variants.length < 2) {
    errors.push('a product with options needs at least 2 variants');
  }
  const titles = product.options.map((o) => o.title);
  const combos: string[] = [];
  for (const variant of product.variants) {
    const keys = Object.keys(variant.options);
    if (keys.length !== titles.length || !titles.every((t) => keys.includes(t))) {
      errors.push(`variant ${variant.sku} needs exactly one value for each of ${titles.join(', ')}`);
      continue;
    }
    for (const option of product.options) {
      const value = variant.options[option.title] ?? '';
      if (!option.values.includes(value)) {
        errors.push(`variant ${variant.sku} has "${value}", not a value of option ${option.title}`);
      }
    }
    combos.push(titles.map((t) => variant.options[t]).join(' / '));
  }
  for (const combo of duplicates(combos)) {
    errors.push(`option combination "${combo}" is repeated`);
  }
  return errors;
}

function checkPrices(product: SeedProduct, top: TopLevelHandle): string[] {
  const errors: string[] = [];
  const range = PRICE_RANGES_BY_LEAF[product.category];
  const ending = PRICE_ENDING_BY_CATEGORY[top];
  for (const variant of product.variants) {
    if (range && (variant.price < range.min || variant.price > range.max)) {
      errors.push(
        `variant ${variant.sku} price ${variant.price} is outside ${range.min}-${range.max} for ${product.category}`,
      );
    }
    if (!isFixture(product) && !priceFollowsEnding(variant.price, ending)) {
      errors.push(
        `variant ${variant.sku} price ${variant.price} must be ${PRICE_ENDING_TEXT[ending]} (${top})`,
      );
    }
  }
  return errors;
}

/** Rules for one product (seed.md → Full-seed rules). Messages are prefixed with the product handle. */
export function checkProduct(product: SeedProduct): string[] {
  const errors = checkOptions(product);

  const top = topLevelOf(product.category);
  if (top === undefined) {
    errors.push(`category "${product.category}" is not a leaf category`);
  } else {
    if (!BRANDS_BY_CATEGORY[top].includes(product.brand)) {
      errors.push(`brand "${product.brand}" is not allowed in ${top}`);
    }
    errors.push(...checkPrices(product, top));
  }

  for (const variant of product.variants) {
    if (!Number.isInteger(variant.stock) || variant.stock < 0 || variant.stock > 200) {
      errors.push(`variant ${variant.sku} stock ${variant.stock} must be an integer 0-200`);
    }
  }
  if (!Number.isInteger(product.image_count) || product.image_count < 2 || product.image_count > 4) {
    errors.push(`image_count ${product.image_count} must be 2-4`);
  }
  if (product.specs.length < 3 || product.specs.length > 6) {
    errors.push(`has ${product.specs.length} specs; needs 3-6`);
  }
  if (product.specs.some((s) => s.label.trim() === '' || s.value.trim() === '')) {
    errors.push('every spec needs a non-empty label and value');
  }

  const paragraphs = product.description.split('\n\n');
  if (paragraphs.length < 2 || paragraphs.length > 3 || paragraphs.some((p) => p.trim() === '')) {
    errors.push('description must be 2-3 non-empty paragraphs separated by a blank line');
  }
  if (URL_PATTERN.test(product.description)) {
    errors.push('description must not contain URLs');
  }
  if (!isIsoDateInRange(product.released)) {
    errors.push(`released "${product.released}" must be an ISO date within ${RELEASED_FROM}..${RELEASED_TO}`);
  }
  const collections = product.collections ?? [];
  if (collections.length > 1) {
    errors.push(`is in ${collections.length} collections; Medusa allows one`);
  }
  const allowedPercents: readonly number[] = ALLOWED_SALE_PERCENTS;
  if (product.sale_percent !== undefined && !allowedPercents.includes(product.sale_percent)) {
    errors.push(`sale_percent ${product.sale_percent} must be one of ${ALLOWED_SALE_PERCENTS.join(', ')}`);
  }

  return errors.map((e) => `${product.handle}: ${e}`);
}

function countExactly(errors: string[], label: string, actual: number, expected: number): void {
  if (actual !== expected) {
    errors.push(`${label} count is ${actual}; quota is ${expected}`);
  }
}

/**
 * Rules for one top-level category: its FIXTURES plus `products` (the category file). Includes checkProduct for
 * every product. Category-level messages are prefixed with the category handle.
 */
export function checkCategory(handle: TopLevelHandle, products: readonly SeedProduct[]): string[] {
  const q = CATEGORY_QUOTAS[handle];
  const all = [...FIXTURES.filter((f) => topLevelOf(f.category) === handle), ...products];
  const authored = all.filter((p) => !isFixture(p));
  const errors: string[] = [];
  const push = (message: string) => errors.push(`${handle}: ${message}`);

  for (const product of all) {
    errors.push(...checkProduct(product));
  }

  for (const product of products) {
    if (FIXTURE_HANDLE_SET.has(product.handle)) {
      push(`${product.handle} is a fixture handle; fixtures come from fixtures.ts only`);
    }
    if (topLevelOf(product.category) !== handle) {
      push(`${product.handle} is in "${product.category}", not a leaf of ${handle}`);
    }
  }

  if (all.length < q.products.min || all.length > q.products.max) {
    const range =
      q.products.min === q.products.max ? `${q.products.min}` : `${q.products.min}-${q.products.max}`;
    push(`has ${all.length} products; needs ${range}`);
  }
  const leaves = LEAF_CATEGORIES.filter((l) => l.parent.handle === handle);
  for (const leaf of leaves) {
    const count = all.filter((p) => p.category === leaf.handle).length;
    if (count < 5) {
      push(`leaf ${leaf.handle} has ${count} products; needs at least 5`);
    }
  }
  const withVariants = all.filter(hasVariants).length;
  if (withVariants * 10 < all.length * 6) {
    push(`${withVariants} of ${all.length} products have variants; needs at least 60%`);
  }

  countExactly(errors, `${handle}: sale`, all.filter((p) => p.sale_percent !== undefined).length, q.sale);
  countExactly(
    errors,
    `${handle}: featured`,
    all.filter((p) => p.collections?.includes('featured')).length,
    q.featured,
  );
  countExactly(
    errors,
    `${handle}: new-arrivals`,
    all.filter((p) => p.collections?.includes('new-arrivals')).length,
    q.newArrivals,
  );
  countExactly(
    errors,
    `${handle}: fully out of stock`,
    all.filter(isFullyOutOfStock).length,
    q.fullyOutOfStock,
  );

  const variants = all.flatMap((p) => p.variants);
  const outOfStock = variants.filter((v) => v.stock === 0).length;
  if (!within(outOfStock, variants.length, 8, 12)) {
    push(`${outOfStock} of ${variants.length} variants have stock 0; needs 8-12%`);
  }

  const skus = all.flatMap((p) => p.variants.map((v) => v.sku));
  for (const product of authored) {
    for (const variant of product.variants) {
      if (!variant.sku.startsWith(q.skuPrefix)) {
        push(`sku ${variant.sku} must start with ${q.skuPrefix}`);
      }
    }
  }
  for (const sku of duplicates(skus)) {
    push(`sku ${sku} is used more than once`);
  }

  const allowedDates = new Set(allowedReleasedDates(q.releasedResidue));
  for (const product of authored) {
    if (!allowedDates.has(product.released)) {
      push(
        `${product.handle} released ${product.released} is not an allowed date for rank ${q.releasedResidue}`,
      );
    }
    if (product.sort_rank < q.sortRankBase + 1 || product.sort_rank > q.sortRankBase + 99) {
      push(
        `${product.handle} sort_rank ${product.sort_rank} is outside ${q.sortRankBase + 1}-${q.sortRankBase + 99}`,
      );
    }
  }
  for (const date of duplicates(all.map((p) => p.released))) {
    push(`released date ${date} is used more than once`);
  }
  for (const rank of duplicates(authored.map((p) => p.sort_rank))) {
    push(`sort_rank ${rank} is used more than once`);
  }

  for (const product of all) {
    if (!KEBAB_CASE.test(product.handle)) {
      push(`handle "${product.handle}" is not kebab-case`);
    }
  }
  for (const h of duplicates(all.map((p) => p.handle))) {
    push(`handle ${h} is used more than once`);
  }

  return errors;
}

function countWithin(
  errors: string[],
  label: string,
  actual: number,
  range: { min: number; max: number },
): void {
  if (actual < range.min || actual > range.max) {
    errors.push(`catalog: ${label} count is ${actual}; needs ${range.min}-${range.max}`);
  }
}

/** Catalog-wide rules over the whole full-mode product list (fixtures included). */
export function checkCatalog(products: readonly SeedProduct[]): string[] {
  const errors: string[] = [];
  const push = (message: string) => errors.push(`catalog: ${message}`);

  countWithin(errors, 'product', products.length, CATALOG_RANGES.products);
  for (const handle of TOP_LEVEL_HANDLES) {
    const { min, max } = CATEGORY_QUOTAS[handle].products;
    const count = products.filter((p) => topLevelOf(p.category) === handle).length;
    if (count < min || count > max) {
      push(`${handle} has ${count} products; needs ${min === max ? min : `${min}-${max}`}`);
    }
  }

  const withVariants = products.filter(hasVariants).length;
  if (withVariants * 10 < products.length * 6) {
    push(`${withVariants} of ${products.length} products have variants; needs at least 60%`);
  }
  countWithin(
    errors,
    'sale',
    products.filter((p) => p.sale_percent !== undefined).length,
    CATALOG_RANGES.sale,
  );
  countWithin(
    errors,
    'featured',
    products.filter((p) => p.collections?.includes('featured')).length,
    CATALOG_RANGES.featured,
  );
  countWithin(
    errors,
    'new-arrivals',
    products.filter((p) => p.collections?.includes('new-arrivals')).length,
    CATALOG_RANGES.newArrivals,
  );

  const variants = products.flatMap((p) => p.variants);
  const outOfStock = variants.filter((v) => v.stock === 0).length;
  if (!within(outOfStock, variants.length, 8, 12)) {
    push(`${outOfStock} of ${variants.length} variants have stock 0; needs 8-12%`);
  }
  const fullyOut = products.filter(isFullyOutOfStock);
  if (fullyOut.length < CATALOG_RANGES.minFullyOutOfStock) {
    push(
      `${fullyOut.length} products are fully out of stock; needs at least ${CATALOG_RANGES.minFullyOutOfStock}`,
    );
  }
  if (!fullyOut.some((p) => p.handle === 'zephyr-desk-fan')) {
    push('zephyr-desk-fan must be fully out of stock');
  }

  for (const value of duplicates(products.map((p) => p.handle))) {
    push(`handle ${value} is used more than once`);
  }
  for (const value of duplicates(products.map((p) => p.title))) {
    push(`title "${value}" is used more than once`);
  }
  for (const value of duplicates(variants.map((v) => v.sku))) {
    push(`sku ${value} is used more than once`);
  }
  for (const value of duplicates(products.map((p) => p.released))) {
    push(`released date ${value} is used more than once`);
  }

  for (const fixture of FIXTURES) {
    const found = products.find((p) => p.handle === fixture.handle);
    if (!found) {
      push(`fixture ${fixture.handle} is missing`);
    } else if (!isDeepStrictEqual(found, fixture)) {
      push(`fixture ${fixture.handle} differs from fixtures.ts`);
    }
  }

  return errors;
}
