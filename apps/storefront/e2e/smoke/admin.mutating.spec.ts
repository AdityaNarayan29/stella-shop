import { expect, test } from '@playwright/test';
import { type AdminApi, adminApi, findVariant, storeRequest } from '../helpers';

// This smoke owns little-falcon-building-set (no feature spec uses it) and restores its seed values after each test.
const OWNED = { handle: 'little-falcon-building-set' };
const SEED_STOCK = 18;
const SEED_PRICE = 159;

let admin: AdminApi;

test.beforeEach(async () => {
  admin = await adminApi();
});

test.afterEach(async () => {
  await admin.setVariantStock(OWNED, SEED_STOCK);
  await admin.setVariantPrice(OWNED, SEED_PRICE);
});

async function storeInventoryQuantity(): Promise<number | undefined> {
  const variant = await findVariant(OWNED.handle);
  const query = new URLSearchParams({
    handle: OWNED.handle,
    fields: 'id,*variants,+variants.inventory_quantity',
  });
  const { products } = await storeRequest<{
    products: Array<{ variants: Array<{ id: string; inventory_quantity: number }> }>;
  }>(`/store/products?${query}`);
  return products[0]?.variants.find((candidate) => candidate.id === variant.id)?.inventory_quantity;
}

test('adminApi reads a fixture product', async () => {
  const product = await admin.getProduct('aurora-x5-smartphone');
  expect(product.title).toBe('Aurora X5 Smartphone');
  expect(product.variants.map((variant) => variant.title).sort()).toEqual([
    '128 GB / Midnight',
    '128 GB / Sand',
    '256 GB / Midnight',
    '256 GB / Sand',
  ]);
});

test('adminApi sets variant stock and returns the previous value', async () => {
  const { previous } = await admin.setVariantStock(OWNED, 7);
  expect(previous).toBe(SEED_STOCK);
  await expect.poll(storeInventoryQuantity).toBe(7);
});

test('adminApi sets a variant AED price and returns the previous amount', async () => {
  const { previous } = await admin.setVariantPrice(OWNED, 169);
  expect(previous).toBe(SEED_PRICE);
  const product = await admin.getProduct(OWNED.handle);
  const aed = product.variants[0]?.prices.find((price) => price.currency_code === 'aed');
  expect(aed?.amount).toBe(169);
});
