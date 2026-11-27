import { CATEGORIES } from './categories';
import { COLLECTIONS, type SeedCollection } from './collections';
import { FIXTURES } from './fixtures';
import { type SeedPriceList, weekendDeals } from './price-lists';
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

/** Products per seed mode. Until E3 (Mock catalog) adds its products, full is the fixtures too. */
const PRODUCTS_BY_MODE: Record<SeedMode, readonly SeedProduct[]> = {
  minimal: FIXTURES,
  full: FIXTURES,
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
