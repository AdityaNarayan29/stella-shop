import 'server-only';
import {
  CACHE_TAGS,
  CATALOG_PAGE_SIZES,
  CATALOG_REVALIDATE_SECONDS,
  type CatalogPageSize,
  type CatalogQuery,
  type ListCollectionProducts,
  type ListSaleProducts,
  type ProductCard,
} from '@stella-shop/contracts';
import { getRegion } from '@/lib/data/regions';
import { isNotFoundError, toCatalogResponse, toCatalogSearchParams } from '@/lib/medusa/mappers/catalog';
import { sdk } from '@/lib/medusa/sdk';

type CardFilter = Pick<CatalogQuery, 'collection' | 'on_sale'>;

const LARGEST_PAGE_SIZE: CatalogPageSize = Math.max(...CATALOG_PAGE_SIZES) as CatalogPageSize;

/** The smallest allowed page size that holds `limit` cards (the largest one when none does). */
function pageSizeFor(limit: number): CatalogPageSize {
  return CATALOG_PAGE_SIZES.find((size) => size >= limit) ?? LARGEST_PAGE_SIZE;
}

/** First page of the catalog route in featured order, cut to `limit` cards. Unknown collection (404) → []. */
async function listCards(filter: CardFilter, limit: number): Promise<ProductCard[]> {
  if (limit <= 0) return [];
  const region = await getRegion();
  try {
    const body = await sdk.client.fetch<unknown>('/store/catalog/products', {
      query: toCatalogSearchParams({
        ...filter,
        region_id: region.id,
        sort: 'featured',
        page: 1,
        page_size: pageSizeFor(limit),
      }),
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.products, CACHE_TAGS.collections] },
    });
    return toCatalogResponse(body).products.slice(0, limit);
  } catch (error) {
    if (isNotFoundError(error)) return [];
    throw error;
  }
}

export const listCollectionProducts: ListCollectionProducts = (handle, limit) =>
  listCards({ collection: handle }, limit);

export const listSaleProducts: ListSaleProducts = (limit) => listCards({ on_sale: true }, limit);
