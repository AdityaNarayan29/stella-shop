import { type ListingParams, routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { CategoryHeader } from '@/components/catalog/CategoryHeader';
import { ListingView } from '@/components/catalog/ListingView';
import { getCategory, listCatalog } from '@/lib/data';
import { parseListingParams, type RawSearchParams, toCatalogQuery } from '@/lib/search-params';

interface CategoryPageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<RawSearchParams>;
}

/** One category lookup per request handle, shared by generateMetadata and the page. */
const loadCategory = cache((handle: string) => getCategory(handle));

/** Listing params for /c/[handle]: q, category and collection are /search-only, so they are dropped. */
function categoryListingParams(raw: RawSearchParams): ListingParams {
  const { q: _q, category: _category, collection: _collection, ...listing } = parseListingParams(raw);
  return listing;
}

/** The category path plus `?page=N` past page 1. Filters and sort never reach the canonical URL. */
function canonicalFor(handle: string, page: number | undefined): string {
  const base = routes.category(handle);
  return page !== undefined && page > 1 ? `${base}?page=${page}` : base;
}

export async function generateMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const [{ handle }, raw] = await Promise.all([params, searchParams]);
  const category = await loadCategory(handle);
  // The page itself calls notFound() for an unknown handle.
  if (!category) return {};

  const canonical = canonicalFor(category.handle, categoryListingParams(raw).page);
  const description = category.description ?? undefined;
  return {
    // The root layout's '%s | Stella Shop' template adds the site name.
    title: category.name,
    ...(description ? { description } : {}),
    alternates: { canonical },
    robots: { index: true },
    openGraph: {
      type: 'website',
      title: `${category.name} | Stella Shop`,
      ...(description ? { description } : {}),
      url: canonical,
    },
  };
}

/** PRD F2: a category listing with breadcrumbs, subcategory chips, filters, sort and pagination in the URL. */
export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ handle }, raw] = await Promise.all([params, searchParams]);
  const listing = categoryListingParams(raw);

  const category = await loadCategory(handle);
  if (!category) notFound();

  const response = await listCatalog(toCatalogQuery(listing, { category: category.handle }));
  if (!response) notFound();

  const parentHandle = category.parent_handle ?? response.category?.parent_handle ?? null;
  const parent = parentHandle ? await loadCategory(parentHandle) : null;

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <ListingView
        basePath={routes.category(category.handle)}
        params={listing}
        response={response}
        header={
          <CategoryHeader
            category={category}
            parent={parent ? { handle: parent.handle, name: parent.name } : null}
            total={response.total}
          />
        }
      />
    </div>
  );
}
