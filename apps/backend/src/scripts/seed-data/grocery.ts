import type { SeedProduct } from './types';

/**
 * grocery (rank 7) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['grocery'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 1 new-arrivals, 0 fully out of stock;
 * SKUs start with GR-. Validate with checkCategory('grocery', products).
 */
export const products: readonly SeedProduct[] = [];
