/**
 * Custom backend route: GET /store/catalog/products
 * Full HTTP spec: contracts/openapi.yaml. Backend validates the query with zod mirroring these types.
 */
import type { ProductCard } from './domain';

export const CATALOG_SORTS = ['featured', 'newest', 'price_asc', 'price_desc', 'name_asc'] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

/** The storefront always uses the default (24) on listing pages; 12 is used by home rows / related products. */
export const CATALOG_PAGE_SIZES = [12, 24, 48] as const;
export type CatalogPageSize = (typeof CATALOG_PAGE_SIZES)[number];
export const CATALOG_DEFAULT_PAGE_SIZE: CatalogPageSize = 24;
/** Safety cap: the route loads at most this many products per request (whole catalog is ~170). */
export const CATALOG_SCAN_CAP = 1000;
export const CATALOG_MAX_QUERY_LENGTH = 100;
export const CATALOG_MAX_BRANDS = 20;

/**
 * Query parameters as sent over HTTP (booleans as "1"/"true", arrays as repeated keys `brand=a&brand=b`).
 * `category`, `collection` and `q` are all optional and combine with AND; with none, all published products are listed.
 */
export interface CatalogQuery {
  /** Required. The UAE region id; used for calculated prices. */
  region_id: string;
  /** Category handle; includes products of all descendant categories. Unknown handle → 404. */
  category?: string;
  /** Collection handle, e.g. "featured" | "new-arrivals". Unknown → 404. */
  collection?: string;
  /** Free text, trimmed, 1–100 chars; matches title, subtitle, description, brand (case-insensitive). */
  q?: string;
  /** Brand names (exact, case-sensitive as seeded), max 20. */
  brand?: string[];
  /** Inclusive bounds on ProductCard.price.amount (AED, major units). */
  price_min?: number;
  price_max?: number;
  in_stock?: boolean;
  on_sale?: boolean;
  /** Exclude one product (used for "related products"). */
  exclude_id?: string;
  /** Default 'featured'. featured = metadata.sort_rank asc, then metadata.released desc, then id. */
  sort?: CatalogSort;
  /** 1-based, default 1. A page beyond the last returns an empty `products` array with correct totals. */
  page?: number;
  /** Default 24. */
  page_size?: CatalogPageSize;
}

export interface FacetValue {
  value: string;
  label: string;
  count: number;
}

export interface CatalogFacets {
  /** Counts over the result set with every filter applied EXCEPT brand. Sorted by label. */
  brands: FacetValue[];
  /** Min/max of ProductCard.price over the result set with every filter EXCEPT price. null when empty. */
  price: { min: number; max: number } | null;
  /**
   * Direct child categories of `category` (or top-level categories when no category is given, e.g. search),
   * with counts over the result set with every filter applied. Categories with count 0 are omitted.
   */
  categories: FacetValue[]; // value = category handle, label = name
}

export interface CatalogResponse {
  products: ProductCard[];
  page: number;
  page_size: CatalogPageSize;
  total: number;
  total_pages: number; // 0 when total is 0
  facets: CatalogFacets;
  /** Echo of the resolved category, null when not filtering by category. */
  category: { id: string; handle: string; name: string; parent_handle: string | null } | null;
}

/** Medusa error body for 400/404 (and every Store API error). See ERROR_MAPPING in storefront-data.ts. */
export interface MedusaErrorBody {
  type: 'invalid_data' | 'not_found' | 'unexpected_state' | 'unauthorized' | string;
  message: string;
}
