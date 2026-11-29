import { EmptyState } from '@hire-stella/ui';
import { CATALOG_SORTS, type CatalogResponse, type ListingParams } from '@stella-shop/contracts';
import { FilterX } from 'lucide-react';
import type { ReactNode } from 'react';
import { PaginationLinks } from '@/components/common/PaginationLinks';
import {
  clearFilters,
  hasActiveFilters,
  listingHref,
  toListingQuery,
  withPage,
  withSort,
} from '@/lib/search-params';
import { FilterDrawer } from './FilterDrawer';
import { type ListingEmptyCategory, ListingEmptyState } from './ListingEmptyState';
import { ProductGrid } from './ProductGrid';
import { SortSelect, type SortSelectOption } from './SortSelect';
import { SORT_LABELS } from './sort-labels';

export interface ListingViewProps {
  /** Listing path without a query: `/c/<handle>` or `/search`. */
  basePath: string;
  /** The parsed listing params of the current URL. */
  params: ListingParams;
  response: CatalogResponse;
  /** Rendered above the listing: CategoryHeader or the search title (owns the result count). */
  header: ReactNode;
  /** Show the top-level category facet in the filter panel (/search). */
  showCategoryFacet?: boolean;
  /** Category links offered when a search finds nothing. */
  emptyCategories?: ListingEmptyCategory[];
}

/** Number of active filters, for the mobile Filters badge: each brand, price (once), in stock, on sale. */
export function activeFilterCount(params: ListingParams): number {
  const price = params.price_min !== undefined || params.price_max !== undefined ? 1 : 0;
  return (params.brand?.length ?? 0) + price + (params.in_stock ? 1 : 0) + (params.on_sale ? 1 : 0);
}

/** Sort options with their page-reset hrefs, in CATALOG_SORTS order. */
export function sortOptions(basePath: string, params: ListingParams): SortSelectOption[] {
  return CATALOG_SORTS.map((sort) => ({
    value: sort,
    label: SORT_LABELS[sort],
    href: listingHref(basePath, withSort(params, sort)),
  }));
}

/** The current params as `[name, value]` pairs for the no-JS sort form, without `sort` and `page`. */
export function sortHiddenParams(params: ListingParams): [string, string][] {
  return [...new URLSearchParams(toListingQuery(params))].filter(
    ([name]) => name !== 'sort' && name !== 'page',
  );
}

function ListingResults({
  basePath,
  params,
  response,
  emptyCategories,
}: Pick<ListingViewProps, 'basePath' | 'params' | 'response' | 'emptyCategories'>) {
  if (response.products.length > 0) {
    return (
      <div className="grid gap-8">
        <ProductGrid products={response.products} label="Products" priorityCount={4} />
        <PaginationLinks
          page={response.page}
          pageCount={response.total_pages}
          hrefFor={(page) => listingHref(basePath, withPage(params, page))}
        />
      </div>
    );
  }
  if (response.total > 0) {
    return (
      <ListingEmptyState variant="past-end" firstPageHref={listingHref(basePath, withPage(params, 1))} />
    );
  }
  if (hasActiveFilters(params)) {
    return <ListingEmptyState variant="no-match" clearHref={listingHref(basePath, clearFilters(params))} />;
  }
  if (params.q) {
    return <ListingEmptyState variant="no-results" query={params.q} categories={emptyCategories ?? []} />;
  }
  return (
    <EmptyState icon={<FilterX strokeWidth={1.5} aria-hidden />} title="No products match these filters." />
  );
}

/**
 * Shared listing layout for /c/[handle] and /search (PRD F2/F3), so both behave identically. Server component:
 * every URL is precomputed here and only plain data reaches the client FilterDrawer and SortSelect.
 * Mobile: a toolbar row (Filters button, sort) above the results. From 1024 px: filter sidebar at the inline
 * start, sort and results at the inline end. A search with no results shows only its empty state.
 */
export function ListingView({
  basePath,
  params,
  response,
  header,
  showCategoryFacet = false,
  emptyCategories,
}: ListingViewProps) {
  const noSearchResults = response.total === 0 && Boolean(params.q) && !hasActiveFilters(params);
  const results = (
    <section aria-label="Products" className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-2">
      <ListingResults
        basePath={basePath}
        params={params}
        response={response}
        emptyCategories={emptyCategories}
      />
    </section>
  );

  return (
    <div className="grid min-w-0 gap-6">
      {header}
      {noSearchResults ? (
        <div>{results}</div>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:[&>aside]:col-start-1 lg:[&>aside]:row-span-2 lg:[&>aside]:row-start-1">
          <FilterDrawer
            basePath={basePath}
            params={params}
            facets={response.facets}
            showCategoryFacet={showCategoryFacet}
            activeCount={activeFilterCount(params)}
          />
          <div className="col-start-2 row-start-1 min-w-0 justify-self-end">
            <SortSelect
              value={params.sort ?? 'featured'}
              options={sortOptions(basePath, params)}
              hiddenParams={sortHiddenParams(params)}
            />
          </div>
          {results}
        </div>
      )}
    </div>
  );
}
