import { applyFilters } from './filter';
import type { CatalogFacets, CatalogFilters, CatalogItem, CategoryFacetTarget, FacetValue } from './types';

const labelCollator = new Intl.Collator('en');

/** Facets over items that already passed `q` (see CatalogFacets in contracts/src/catalog.ts). */
export function computeFacets(
  items: readonly CatalogItem[],
  filters: CatalogFilters,
  targets: readonly CategoryFacetTarget[],
): CatalogFacets {
  const brandCounts = new Map<string, number>();
  for (const item of applyFilters(items, filters, { except: 'brand' })) {
    const brand = item.card.brand;
    if (brand !== '') brandCounts.set(brand, (brandCounts.get(brand) ?? 0) + 1);
  }
  const brands: FacetValue[] = [...brandCounts]
    .map(([brand, count]) => ({ value: brand, label: brand, count }))
    .sort((a, b) => labelCollator.compare(a.label, b.label));

  let price: CatalogFacets['price'] = null;
  for (const item of applyFilters(items, filters, { except: 'price' })) {
    const amount = item.card.price.amount;
    price = price
      ? { min: Math.min(price.min, amount), max: Math.max(price.max, amount) }
      : { min: amount, max: amount };
  }

  const filtered = applyFilters(items, filters);
  const categories: FacetValue[] = [];
  for (const target of targets) {
    const count = filtered.filter(
      (item) => item.card.category_handle != null && target.handles.has(item.card.category_handle),
    ).length;
    if (count > 0) categories.push({ value: target.handle, label: target.name, count });
  }

  return { brands, price, categories };
}
