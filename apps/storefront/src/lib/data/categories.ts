import 'server-only';
import {
  CACHE_TAGS,
  CATALOG_REVALIDATE_SECONDS,
  type GetCategory,
  type ListCategories,
} from '@stella-shop/contracts';
import { findCategory, type MedusaCategory, toCategoryTree } from '@/lib/medusa/mappers/category';
import { sdk } from '@/lib/medusa/sdk';

const CATEGORY_FIELDS = 'id,handle,name,description,rank,parent_category_id,metadata,*category_children';

export const listCategories: ListCategories = async () => {
  const { product_categories } = await sdk.client.fetch<{ product_categories: MedusaCategory[] }>(
    '/store/product-categories',
    {
      query: { include_descendants_tree: true, fields: CATEGORY_FIELDS, limit: 100 },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.categories] },
    },
  );
  return toCategoryTree(product_categories ?? []);
};

/** Looks the handle up in the (cached) tree, so parent_handle and child order match listCategories. */
export const getCategory: GetCategory = async (handle) => findCategory(await listCategories(), handle);
