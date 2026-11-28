/**
 * Listing URL params for /c/[handle] and /search (contract: ListingParams in contracts/src/routes.ts).
 * Pure and isomorphic: used by server pages and client components alike. Every listing URL goes through here.
 */
import {
  CATALOG_DEFAULT_PAGE_SIZE,
  CATALOG_MAX_BRANDS,
  CATALOG_MAX_QUERY_LENGTH,
  CATALOG_SORTS,
  type CatalogQuery,
  type CatalogSort,
  COLLECTION_HANDLES,
  type CollectionHandle,
  type ListingParams,
} from '@stella-shop/contracts';

export type RawSearchParams = Record<string, string | string[] | undefined> | URLSearchParams;

/** Highest page number accepted from a URL. */
export const LISTING_MAX_PAGE = 1000;

const DEFAULT_SORT: CatalogSort = 'featured';

function readAll(input: RawSearchParams, key: string): string[] {
  if (input instanceof URLSearchParams) return input.getAll(key);
  const value = Object.hasOwn(input, key) ? input[key] : undefined;
  if (value === undefined || value === null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.filter((item): item is string => typeof item === 'string');
}

function readFirst(input: RawSearchParams, key: string): string | undefined {
  return readAll(input, key)[0];
}

function parsePrice(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

function parsePage(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  if (value < 1 || value > LISTING_MAX_PAGE || value === 1) return undefined;
  return value;
}

function parseFlag(raw: string | undefined): true | undefined {
  return raw === '1' || raw === 'true' ? true : undefined;
}

function parseBrands(raw: string[]): string[] | undefined {
  const trimmed = raw.map((value) => value.trim()).filter((value) => value !== '');
  if (trimmed.length > CATALOG_MAX_BRANDS) return undefined;
  const unique = [...new Set(trimmed)].slice(0, CATALOG_MAX_BRANDS);
  return unique.length > 0 ? unique : undefined;
}

function isSort(value: string): value is CatalogSort {
  return (CATALOG_SORTS as readonly string[]).includes(value);
}

function isCollection(value: string): value is CollectionHandle {
  return (COLLECTION_HANDLES as readonly string[]).includes(value);
}

/** Drops undefined values and empty brand lists so results compare cleanly. */
function compact(params: ListingParams): ListingParams {
  const out: ListingParams = {};
  for (const [key, value] of Object.entries(params) as [keyof ListingParams, unknown][]) {
    if (value === undefined) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    (out as Record<string, unknown>)[key] = value;
  }
  return out;
}

/** Parses raw URL params into ListingParams. Never throws; invalid values are dropped, defaults omitted. */
export function parseListingParams(input: RawSearchParams): ListingParams {
  try {
    if (input === null || typeof input !== 'object') return {};
    const params: ListingParams = {};

    const q = readFirst(input, 'q')?.trim().slice(0, CATALOG_MAX_QUERY_LENGTH).trim();
    if (q) params.q = q;

    const category = readFirst(input, 'category')?.trim();
    if (category) params.category = category;

    const collection = readFirst(input, 'collection')?.trim();
    if (collection && isCollection(collection)) params.collection = collection;

    const brand = parseBrands(readAll(input, 'brand'));
    if (brand) params.brand = brand;

    let priceMin = parsePrice(readFirst(input, 'price_min'));
    let priceMax = parsePrice(readFirst(input, 'price_max'));
    if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) {
      [priceMin, priceMax] = [priceMax, priceMin];
    }
    if (priceMin !== undefined) params.price_min = priceMin;
    if (priceMax !== undefined) params.price_max = priceMax;

    if (parseFlag(readFirst(input, 'in_stock'))) params.in_stock = true;
    if (parseFlag(readFirst(input, 'on_sale'))) params.on_sale = true;

    const sort = readFirst(input, 'sort')?.trim();
    if (sort && isSort(sort) && sort !== DEFAULT_SORT) params.sort = sort;

    const page = parsePage(readFirst(input, 'page'));
    if (page !== undefined) params.page = page;

    return params;
  } catch {
    return {};
  }
}

/** Serializes params to a query string without the leading '?'; '' when nothing is set. Stable key order. */
export function toListingQuery(params: ListingParams): string {
  const search = new URLSearchParams();
  if (params.q) search.append('q', params.q);
  if (params.category) search.append('category', params.category);
  if (params.collection) search.append('collection', params.collection);
  for (const brand of params.brand ?? []) search.append('brand', brand);
  if (params.price_min !== undefined) search.append('price_min', String(params.price_min));
  if (params.price_max !== undefined) search.append('price_max', String(params.price_max));
  if (params.in_stock) search.append('in_stock', '1');
  if (params.on_sale) search.append('on_sale', '1');
  if (params.sort && params.sort !== DEFAULT_SORT) search.append('sort', params.sort);
  if (params.page !== undefined && params.page > 1) search.append('page', String(params.page));
  return search.toString();
}

/** basePath plus '?query' when any param is set. */
export function listingHref(basePath: string, params: ListingParams): string {
  const query = toListingQuery(params);
  return query ? `${basePath}?${query}` : basePath;
}

/** Merges a filter change and resets page (any filter change goes back to page 1). */
export function withFilters(params: ListingParams, patch: Partial<ListingParams>): ListingParams {
  const next = compact({ ...params, ...patch });
  delete next.page;
  return next;
}

/** Sets the sort ('featured' removes it) and resets page. */
export function withSort(params: ListingParams, sort: CatalogSort): ListingParams {
  const next: ListingParams = { ...params };
  if (sort === DEFAULT_SORT) delete next.sort;
  else next.sort = sort;
  delete next.page;
  return next;
}

/** Sets the page (1 removes it). */
export function withPage(params: ListingParams, page: number): ListingParams {
  const next: ListingParams = { ...params };
  if (page > 1) next.page = page;
  else delete next.page;
  return next;
}

/** Removes every filter and the page; keeps sort and the query/scope (q, collection, category). */
export function clearFilters(params: ListingParams): ListingParams {
  return compact({
    q: params.q,
    category: params.category,
    collection: params.collection,
    sort: params.sort,
  });
}

/** True when a brand, price, in-stock or on-sale filter is set. */
export function hasActiveFilters(params: ListingParams): boolean {
  return Boolean(
    (params.brand && params.brand.length > 0) ||
      params.price_min !== undefined ||
      params.price_max !== undefined ||
      params.in_stock ||
      params.on_sale,
  );
}

/** Maps listing params to the ListCatalog input. scope.category (the route's category) wins over params.category. */
export function toCatalogQuery(
  params: ListingParams,
  scope: { category?: string },
): Omit<CatalogQuery, 'region_id'> {
  const query: Omit<CatalogQuery, 'region_id'> = { page_size: CATALOG_DEFAULT_PAGE_SIZE };
  const category = scope.category ?? params.category;
  if (category) query.category = category;
  if (params.collection) query.collection = params.collection;
  if (params.q) query.q = params.q;
  if (params.brand && params.brand.length > 0) query.brand = [...params.brand];
  if (params.price_min !== undefined) query.price_min = params.price_min;
  if (params.price_max !== undefined) query.price_max = params.price_max;
  if (params.in_stock) query.in_stock = true;
  if (params.on_sale) query.on_sale = true;
  if (params.sort) query.sort = params.sort;
  if (params.page !== undefined) query.page = params.page;
  return query;
}
