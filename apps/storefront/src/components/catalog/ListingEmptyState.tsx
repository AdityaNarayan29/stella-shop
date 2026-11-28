import { EmptyState } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { FilterX, PackageSearch, Search, SearchX } from 'lucide-react';
import Link from 'next/link';

export interface ListingEmptyCategory {
  handle: string;
  name: string;
}

export type ListingEmptyStateProps =
  /** Filters are applied and nothing matches them. */
  | { variant: 'no-match'; clearHref: string }
  /** `page` is beyond the last page of results. */
  | { variant: 'past-end'; firstPageHref: string }
  /** A search query found nothing (PRD F3); `categories` are the 8 top-level categories. */
  | { variant: 'no-results'; query: string; categories: ListingEmptyCategory[] }
  /** /search with no query and no collection/on-sale/category param. */
  | { variant: 'search-prompt' };

const ACTION_LINK_CLASS = 'hs-btn hs-btn--secondary hs-btn--product';
const ICON_PROPS = { strokeWidth: 1.5, 'aria-hidden': true } as const;

/**
 * Empty states for the shared listing view (category and search pages). Server-compatible; every action is a
 * plain link so it works without JavaScript.
 */
export function ListingEmptyState(props: ListingEmptyStateProps) {
  switch (props.variant) {
    case 'no-match':
      return (
        <EmptyState
          icon={<FilterX {...ICON_PROPS} />}
          title="No products match these filters."
          action={
            <Link href={props.clearHref} className={ACTION_LINK_CLASS}>
              Clear filters
            </Link>
          }
        />
      );
    case 'past-end':
      return (
        <EmptyState
          icon={<PackageSearch {...ICON_PROPS} />}
          title="This page is past the end of the results."
          action={
            <Link href={props.firstPageHref} className={ACTION_LINK_CLASS}>
              Go to page 1
            </Link>
          }
        />
      );
    case 'no-results':
      return (
        <EmptyState
          icon={<SearchX {...ICON_PROPS} />}
          title={`No products found for “${props.query}”.`}
          action={
            props.categories.length > 0 ? (
              <ul className="flex flex-wrap justify-center gap-2">
                {props.categories.map((category) => (
                  <li key={category.handle}>
                    <Link href={routes.category(category.handle)} className={ACTION_LINK_CLASS}>
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : undefined
          }
        />
      );
    case 'search-prompt':
      return <EmptyState icon={<Search {...ICON_PROPS} />} title="Type a search to find products." />;
  }
}
