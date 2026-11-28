import 'server-only';
import {
  CACHE_TAGS,
  CATALOG_REVALIDATE_SECONDS,
  type GetProduct,
  type ListRelatedProducts,
} from '@stella-shop/contracts';
import { listCatalog } from '@/lib/data/catalog';
import { listCategories } from '@/lib/data/categories';
import { getRegion } from '@/lib/data/regions';
import { PRODUCT_FIELDS, toProductDetail } from '@/lib/medusa/mappers/product';
import { sdk } from '@/lib/medusa/sdk';

/** Related products come from the first catalog page; 12 is the smallest page size the route accepts. */
const RELATED_PAGE_SIZE = 12;

/**
 * GET /store/products?handle=… for the UAE region (calculated prices + stock). Unknown handle → null; other
 * failures throw. The category tree (cached) resolves the breadcrumb parent the Store API does not expand.
 */
export const getProduct: GetProduct = async (handle) => {
  const region = await getRegion();
  const [body, categories] = await Promise.all([
    sdk.client.fetch<unknown>('/store/products', {
      query: { handle, region_id: region.id, fields: PRODUCT_FIELDS, limit: 1 },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.products] },
    }),
    listCategories(),
  ]);
  return toProductDetail(body, categories);
};

/** Up to `limit` other products from the product's leaf category, featured order. */
export const listRelatedProducts: ListRelatedProducts = async (product, limit) => {
  if (!product.category || limit <= 0) return [];
  const response = await listCatalog({
    category: product.category.handle,
    exclude_id: product.id,
    sort: 'featured',
    page: 1,
    page_size: RELATED_PAGE_SIZE,
  });
  return response ? response.products.slice(0, limit) : [];
};
