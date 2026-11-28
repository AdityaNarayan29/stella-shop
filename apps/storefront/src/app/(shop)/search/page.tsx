import { Text } from '@hire-stella/ui';
import {
  CATALOG_DEFAULT_PAGE_SIZE,
  type CatalogResponse,
  type CollectionHandle,
  type ListingParams,
  routes,
} from '@stella-shop/contracts';
import type { Metadata } from 'next';
import { cache } from 'react';
import type { ListingEmptyCategory } from '@/components/catalog/ListingEmptyState';
import { ListingEmptyState } from '@/components/catalog/ListingEmptyState';
import { ListingView } from '@/components/catalog/ListingView';
import { getCategory, listCatalog, listCategories } from '@/lib/data';
import {
  parseListingParams,
  type RawSearchParams,
  toCatalogQuery,
  toListingQuery,
} from '@/lib/search-params';

/** Path of the search page without a query, the same derivation as the header SearchField. */
const SEARCH_PATH = routes.search('').split('?')[0] ?? '/search';

const PROMPT_TITLE = 'Search';

const COLLECTION_TITLES: Record<CollectionHandle, string> = {
  featured: 'Featured',
  'new-arrivals': 'New arrivals',
};

interface SearchPageProps {
  searchParams: Promise<RawSearchParams>;
}

type SearchState =
  | { kind: 'prompt'; title: string }
  | {
      kind: 'results';
      title: string;
      listing: ListingParams;
      response: CatalogResponse;
      emptyCategories: ListingEmptyCategory[];
    };

/** No query and nothing that scopes a list: the page asks for a search instead of listing everything (PRD F3). */
function isPrompt(listing: ListingParams): boolean {
  return !listing.q && !listing.collection && !listing.on_sale && !listing.category;
}

/** `N products`, with the singular for exactly one (same wording as CategoryHeader). */
function productCount(total: number): string {
  return `${total} ${total === 1 ? 'product' : 'products'}`;
}

async function titleFor(listing: ListingParams): Promise<string> {
  if (listing.q) return `Results for “${listing.q}”`;
  if (listing.collection) return COLLECTION_TITLES[listing.collection];
  if (listing.on_sale) return 'On sale';
  if (listing.category) return (await getCategory(listing.category))?.name ?? PROMPT_TITLE;
  return PROMPT_TITLE;
}

/**
 * One backend read per URL, shared by generateMetadata and the page. Keyed by the canonical query string so both
 * callers hit the same cache entry. An unknown category (listCatalog → null) is dropped, never an error page.
 */
const loadSearch = cache(async (query: string): Promise<SearchState> => {
  let listing = parseListingParams(new URLSearchParams(query));
  if (isPrompt(listing)) return { kind: 'prompt', title: PROMPT_TITLE };

  const categoriesPromise = listCategories();
  let response = await listCatalog(toCatalogQuery(listing, {}));
  if (response === null && listing.category) {
    const { category: _dropped, ...rest } = listing;
    listing = rest;
    if (isPrompt(listing)) return { kind: 'prompt', title: PROMPT_TITLE };
    response = await listCatalog(toCatalogQuery(listing, {}));
  }
  if (response === null) {
    // Only reachable if the backend 404s a request without a category; show it as an empty listing.
    response = {
      products: [],
      page: 1,
      page_size: CATALOG_DEFAULT_PAGE_SIZE,
      total: 0,
      total_pages: 0,
      facets: { brands: [], price: null, categories: [] },
      category: null,
    };
  }

  const [categories, title] = await Promise.all([categoriesPromise, titleFor(listing)]);
  return {
    kind: 'results',
    title,
    listing,
    response,
    emptyCategories: categories.map(({ handle, name }) => ({ handle, name })),
  };
});

async function resolve(searchParams: SearchPageProps['searchParams']): Promise<SearchState> {
  return loadSearch(toListingQuery(parseListingParams(await searchParams)));
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const state = await resolve(searchParams);
  return {
    title: state.title,
    robots: { index: false, follow: true },
  };
}

/** PRD F3: query search, collection and on-sale lists, and a prompt when there is nothing to search for. */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const state = await resolve(searchParams);

  if (state.kind === 'prompt') {
    return (
      <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <Text as="h1" variant="h2" className="font-display">
          {state.title}
        </Text>
        <ListingEmptyState variant="search-prompt" />
      </div>
    );
  }

  const header = (
    <header className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
      <Text as="h1" variant="h2" className="font-display min-w-0 break-words">
        {state.title}
      </Text>
      <Text as="p" variant="body" tone="muted">
        {productCount(state.response.total)}
      </Text>
    </header>
  );

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col px-4 py-8 sm:px-6 lg:px-8">
      <ListingView
        basePath={SEARCH_PATH}
        params={state.listing}
        response={state.response}
        header={header}
        showCategoryFacet
        emptyCategories={state.emptyCategories}
      />
    </div>
  );
}
