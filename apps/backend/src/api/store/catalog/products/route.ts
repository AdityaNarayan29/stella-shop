import type { MedusaResponse, MedusaStoreRequest } from '@medusajs/framework/http';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';
import { runCatalog } from '../../../../lib/catalog';
import type { CatalogResponse } from '../../../../lib/catalog/types';
import {
  assertRegionExists,
  loadAvailability,
  loadCategoryScope,
  loadProducts,
  loadSalesChannelScope,
  resolveCollectionId,
} from './load';
import type { StoreCatalogProductsQueryType } from './validators';

/** GET /store/catalog/products (contracts/openapi.yaml, CatalogResponse in contracts/src/catalog.ts). Read-only. */
export async function GET(
  req: MedusaStoreRequest<unknown, StoreCatalogProductsQueryType>,
  res: MedusaResponse<CatalogResponse>,
): Promise<void> {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const params = req.validatedQuery;

  const channel = await loadSalesChannelScope(query, req.publishable_key_context?.sales_channel_ids);
  await assertRegionExists(query, params.region_id);
  const scope = await loadCategoryScope(query, params.category);
  const collectionId = params.collection ? await resolveCollectionId(query, params.collection) : null;

  const sources = await loadProducts(query, {
    productIds: channel.productIds,
    regionId: params.region_id,
    categoryIds: scope.categoryIds,
    collectionId,
  });
  const availability = await loadAvailability(query, sources, channel.salesChannelId);

  const result = runCatalog(
    sources,
    availability,
    {
      filters: {
        q: params.q,
        brand: params.brand,
        price_min: params.price_min,
        price_max: params.price_max,
        in_stock: params.in_stock,
        on_sale: params.on_sale,
        exclude_id: params.exclude_id,
      },
      sort: params.sort,
      page: params.page,
      page_size: params.page_size,
    },
    scope.targets,
  );

  res.json({ ...result, category: scope.category });
}
