import type { CatalogFilters, CatalogItem } from './types';

/** Case-insensitive substring match of the trimmed query on title, subtitle, description and brand. */
export function matchesQ(item: CatalogItem, q: string | undefined): boolean {
  const needle = (q ?? '').trim().toLowerCase();
  return needle === '' || item.searchText.includes(needle);
}

/** Exact, case-sensitive brand membership; no brands means no filter. */
export function matchesBrand(item: CatalogItem, brands: readonly string[] | undefined): boolean {
  return !brands || brands.length === 0 || brands.includes(item.card.brand);
}

/** Inclusive bounds on card.price.amount. */
export function matchesPrice(item: CatalogItem, min: number | undefined, max: number | undefined): boolean {
  const amount = item.card.price.amount;
  return (min == null || amount >= min) && (max == null || amount <= max);
}

export function matchesInStock(item: CatalogItem, inStock: boolean | undefined): boolean {
  return inStock !== true || item.card.in_stock;
}

export function matchesOnSale(item: CatalogItem, onSale: boolean | undefined): boolean {
  return onSale !== true || item.card.on_sale;
}

export function matchesExcludeId(item: CatalogItem, excludeId: string | undefined): boolean {
  return !excludeId || item.card.id !== excludeId;
}

export interface ApplyFiltersOptions {
  /** Skip one filter (the brand and price facets are computed without their own filter). */
  except?: 'brand' | 'price';
}

/** Applies brand, price, in_stock, on_sale and exclude_id. `q` is applied separately with matchesQ. */
export function applyFilters(
  items: readonly CatalogItem[],
  filters: CatalogFilters,
  options: ApplyFiltersOptions = {},
): CatalogItem[] {
  return items.filter(
    (item) =>
      (options.except === 'brand' || matchesBrand(item, filters.brand)) &&
      (options.except === 'price' || matchesPrice(item, filters.price_min, filters.price_max)) &&
      matchesInStock(item, filters.in_stock) &&
      matchesOnSale(item, filters.on_sale) &&
      matchesExcludeId(item, filters.exclude_id),
  );
}
