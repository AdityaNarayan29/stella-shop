import type { MedusaContainer } from '@medusajs/framework/types';
import type { CommerceSetup } from './commerce';

type SeedMode = import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }}).SeedMode;

export interface CatalogSeedResult {
  categories: number;
  collections: number;
  products: number;
}

/**
 * Catalog step of the seed: category tree, collections, sale price list, fixture products and, in full mode, the
 * mock catalog. E1-T6 fills this in; until then it creates nothing.
 */
export async function seedCatalog(
  _container: MedusaContainer,
  _commerce: CommerceSetup,
  _mode: SeedMode,
): Promise<CatalogSeedResult> {
  return { categories: 0, collections: 0, products: 0 };
}
