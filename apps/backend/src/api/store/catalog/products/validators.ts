import { z } from 'zod';
import {
  CATALOG_DEFAULT_PAGE_SIZE,
  CATALOG_MAX_BRANDS,
  CATALOG_MAX_QUERY_LENGTH,
  CATALOG_PAGE_SIZES,
  CATALOG_SORTS,
} from '../../../../lib/contracts-runtime';

/**
 * Query of GET /store/catalog/products (contracts/openapi.yaml, CatalogQuery in contracts/src/catalog.ts).
 *
 * Values arrive as qs parsed them: strings, or string arrays for repeated keys. Unknown keys are rejected
 * (Medusa's validateAndTransformQuery makes the schema strict anyway). Unknown category/collection handles are
 * not a validation error: the route answers 404.
 */

const nonEmptyString = z.string().min(1);

/** Accepts "1"/"true" and "0"/"false"; anything else is invalid. */
const queryBoolean = z
  .enum(['1', 'true', '0', 'false'])
  .transform((value) => value === '1' || value === 'true');

/** A non-negative finite number sent as a string (an empty string is invalid, not 0). */
const queryPrice = z
  .union([z.number(), z.string().trim().min(1)])
  .pipe(z.coerce.number<string | number>().min(0));

/** qs gives a plain string for a single `brand=` key and an array for repeated keys. */
const queryBrands = z
  .union([z.string(), z.array(z.string())])
  .transform((value) => (Array.isArray(value) ? value : [value]))
  .pipe(z.array(z.string()).max(CATALOG_MAX_BRANDS));

export const StoreCatalogProductsQuery = z
  .strictObject({
    region_id: nonEmptyString,
    category: nonEmptyString.optional(),
    collection: nonEmptyString.optional(),
    exclude_id: nonEmptyString.optional(),
    q: z.string().trim().min(1).max(CATALOG_MAX_QUERY_LENGTH).optional(),
    brand: queryBrands.optional(),
    price_min: queryPrice.optional(),
    price_max: queryPrice.optional(),
    in_stock: queryBoolean.optional(),
    on_sale: queryBoolean.optional(),
    sort: z.enum(CATALOG_SORTS).default('featured'),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    page_size: z.coerce.number().pipe(z.literal(CATALOG_PAGE_SIZES)).default(CATALOG_DEFAULT_PAGE_SIZE),
  })
  .refine(
    (query) =>
      query.price_min === undefined || query.price_max === undefined || query.price_max >= query.price_min,
    { path: ['price_max'], message: 'price_max must be greater than or equal to price_min' },
  );

export type StoreCatalogProductsQueryType = z.infer<typeof StoreCatalogProductsQuery>;
