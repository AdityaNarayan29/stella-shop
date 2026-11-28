import type { Logger, MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';
import { catalogForMode } from '../seed-data';
import { seedCategories } from './catalog/categories';
import { seedCollections } from './catalog/collections';
import { seedSalePriceList } from './catalog/price-list';
import { seedProducts } from './catalog/products';
import type { CommerceSetup } from './commerce';

type SeedMode = import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }}).SeedMode;

export interface CatalogSeedResult {
  categories: number;
  collections: number;
  products: number;
  /** Images uploaded by this run (0 when every image_version is unchanged). */
  uploads: number;
  salePriceListId: string;
}

/**
 * Catalog step of the seed (contracts/seed.md): category tree, collections, fixture products (plus the mock catalog
 * in full mode, from E3) and the "Weekend deals" sale price list. Idempotent: everything is upserted by handle,
 * sku or title, and images are uploaded only when their image_version changes.
 */
export async function seedCatalog(
  container: MedusaContainer,
  commerce: CommerceSetup,
  mode: SeedMode,
): Promise<CatalogSeedResult> {
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER);
  const catalog = catalogForMode(mode);

  const categories = await seedCategories(container, catalog.categories);
  const collectionIds = await seedCollections(container, catalog.collections);
  const products = await seedProducts(container, catalog.products, {
    commerce,
    categoryIds: categories.ids,
    collectionIds,
  });
  const salePriceListId = await seedSalePriceList(container, catalog.salePriceList, products.variantIds);

  const uploads = categories.uploads + products.uploads;
  logger.info(`seed: catalog ready (${uploads} images uploaded)`);
  return {
    categories: categories.ids.size,
    collections: collectionIds.size,
    products: catalog.products.length,
    uploads,
    salePriceListId,
  };
}
