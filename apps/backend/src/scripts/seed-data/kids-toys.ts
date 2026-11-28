import type { SeedProduct } from './types';

/**
 * kids-toys (rank 5) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['kids-toys'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 1 new-arrivals, 0 fully out of stock;
 * SKUs start with KT-. Validate with checkCategory('kids-toys', products).
 */
export const products: readonly SeedProduct[] = [];
