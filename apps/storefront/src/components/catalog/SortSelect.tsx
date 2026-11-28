'use client';

import { Select } from '@hire-stella/ui';
import type { CatalogSort } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import type { ChangeEvent } from 'react';

/** Display labels for every catalog sort, in the order the listing offers them. */
export const SORT_LABELS: Record<CatalogSort, string> = {
  featured: 'Featured',
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name_asc: 'Name: A-Z',
};

export interface SortSelectOption {
  value: CatalogSort;
  label: string;
  /** Precomputed listing URL for this sort (page reset), built by the server caller. */
  href: string;
}

export interface SortSelectProps {
  /** The sort currently applied to the listing. */
  value: CatalogSort;
  options: SortSelectOption[];
  /**
   * The other current listing params as `[name, value]` pairs, excluding `page` and `sort`, so the no-JS GET form
   * keeps filters when it submits. The caller (the listing page, on the server) builds them from the parsed params
   * via `@/lib/search-params`; repeated params (e.g. several `brand`s) are separate pairs.
   */
  hiddenParams: [string, string][];
}

/**
 * Listing sort control. With JavaScript, changing the selection navigates to that option's precomputed `href`
 * without scrolling. Without JavaScript, it is a plain GET form: `sort` plus the hidden params, submitted by a
 * visually hidden "Apply sort" button (shown when focused by keyboard).
 */
export function SortSelect({ value, options, hiddenParams }: SortSelectProps) {
  const router = useRouter();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const option = options.find((candidate) => candidate.value === event.target.value);
    if (!option || option.value === value) return;
    router.push(option.href, { scroll: false });
  }

  return (
    <form method="get" className="flex items-end gap-2">
      {hiddenParams.map(([name, paramValue]) => (
        <input key={`${name}=${paramValue}`} type="hidden" name={name} value={paramValue} />
      ))}
      <Select
        key={value}
        label="Sort by"
        name="sort"
        density="product"
        defaultValue={value}
        onChange={handleChange}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <button
        type="submit"
        className="hs-btn hs-btn--secondary hs-btn--product sr-only focus-visible:not-sr-only"
      >
        Apply sort
      </button>
    </form>
  );
}
