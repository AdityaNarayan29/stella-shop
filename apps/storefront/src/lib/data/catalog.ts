import 'server-only';
import { CACHE_TAGS, CATALOG_REVALIDATE_SECONDS, type ListCatalog } from '@stella-shop/contracts';
import { getRegion } from '@/lib/data/regions';
import { isNotFoundError, toCatalogResponse, toCatalogSearchParams } from '@/lib/medusa/mappers/catalog';
import { sdk } from '@/lib/medusa/sdk';

/** GET /store/catalog/products for the UAE region. Unknown category or collection (404) → null. */
export const listCatalog: ListCatalog = async (query) => {
  const region = await getRegion();
  try {
    const body = await sdk.client.fetch<unknown>('/store/catalog/products', {
      query: toCatalogSearchParams({ ...query, region_id: region.id }),
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.products] },
    });
    return toCatalogResponse(body);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
};
