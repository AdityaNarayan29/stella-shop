/*
 * Contract types for the catalog functions. Type-only (resolution-mode import, as in ../contracts-runtime.ts):
 * nothing in src/lib/catalog loads @stella-shop/contracts at runtime.
 */
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type CatalogFacets =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).CatalogFacets;
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type CatalogPageSize =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).CatalogPageSize;
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type CatalogResponse =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).CatalogResponse;
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type CatalogSort =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).CatalogSort;
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type FacetValue =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).FacetValue;
// biome-ignore format: Biome reflows import attributes in type imports into syntax tsc rejects
export type ProductCard =
  import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' } }).ProductCard;

export interface CatalogSourceVariant {
  id: string;
  manage_inventory: boolean;
  calculated_price: {
    calculated_amount: number | null;
    original_amount: number | null;
    currency_code: string;
  } | null;
}

/** A product as the catalog route loads it with query.graph (ARCHITECTURE → Catalog route algorithm, step 3). */
export interface CatalogSourceProduct {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  thumbnail: string | null;
  metadata: Record<string, unknown> | null;
  collection_id: string | null;
  categories: Array<{ handle: string }>;
  variants: CatalogSourceVariant[];
}

/** Variant id → available quantity, as returned by getVariantAvailability. */
export type Availability = Record<string, number>;

/** Internal working item; never returned over HTTP. */
export interface CatalogItem {
  card: ProductCard;
  sortRank: number;
  searchText: string;
}

/** A category facet bucket: the category itself plus all its descendants, given in display (rank) order. */
export interface CategoryFacetTarget {
  handle: string;
  name: string;
  handles: Set<string>;
}

/** The validated query minus region_id, category, collection, page, page_size and sort. */
export interface CatalogFilters {
  q?: string;
  brand?: string[];
  price_min?: number;
  price_max?: number;
  in_stock?: boolean;
  on_sale?: boolean;
  exclude_id?: string;
}

export interface CatalogRunQuery {
  filters: CatalogFilters;
  sort: CatalogSort;
  page: number;
  page_size: CatalogPageSize;
}
