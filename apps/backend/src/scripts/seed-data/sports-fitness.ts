import type { SeedProduct } from './types';

/**
 * sports-fitness (rank 6) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['sports-fitness'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with SF-. Validate with checkCategory('sports-fitness', products).
 */
export const products: readonly SeedProduct[] = [];
