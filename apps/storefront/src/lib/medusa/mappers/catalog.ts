import {
  CATALOG_DEFAULT_PAGE_SIZE,
  CATALOG_PAGE_SIZES,
  type CatalogFacets,
  type CatalogPageSize,
  type CatalogQuery,
  type CatalogResponse,
  type FacetValue,
  type Money,
  type ProductCard,
} from '@stella-shop/contracts';

/**
 * Mappers for the custom route GET /store/catalog/products (contracts/openapi.yaml → CatalogResponse). The route
 * already answers in the view-model shape, so these copy only the contract's fields (dropping anything extra the
 * backend adds) and fill safe defaults for missing optional parts. Pure: no server-only, no fetching.
 */

type RawRecord = Record<string, unknown>;

const CURRENCY_CODE = 'aed';

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown): RawRecord {
  return isRecord(value) ? value : {};
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isPageSize(value: unknown): value is CatalogPageSize {
  return CATALOG_PAGE_SIZES.some((size) => size === value);
}

/** The catalog query as `sdk.client.fetch` `query` params: booleans as "1" (false omitted), brand as repeated keys. */
export function toCatalogSearchParams(query: CatalogQuery): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (typeof value === 'boolean') {
      if (value) params[key] = '1';
    } else if (Array.isArray(value)) {
      params[key] = value.map(String);
    } else {
      params[key] = String(value);
    }
  }
  return params;
}

function toMoney(raw: unknown): Money {
  return { amount: num(record(raw).amount), currency_code: CURRENCY_CODE };
}

function toMoneyOrNull(raw: unknown): Money | null {
  return isRecord(raw) ? toMoney(raw) : null;
}

/** One catalog item → ProductCard (only the contract's keys; currency is always AED). */
export function toProductCard(raw: unknown): ProductCard {
  const product = record(raw);
  const discount = product.discount_percent;
  return {
    id: str(product.id),
    handle: str(product.handle),
    title: str(product.title),
    subtitle: strOrNull(product.subtitle),
    brand: str(product.brand),
    thumbnail: strOrNull(product.thumbnail),
    price: toMoney(product.price),
    original_price: toMoneyOrNull(product.original_price),
    on_sale: product.on_sale === true,
    discount_percent: typeof discount === 'number' && Number.isFinite(discount) ? discount : null,
    in_stock: product.in_stock === true,
    variant_count: num(product.variant_count, 1),
    default_variant_id: strOrNull(product.default_variant_id),
    category_handle: strOrNull(product.category_handle),
    released: str(product.released),
  };
}

function toFacetValue(raw: unknown): FacetValue {
  const facet = record(raw);
  return { value: str(facet.value), label: str(facet.label), count: num(facet.count) };
}

function toFacets(raw: unknown): CatalogFacets {
  const facets = record(raw);
  const price = isRecord(facets.price) ? { min: num(facets.price.min), max: num(facets.price.max) } : null;
  return {
    brands: list(facets.brands).map(toFacetValue),
    price,
    categories: list(facets.categories).map(toFacetValue),
  };
}

function toCategoryEcho(raw: unknown): CatalogResponse['category'] {
  if (!isRecord(raw)) return null;
  return {
    id: str(raw.id),
    handle: str(raw.handle),
    name: str(raw.name),
    parent_handle: strOrNull(raw.parent_handle),
  };
}

/** The HTTP body of GET /store/catalog/products → CatalogResponse. */
export function toCatalogResponse(raw: unknown): CatalogResponse {
  const body = record(raw);
  return {
    products: list(body.products).map(toProductCard),
    page: num(body.page, 1),
    page_size: isPageSize(body.page_size) ? body.page_size : CATALOG_DEFAULT_PAGE_SIZE,
    total: num(body.total),
    total_pages: num(body.total_pages),
    facets: toFacets(body.facets),
    category: toCategoryEcho(body.category),
  };
}

/** True for a js-sdk FetchError (or any error-like value) with HTTP status 404. */
export function isNotFoundError(error: unknown): boolean {
  return isRecord(error) && error.status === 404;
}
