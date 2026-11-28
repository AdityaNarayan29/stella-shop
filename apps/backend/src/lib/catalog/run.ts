import { computeFacets } from './facets';
import { applyFilters, matchesQ } from './filter';
import { toCatalogItem } from './map';
import { paginate } from './paginate';
import { sortItems } from './sort';
import type {
  Availability,
  CatalogItem,
  CatalogResponse,
  CatalogRunQuery,
  CatalogSourceProduct,
  CategoryFacetTarget,
} from './types';

/** ARCHITECTURE → Catalog route algorithm, step 5: map → q → facets → filters → sort → paginate. */
export function runCatalog(
  sources: readonly CatalogSourceProduct[],
  availability: Availability,
  query: CatalogRunQuery,
  targets: readonly CategoryFacetTarget[],
): Omit<CatalogResponse, 'category'> {
  const items = sources
    .map((src) => toCatalogItem(src, availability))
    .filter((item): item is CatalogItem => item !== null);
  const searched = items.filter((item) => matchesQ(item, query.filters.q));
  const facets = computeFacets(searched, query.filters, targets);
  const filtered = applyFilters(searched, query.filters);
  const sorted = sortItems(filtered, query.sort);
  return { ...paginate(sorted, query.page, query.page_size), facets };
}
