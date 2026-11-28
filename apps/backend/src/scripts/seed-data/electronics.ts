import type { SeedProduct } from './types';

/**
 * electronics (rank 1) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['electronics'] in rules.ts: 18-20 products including fixtures; 3 sale, 2 featured, 1 new-arrivals, 1 fully out of stock;
 * SKUs start with EL-. Validate with checkCategory('electronics', products).
 */
export const products: readonly SeedProduct[] = [];
