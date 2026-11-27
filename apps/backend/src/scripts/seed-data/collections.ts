import { SEED_COMMERCE } from '../../lib/contracts-runtime';
import type { CollectionHandle, SeedProduct } from './types';

export interface SeedCollection {
  handle: CollectionHandle;
  title: string;
}

/** The two collections from SEED_COMMERCE (featured, new-arrivals). */
export const COLLECTIONS: readonly SeedCollection[] = SEED_COMMERCE.collections.map((c) => ({
  handle: c.handle,
  title: c.title,
}));

/** Handles of the products in a collection, in the order given. */
export function collectionMembers(products: readonly SeedProduct[], collection: CollectionHandle): string[] {
  return products.filter((p) => p.collections?.includes(collection)).map((p) => p.handle);
}
