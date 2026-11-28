import type { SeedProduct } from './types';

/**
 * home-kitchen (rank 2) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['home-kitchen'] in rules.ts: 18-20 products including fixtures; 2 sale, 2 featured, 1 new-arrivals, 1 fully out of stock;
 * SKUs start with HK-. Validate with checkCategory('home-kitchen', products).
 */
export const products: readonly SeedProduct[] = [];
