import type { SeedProduct } from './types';

/**
 * beauty-fragrance (rank 3) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['beauty-fragrance'] in rules.ts: 18-20 products including fixtures; 3 sale, 1 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with BF-. Validate with checkCategory('beauty-fragrance', products).
 */
export const products: readonly SeedProduct[] = [];
