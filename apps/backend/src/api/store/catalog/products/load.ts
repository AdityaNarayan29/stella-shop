import type { RemoteQueryFunction } from '@medusajs/framework/types';
import { getVariantAvailability, MedusaError, QueryContext } from '@medusajs/framework/utils';
import type {
  Availability,
  CatalogResponse,
  CatalogSourceProduct,
  CategoryFacetTarget,
} from '../../../../lib/catalog/types';
import { CATALOG_SCAN_CAP } from '../../../../lib/contracts-runtime';

/**
 * Data loading for GET /store/catalog/products (ARCHITECTURE → Catalog route algorithm, steps 1-4). Read-only
 * query.graph calls; everything after loading happens in the pure functions of src/lib/catalog.
 */

export type Query = Omit<RemoteQueryFunction, symbol>;

const CURRENCY_CODE = 'aed';

interface CategoryNode {
  id: string;
  handle: string;
  name: string;
  rank?: number | null;
  category_children?: CategoryNode[] | null;
}

interface CategoryRow extends CategoryNode {
  parent_category?: { handle: string } | null;
}

interface ProductRow {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  thumbnail: string | null;
  metadata: Record<string, unknown> | null;
  collection_id: string | null;
  categories?: Array<{ handle: string } | null> | null;
  variants?: Array<{
    id: string;
    manage_inventory: boolean | null;
    calculated_price?: {
      calculated_amount?: number | string | null;
      original_amount?: number | string | null;
      currency_code?: string | null;
    } | null;
  } | null> | null;
}

export interface SalesChannelScope {
  /** The channel used for stock availability (the key's first channel). */
  salesChannelId: string;
  productIds: string[];
}

export interface CategoryScope {
  /** The category and all its descendants; null when not filtering by category. */
  categoryIds: string[] | null;
  /** Category facet buckets in rank order. */
  targets: CategoryFacetTarget[];
  category: CatalogResponse['category'];
}

/** Step 1: product ids of the publishable key's sales channels. */
export async function loadSalesChannelScope(
  query: Query,
  salesChannelIds: readonly string[] | undefined,
): Promise<SalesChannelScope> {
  const ids = salesChannelIds ?? [];
  const [salesChannelId] = ids;
  if (salesChannelId === undefined) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      'Publishable API key needs to have a sales channel configured',
    );
  }
  const { data } = await query.graph({
    entity: 'product_sales_channel',
    fields: ['product_id'],
    filters: { sales_channel_id: [...ids] },
  });
  const productIds = [...new Set((data as Array<{ product_id: string }>).map((row) => row.product_id))];
  return { salesChannelId, productIds };
}

/** Step 2 (region): unknown region → 404. */
export async function assertRegionExists(query: Query, regionId: string): Promise<void> {
  const { data } = await query.graph({ entity: 'region', fields: ['id'], filters: { id: regionId } });
  if (data.length === 0) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, 'Region not found');
  }
}

function byRank(a: CategoryNode, b: CategoryNode): number {
  return (a.rank ?? 0) - (b.rank ?? 0);
}

function childrenOf(node: CategoryNode): CategoryNode[] {
  return (node.category_children ?? []).filter((child): child is CategoryNode => child != null);
}

/** A facet bucket: the category's own handle plus every loaded descendant handle. */
function toTarget(node: CategoryNode): CategoryFacetTarget {
  const handles = new Set<string>([node.handle]);
  for (const child of childrenOf(node)) {
    for (const handle of toTarget(child).handles) handles.add(handle);
  }
  return { handle: node.handle, name: node.name, handles };
}

function descendantIds(node: CategoryNode): string[] {
  return childrenOf(node).flatMap((child) => [child.id, ...descendantIds(child)]);
}

/** Step 2 (category): resolve the handle to itself plus descendants, and the facet targets. */
export async function loadCategoryScope(query: Query, handle: string | undefined): Promise<CategoryScope> {
  if (handle === undefined) {
    const { data } = await query.graph({
      entity: 'product_category',
      fields: ['id', 'handle', 'name', 'rank', 'category_children.id', 'category_children.handle'],
      filters: { parent_category_id: null },
    });
    const topLevel = [...(data as CategoryNode[])].sort(byRank);
    return { categoryIds: null, targets: topLevel.map(toTarget), category: null };
  }

  const { data } = await query.graph({
    entity: 'product_category',
    fields: [
      'id',
      'handle',
      'name',
      'parent_category.handle',
      'category_children.id',
      'category_children.handle',
      'category_children.name',
      'category_children.rank',
      'category_children.category_children.id',
      'category_children.category_children.handle',
    ],
    filters: { handle },
  });
  const row = (data as CategoryRow[])[0];
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, 'Category not found');
  }
  return {
    categoryIds: [row.id, ...descendantIds(row)],
    targets: childrenOf(row).sort(byRank).map(toTarget),
    category: {
      id: row.id,
      handle: row.handle,
      name: row.name,
      parent_handle: row.parent_category?.handle ?? null,
    },
  };
}

/** Step 2 (collection): resolve the handle to its id; unknown → 404. */
export async function resolveCollectionId(query: Query, handle: string): Promise<string> {
  const { data } = await query.graph({
    entity: 'product_collection',
    fields: ['id'],
    filters: { handle },
  });
  const row = (data as Array<{ id: string }>)[0];
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, 'Collection not found');
  }
  return row.id;
}

function toAmount(value: number | string | null | undefined): number | null {
  if (value == null) return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function toSourceProduct(row: ProductRow): CatalogSourceProduct {
  return {
    id: row.id,
    handle: row.handle,
    title: row.title,
    subtitle: row.subtitle ?? null,
    description: row.description ?? null,
    thumbnail: row.thumbnail ?? null,
    metadata: row.metadata ?? null,
    collection_id: row.collection_id ?? null,
    categories: (row.categories ?? []).flatMap((category) => (category ? [{ handle: category.handle }] : [])),
    variants: (row.variants ?? []).flatMap((variant) => {
      if (!variant) return [];
      const price = variant.calculated_price;
      return [
        {
          id: variant.id,
          manage_inventory: variant.manage_inventory ?? false,
          calculated_price: price
            ? {
                calculated_amount: toAmount(price.calculated_amount),
                original_amount: toAmount(price.original_amount),
                currency_code: price.currency_code ?? CURRENCY_CODE,
              }
            : null,
        },
      ];
    }),
  };
}

export interface LoadProductsInput {
  productIds: readonly string[];
  regionId: string;
  categoryIds: readonly string[] | null;
  collectionId: string | null;
}

/** Step 3: one query.graph on product, priced for the region in AED, at most CATALOG_SCAN_CAP rows. */
export async function loadProducts(query: Query, input: LoadProductsInput): Promise<CatalogSourceProduct[]> {
  if (input.productIds.length === 0) return [];

  const filters: Record<string, unknown> = { id: [...input.productIds], status: 'published' };
  if (input.categoryIds) filters.categories = { id: [...input.categoryIds] };
  if (input.collectionId) filters.collection_id = input.collectionId;

  const { data } = await query.graph({
    entity: 'product',
    fields: [
      'id',
      'handle',
      'title',
      'subtitle',
      'description',
      'thumbnail',
      'metadata',
      'collection_id',
      'categories.handle',
      'variants.id',
      'variants.manage_inventory',
      'variants.calculated_price.*',
    ],
    filters,
    pagination: { take: CATALOG_SCAN_CAP },
    context: {
      variants: {
        calculated_price: QueryContext({ region_id: input.regionId, currency_code: CURRENCY_CODE }),
      },
    },
  });
  return (data as ProductRow[]).map(toSourceProduct);
}

/** Step 4: one availability call for every loaded variant (managed or not; unmanaged ones are ignored later). */
export async function loadAvailability(
  query: Query,
  products: readonly CatalogSourceProduct[],
  salesChannelId: string,
): Promise<Availability> {
  const variantIds = products.flatMap((product) => product.variants.map((variant) => variant.id));
  if (variantIds.length === 0) return {};

  const result = await getVariantAvailability(query, {
    variant_ids: variantIds,
    sales_channel_id: salesChannelId,
  });
  const availability: Availability = {};
  for (const [variantId, entry] of Object.entries(result)) {
    availability[variantId] = entry.availability ?? 0;
  }
  return availability;
}
