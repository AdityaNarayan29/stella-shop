import { SearchField as HsSearchField } from '@hire-stella/ui';
import { CATALOG_MAX_QUERY_LENGTH, routes } from '@stella-shop/contracts';

/** Path of the search page without a query; the GET form adds `?q=`. */
const SEARCH_PATH = routes.search('').split('?')[0];

export interface SearchFieldProps {
  /** Current query, shown on /search. */
  defaultValue?: string;
}

/** Plain GET form to /search?q=…, so search works before (or without) JavaScript. */
export function SearchField({ defaultValue }: SearchFieldProps) {
  return (
    <search className="block w-full">
      <form action={SEARCH_PATH} method="get" className="w-full">
        <HsSearchField
          name="q"
          aria-label="Search products"
          placeholder="Search products"
          defaultValue={defaultValue}
          maxLength={CATALOG_MAX_QUERY_LENGTH}
          enterKeyHint="search"
          autoComplete="off"
          className="w-full"
        />
        <button type="submit" className="sr-only">
          Search
        </button>
      </form>
    </search>
  );
}
