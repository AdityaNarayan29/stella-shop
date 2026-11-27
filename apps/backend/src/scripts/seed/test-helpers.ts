import type { MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, ProductStatus } from '@medusajs/framework/utils';
import { createInventoryLevelsWorkflow, createProductsWorkflow } from '@medusajs/medusa/core-flows';
import { type CommerceSetup, seedCommerce } from './commerce';

export interface TestFixtureProduct {
  productId: string;
  variantId: string;
  handle: string;
  /** AED, tax inclusive. */
  price: number;
  stock: number;
}

export interface TestSeed {
  commerce: CommerceSetup;
  product?: TestFixtureProduct;
}

const TEST_PRODUCT = {
  handle: 'integration-test-product',
  title: 'Integration Test Product',
  sku: 'IT-TEST-001',
  price: 100,
  stock: 50,
} as const;

/**
 * For backend integration tests: the commerce setup from the seed, plus (optionally) one in-stock product with the
 * default shipping profile, the storefront sales channel, an AED price and stock at the seed's stock location.
 */
export async function seedForTest(
  container: MedusaContainer,
  options: { withFixtureProduct?: boolean } = {},
): Promise<TestSeed> {
  const commerce = await seedCommerce(container);
  if (!options.withFixtureProduct) {
    return { commerce };
  }
  return { commerce, product: await createTestProduct(container, commerce) };
}

async function createTestProduct(
  container: MedusaContainer,
  commerce: CommerceSetup,
): Promise<TestFixtureProduct> {
  const { result } = await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: TEST_PRODUCT.title,
          handle: TEST_PRODUCT.handle,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: commerce.shippingProfileId,
          sales_channels: [{ id: commerce.salesChannelId }],
          options: [{ title: 'Default option', values: ['Default'] }],
          variants: [
            {
              title: 'Default',
              sku: TEST_PRODUCT.sku,
              manage_inventory: true,
              options: { 'Default option': 'Default' },
              prices: [{ currency_code: 'aed', amount: TEST_PRODUCT.price }],
            },
          ],
        },
      ],
    },
  });
  const product = result[0];
  if (!product) {
    throw new Error('seedForTest: product was not created');
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: 'product_variant',
    fields: ['id', 'inventory_items.inventory_item_id'],
    filters: { product_id: product.id },
  });
  const variant = data[0];
  const inventoryItemId = variant?.inventory_items?.[0]?.inventory_item_id;
  if (!variant || !inventoryItemId) {
    throw new Error('seedForTest: variant has no inventory item');
  }
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: [
        {
          inventory_item_id: inventoryItemId,
          location_id: commerce.stockLocationId,
          stocked_quantity: TEST_PRODUCT.stock,
        },
      ],
    },
  });

  return {
    productId: product.id,
    variantId: variant.id,
    handle: TEST_PRODUCT.handle,
    price: TEST_PRODUCT.price,
    stock: TEST_PRODUCT.stock,
  };
}
