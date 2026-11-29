import type { CatalogSort } from '@stella-shop/contracts';

/**
 * Display labels for every catalog sort, in the order the listing offers them. Lives outside SortSelect.tsx because
 * that file is 'use client': a Server Component importing a plain value from it gets a client reference, not the
 * object, and every label rendered as undefined.
 */
export const SORT_LABELS: Record<CatalogSort, string> = {
  featured: 'Featured',
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name_asc: 'Name: A-Z',
};
