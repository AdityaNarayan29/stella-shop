import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';
import { medusaIntegrationTestRunner } from '@medusajs/test-utils';
import { seedCatalog } from '../../src/scripts/seed/catalog';
import { type CommerceSetup, seedCommerce } from '../../src/scripts/seed/commerce';
import { CATEGORIES, CATEGORY_PRODUCTS, catalogForMode, FIXTURES } from '../../src/scripts/seed-data';
import { TOP_LEVEL_HANDLES } from '../../src/scripts/seed-data/rules';

jest.setTimeout(240 * 1000);

// file-local writes public uploads to <cwd>/static (medusa-config sets only backend_url = MEDIA_BASE_URL).
const FIXTURE_HANDLES = FIXTURES.map((p) => p.handle);
const UPLOAD_DIR = join(process.cwd(), 'static');
const MEDIA_BASE_URL = process.env.MEDIA_BASE_URL ?? '';

const COUNTED_ENTITIES = [
  'product',
  'product_variant',
  'product_category',
  'product_collection',
  'price_list',
  'inventory_item',
  'inventory_level',
] as const;

async function uploadedFileCount(): Promise<number> {
  try {
    return (await readdir(UPLOAD_DIR, { recursive: true })).length;
  } catch {
    return 0;
  }
}

async function countRecords(container: MedusaContainer): Promise<Record<string, number>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const counts: Record<string, number> = { files: await uploadedFileCount() };
  for (const entity of COUNTED_ENTITIES) {
    const { data } = await query.graph({ entity, fields: ['id'] });
    counts[entity] = data.length;
  }
  return counts;
}

interface StoreCategory {
  handle: string;
  rank: number;
  parent_category_id: string | null;
  metadata: Record<string, unknown> | null;
  category_children: Array<{ handle: string }>;
}

interface StoreVariant {
  sku: string;
  calculated_price: { calculated_amount: number; original_amount: number };
}

interface StoreProduct {
  handle: string;
  metadata: Record<string, unknown> | null;
  thumbnail: string | null;
  images: Array<{ url: string }>;
  variants: StoreVariant[];
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe('seedCatalog', () => {
      let commerce: CommerceSetup;
      let headers: { headers: Record<string, string> };

      beforeEach(async () => {
        const container = getContainer();
        commerce = await seedCommerce(container);
        // minimal per test: seeding the full catalog before every test would be too slow; one test below runs full.
        await seedCatalog(container, commerce, 'minimal');
        headers = { headers: { 'x-publishable-api-key': commerce.publishableKeyToken } };
      });

      async function storeProduct(handle: string): Promise<StoreProduct> {
        const response = await api.get(
          `/store/products?handle=${handle}&region_id=${commerce.regionId}` +
            '&fields=%2Bmetadata,%2Bvariants.sku,*variants.calculated_price',
          headers,
        );
        expect(response.status).toBe(200);
        const [product] = response.data.products as StoreProduct[];
        if (!product) {
          throw new Error(`store product ${handle} missing`);
        }
        return product;
      }

      it('exposes the 8 top-level categories with their children and tile images', async () => {
        const response = await api.get('/store/product-categories?limit=100', headers);
        expect(response.status).toBe(200);
        const categories = response.data.product_categories as StoreCategory[];
        const topLevel = categories
          .filter((c) => c.parent_category_id === null)
          .sort((a, b) => a.rank - b.rank);

        expect(topLevel.map((c) => c.handle)).toEqual([
          'mobiles-tablets',
          'electronics',
          'home-kitchen',
          'beauty-fragrance',
          'fashion',
          'kids-toys',
          'sports-fitness',
          'grocery',
        ]);
        expect(topLevel[0]?.category_children.map((c) => c.handle).sort()).toEqual([
          'mobile-accessories',
          'smartphones',
          'tablets',
        ]);
        expect(topLevel.every((c) => c.category_children.length >= 2)).toBe(true);
        expect(categories).toHaveLength(CATEGORIES.length + CATEGORIES.flatMap((c) => c.children).length);
        for (const category of categories) {
          expect(String(category.metadata?.image)).toMatch(new RegExp(`^${MEDIA_BASE_URL}/.+\\.svg$`));
          expect(category.metadata?.image_version).toEqual(expect.any(String));
        }
      });

      it('prices aurora-x5-smartphone variants at 1899 and 2199 AED', async () => {
        const product = await storeProduct('aurora-x5-smartphone');
        expect(product.variants).toHaveLength(4);
        const amounts = product.variants.map((v) => v.calculated_price.calculated_amount);
        expect([...new Set(amounts)].sort()).toEqual([1899, 2199]);
        expect(product.metadata).toMatchObject({
          brand: 'Aurora',
          sort_rank: 10,
          seed_key: 'aurora-x5-smartphone',
        });
      });

      it('applies the Weekend deals sale price to halo-buds-pro', async () => {
        const product = await storeProduct('halo-buds-pro');
        expect(product.variants[0]?.calculated_price).toMatchObject({
          calculated_amount: 279.2,
          original_amount: 349,
        });
      });

      it('gives every fixture metadata.released and at least 2 uploaded images', async () => {
        expect(MEDIA_BASE_URL).not.toBe('');
        for (const handle of FIXTURE_HANDLES) {
          const product = await storeProduct(handle);
          expect(product.metadata?.released).toMatch(/^2026-\d{2}-\d{2}$/);
          expect(product.images.length).toBeGreaterThanOrEqual(2);
          for (const image of product.images) {
            expect(image.url.startsWith(`${MEDIA_BASE_URL}/`)).toBe(true);
          }
          expect(product.thumbnail).toBe(product.images[0]?.url);
        }
      });

      it('seeds the full catalog idempotently: a second full run changes no counts and uploads nothing', async () => {
        const container = getContainer();
        const fullProducts = catalogForMode('full').products;
        await seedCatalog(container, await seedCommerce(container), 'full');
        const before = await countRecords(container);
        expect(before.product).toBe(fullProducts.length);
        expect(before.price_list).toBe(1);

        // Every full-mode product is listed in the publishable key's sales channel.
        const listing = await api.get('/store/products?limit=1&fields=id', headers);
        expect(listing.status).toBe(200);
        expect(listing.data.count).toBe(fullProducts.length);

        // A mock-catalog (non-fixture) product from each top-level category has uploaded images and metadata.
        expect(MEDIA_BASE_URL).not.toBe('');
        for (const handle of TOP_LEVEL_HANDLES) {
          const sample = CATEGORY_PRODUCTS[handle][0];
          if (!sample) {
            throw new Error(`no mock-catalog product in ${handle}`);
          }
          expect(FIXTURE_HANDLES).not.toContain(sample.handle);
          const product = await storeProduct(sample.handle);
          expect(product.images.length).toBeGreaterThanOrEqual(2);
          for (const image of product.images) {
            expect(image.url.startsWith(`${MEDIA_BASE_URL}/`)).toBe(true);
          }
          expect(product.metadata).toMatchObject({
            released: sample.released,
            brand: sample.brand,
            specs: sample.specs,
          });
        }

        const second = await seedCatalog(container, await seedCommerce(container), 'full');
        const after = await countRecords(container);

        expect(second.uploads).toBe(0);
        expect(after).toEqual(before);
      });
    });
  },
});
