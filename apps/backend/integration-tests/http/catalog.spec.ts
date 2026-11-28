import { ProductStatus } from '@medusajs/framework/utils';
import { createProductsWorkflow, createSalesChannelsWorkflow } from '@medusajs/medusa/core-flows';
import { medusaIntegrationTestRunner } from '@medusajs/test-utils';
import { seedCatalog } from '../../src/scripts/seed/catalog';
import { type CommerceSetup, seedCommerce } from '../../src/scripts/seed/commerce';
import { FIXTURES } from '../../src/scripts/seed-data';

jest.setTimeout(240 * 1000);

/** `required` of ProductCard in contracts/openapi.yaml. */
const PRODUCT_CARD_KEYS = [
  'id',
  'handle',
  'title',
  'subtitle',
  'brand',
  'thumbnail',
  'price',
  'original_price',
  'on_sale',
  'discount_percent',
  'in_stock',
  'variant_count',
  'default_variant_id',
  'category_handle',
  'released',
].sort();

interface Money {
  amount: number;
  currency_code: string;
}

interface Card {
  id: string;
  handle: string;
  brand: string;
  price: Money;
  original_price: Money | null;
  on_sale: boolean;
  discount_percent: number | null;
  in_stock: boolean;
}

interface FacetValue {
  value: string;
  label: string;
  count: number;
}

interface CatalogBody {
  products: Card[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  facets: { brands: FacetValue[]; price: { min: number; max: number } | null; categories: FacetValue[] };
  category: { id: string; handle: string; name: string; parent_handle: string | null } | null;
}

interface HttpResult<T> {
  status: number;
  data: T;
}

const handlesOf = (body: CatalogBody): string[] => body.products.map((p) => p.handle);

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe('GET /store/catalog/products', () => {
      let commerce: CommerceSetup;
      let headers: { headers: Record<string, string> };

      beforeEach(async () => {
        const container = getContainer();
        commerce = await seedCommerce(container);
        await seedCatalog(container, commerce, 'minimal');
        headers = { headers: { 'x-publishable-api-key': commerce.publishableKeyToken } };
      });

      /** GET with region_id unless `withRegion` is false; non-2xx responses are returned, not thrown. */
      async function get<T = CatalogBody>(params: string, withRegion = true): Promise<HttpResult<T>> {
        const parts = [withRegion ? `region_id=${commerce.regionId}` : '', params].filter(Boolean);
        try {
          const response = await api.get(`/store/catalog/products?${parts.join('&')}`, headers);
          return { status: response.status, data: response.data as T };
        } catch (error: unknown) {
          const response = (error as { response?: { status: number; data: T } }).response;
          if (!response) throw error;
          return { status: response.status, data: response.data };
        }
      }

      async function ok(params = ''): Promise<CatalogBody> {
        const response = await get(params);
        expect(response.status).toBe(200);
        return response.data;
      }

      it('lists all 10 fixtures with ProductCard shapes when no filter is given', async () => {
        const body = await ok();
        expect(body.total).toBe(10);
        expect(body.page).toBe(1);
        expect(body.page_size).toBe(24);
        expect(body.total_pages).toBe(1);
        expect(body.category).toBeNull();
        expect(handlesOf(body).sort()).toEqual(FIXTURES.map((p) => p.handle).sort());
        for (const product of body.products) {
          expect(Object.keys(product).sort()).toEqual(PRODUCT_CARD_KEYS);
          expect(product.price.currency_code).toBe('aed');
        }
        // Tax-inclusive region prices (E1-T14): seeded AED amounts come back unchanged.
        expect(body.products.find((p) => p.handle === 'karak-co-chai-blend')?.price.amount).toBe(29);
      });

      it('includes descendant categories and echoes the category', async () => {
        const body = await ok('category=mobiles-tablets');
        expect(handlesOf(body)).toContain('aurora-x5-smartphone');
        expect(body.category).toMatchObject({ handle: 'mobiles-tablets', parent_handle: null });
        expect(body.category?.id).toEqual(expect.any(String));
        const smartphones = body.facets.categories.find((facet) => facet.value === 'smartphones');
        expect(smartphones?.count).toBeGreaterThanOrEqual(1);
      });

      it('filters by collection', async () => {
        const body = await ok('collection=featured');
        expect(handlesOf(body).sort()).toEqual(
          ['aurora-x5-smartphone', 'dune-cast-iron-pan', 'halo-buds-pro'].sort(),
        );
      });

      it('answers 404 for unknown category and collection handles', async () => {
        const category = await get<{ type: string }>('category=nope');
        expect(category.status).toBe(404);
        expect(category.data.type).toBe('not_found');
        const collection = await get<{ type: string }>('collection=nope');
        expect(collection.status).toBe(404);
        expect(collection.data.type).toBe('not_found');
      });

      it('answers 400 for a missing region_id and an inverted price range', async () => {
        expect((await get('', false)).status).toBe(400);
        expect((await get('price_min=100&price_max=50')).status).toBe(400);
      });

      it('lists only sale products with on_sale=1', async () => {
        const body = await ok('on_sale=1');
        expect(handlesOf(body).sort()).toEqual(['halo-buds-pro', 'oud-noir-eau-de-parfum']);
        expect(body.products.every((p) => p.on_sale)).toBe(true);
        const halo = body.products.find((p) => p.handle === 'halo-buds-pro');
        expect(halo?.price.amount).toBe(279.2);
        expect(halo?.original_price?.amount).toBe(349);
        expect(halo?.discount_percent).toBe(20);
      });

      it('hides out-of-stock products only with in_stock=1', async () => {
        const all = await ok();
        const fan = all.products.find((p) => p.handle === 'zephyr-desk-fan');
        expect(fan?.in_stock).toBe(false);
        const inStock = await ok('in_stock=1');
        expect(handlesOf(inStock)).not.toContain('zephyr-desk-fan');
        expect(inStock.total).toBe(all.total - 1);
      });

      it('excludes one product with exclude_id', async () => {
        const all = await ok();
        const halo = all.products.find((p) => p.handle === 'halo-buds-pro');
        if (!halo) throw new Error('halo-buds-pro missing');
        const body = await ok(`exclude_id=${halo.id}`);
        expect(handlesOf(body)).not.toContain('halo-buds-pro');
        expect(body.total).toBe(all.total - 1);
      });

      it('matches q against the brand case-insensitively', async () => {
        const body = await ok(`q=${encodeURIComponent('HALO AUDIO')}`);
        expect(handlesOf(body)).toEqual(['halo-buds-pro']);
      });

      it('filters by brand while the brand facet ignores the brand filter', async () => {
        const body = await ok('brand=Aurora');
        expect(handlesOf(body)).toEqual(['aurora-x5-smartphone']);
        expect(body.products.every((p) => p.brand === 'Aurora')).toBe(true);
        expect(body.facets.brands.length).toBeGreaterThan(1);
        expect(body.facets.price).not.toBeNull();
      });

      it('sorts by price ascending and descending', async () => {
        const asc = await ok('sort=price_asc');
        expect(asc.products[0]?.handle).toBe('karak-co-chai-blend');
        expect(asc.products[0]?.price.amount).toBe(29);
        const desc = await ok('sort=price_desc');
        expect(desc.products[0]?.handle).toBe('aurora-x5-smartphone');
        expect(desc.products[0]?.price.amount).toBe(1899);
      });

      it('returns an empty page beyond the last with correct totals', async () => {
        const body = await ok('page_size=12&page=2');
        expect(body.products).toEqual([]);
        expect(body.total).toBe(10);
        expect(body.total_pages).toBe(1);
        expect(body.page).toBe(2);
        expect(body.page_size).toBe(12);
      });

      it('excludes products outside the sales channel and drafts', async () => {
        const container = getContainer();
        const { result: channels } = await createSalesChannelsWorkflow(container).run({
          input: { salesChannelsData: [{ name: 'Catalog test other channel' }] },
        });
        const otherChannel = channels[0];
        if (!otherChannel) throw new Error('sales channel not created');

        const product = (handle: string, status: ProductStatus, salesChannelId: string) => ({
          title: handle,
          handle,
          status,
          shipping_profile_id: commerce.shippingProfileId,
          sales_channels: [{ id: salesChannelId }],
          options: [{ title: 'Default option', values: ['Default'] }],
          variants: [
            {
              title: 'Default',
              sku: `${handle}-sku`,
              manage_inventory: false,
              options: { 'Default option': 'Default' },
              prices: [{ currency_code: 'aed', amount: 50 }],
            },
          ],
        });
        await createProductsWorkflow(container).run({
          input: {
            products: [
              product('other-channel-product', ProductStatus.PUBLISHED, otherChannel.id),
              product('draft-storefront-product', ProductStatus.DRAFT, commerce.salesChannelId),
            ],
          },
        });

        const body = await ok();
        expect(handlesOf(body)).not.toContain('other-channel-product');
        expect(handlesOf(body)).not.toContain('draft-storefront-product');
        expect(body.total).toBe(10);
      });
    });
  },
});
