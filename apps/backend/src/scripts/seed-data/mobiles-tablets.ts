import type { SeedProduct } from './types';

/**
 * mobiles-tablets (rank 0) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['mobiles-tablets'] in rules.ts: exactly 28 products including fixtures; 3 sale, 2 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with MT-. Validate with checkCategory('mobiles-tablets', products).
 */
export const products: readonly SeedProduct[] = [];
