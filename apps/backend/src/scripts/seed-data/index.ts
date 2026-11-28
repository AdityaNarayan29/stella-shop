import { products as beautyFragrance } from './beauty-fragrance';
import { CATEGORIES } from './categories';
import { COLLECTIONS, type SeedCollection } from './collections';
import { products as electronics } from './electronics';
import { products as fashion } from './fashion';
import { FIXTURES } from './fixtures';
import { products as grocery } from './grocery';
import { products as homeKitchen } from './home-kitchen';
import { products as kidsToys } from './kids-toys';
import { products as mobilesTablets } from './mobiles-tablets';
import { type SeedPriceList, weekendDeals } from './price-lists';
import { TOP_LEVEL_HANDLES, type TopLevelHandle } from './rules';
import { products as sportsFitness } from './sports-fitness';
import type { SeedCategory, SeedMode, SeedProduct } from './types';

export { CATEGORIES, LEAF_CATEGORIES, type LeafCategory, leafCategory } from './categories';
export { COLLECTIONS, collectionMembers, type SeedCollection } from './collections';
export { FIXTURES } from './fixtures';
export { type SalePrice, type SeedPriceList, salePrice, weekendDeals } from './price-lists';

export interface SeedCatalog {
  categories: readonly SeedCategory[];
  collections: readonly SeedCollection[];
  products: readonly SeedProduct[];
  salePriceList: SeedPriceList;
}

/** The authored products of each top-level category file (fixtures excluded; they live in fixtures.ts). */
export const CATEGORY_PRODUCTS: Record<TopLevelHandle, readonly SeedProduct[]> = {
  'mobiles-tablets': mobilesTablets,
  electronics,
  'home-kitchen': homeKitchen,
  'beauty-fragrance': beautyFragrance,
  fashion,
  'kids-toys': kidsToys,
  'sports-fitness': sportsFitness,
  grocery,
};

const categoryProducts = TOP_LEVEL_HANDLES.flatMap((handle) => CATEGORY_PRODUCTS[handle]);

/**
 * Products per seed mode. minimal = the fixtures; full = the fixtures, then every category file in rank order
 * (E3 Mock catalog). While the category files are empty, full is FIXTURES itself.
 */
const PRODUCTS_BY_MODE: Record<SeedMode, readonly SeedProduct[]> = {
  minimal: FIXTURES,
  full: categoryProducts.length === 0 ? FIXTURES : [...FIXTURES, ...categoryProducts],
};

/** The authored catalog for a seed mode: category tree, collections, products and the sale price list. */
export function catalogForMode(mode: SeedMode): SeedCatalog {
  const products = PRODUCTS_BY_MODE[mode];
  return {
    categories: CATEGORIES,
    collections: COLLECTIONS,
    products,
    salePriceList: weekendDeals(products),
  };
}

/** Product metadata the seed stores: seed_key (= handle, for idempotent upserts), brand, released and specs. */
export function productMetadata(product: SeedProduct): {
  seed_key: string;
  brand: string;
  released: string;
  specs: SeedProduct['specs'];
} {
  return { seed_key: product.handle, brand: product.brand, released: product.released, specs: product.specs };
}
