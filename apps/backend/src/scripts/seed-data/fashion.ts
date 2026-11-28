import type { SeedProduct } from './types';

/**
 * fashion (rank 4) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['fashion'] in rules.ts: 18-20 products including fixtures; 3 sale, 1 featured, 2 new-arrivals, 1 fully out of stock;
 * SKUs start with FA-. Validate with checkCategory('fashion', products).
 */
export const products: readonly SeedProduct[] = [];
