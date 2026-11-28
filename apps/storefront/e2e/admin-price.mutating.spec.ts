import { expect, test } from '@playwright/test';
import { routes } from '@stella-shop/contracts';
import { type AdminApi, adminApi, checkA11y } from './helpers';

/**
 * PRD F11: a price changed in the Medusa admin shows on the product page within 75 s. PDP data is cached for
 * CATALOG_REVALIDATE_SECONDS (60 s), so the spec reloads the page until the new price appears.
 *
 * Mutating: this is the only spec allowed to use karak-co-chai-blend (contracts/seed.md). It restores the price it
 * found in afterEach, whether or not the test passed.
 */
const OWNED = { handle: 'karak-co-chai-blend' };
const OWNED_TITLE = 'Karak Chai Blend 250 g';
const NEW_PRICE = 34.5;
/** formatMoney puts a no-break space between the currency and the amount; `\s` matches it. */
const NEW_PRICE_TEXT = /^AED\s34\.50$/;
const PRICE_WINDOW_MS = 75_000;

let admin: AdminApi;
let previousPrice: number | undefined;

async function currentAedPrice(): Promise<number> {
  const product = await admin.getProduct(OWNED.handle);
  const aed = product.variants[0]?.prices.find((price) => price.currency_code === 'aed');
  if (aed === undefined) throw new Error(`${OWNED.handle} has no AED price.`);
  return aed.amount;
}

test.beforeEach(async () => {
  // Reset first so a failed sign-in below cannot leave afterEach restoring a stale or undefined price.
  previousPrice = undefined;
  admin = await adminApi();
  previousPrice = await currentAedPrice();
  // A leftover NEW_PRICE (an earlier run that could not restore) would make the test pass without a change.
  expect(previousPrice, `${OWNED.handle} already costs ${NEW_PRICE}; reset it to the seed price`).not.toBe(
    NEW_PRICE,
  );
});

test.afterEach(async () => {
  // beforeEach failed before reading the price: nothing was changed, and its own error is the one to report.
  if (previousPrice === undefined) return;
  await admin.setVariantPrice(OWNED, previousPrice);
  expect(await currentAedPrice()).toBe(previousPrice);
});

test('admin sign-in works and reads the reserved fixture', async () => {
  expect(admin.token).not.toBe('');
  const product = await admin.getProduct(OWNED.handle);
  expect(product.title).toBe(OWNED_TITLE);
});

test('an admin price change shows on the product page within 75 s (F11)', async ({ page }) => {
  test.setTimeout(120_000);

  // Load the page first so its product data is cached; the new price then has to arrive through revalidation.
  // No price check here: Next keeps its fetch cache on disk, so a rerun within 60 s may still show an old value.
  await page.goto(routes.product(OWNED.handle));
  await expect(page.getByRole('heading', { level: 1, name: OWNED_TITLE })).toBeVisible();

  await admin.setVariantPrice(OWNED, NEW_PRICE);
  expect(await currentAedPrice()).toBe(NEW_PRICE);

  // Reload until the cached product data revalidates; toPass fails the test if 75 s pass without the new price.
  await expect(async () => {
    await page.goto(routes.product(OWNED.handle));
    await expect(page.getByRole('heading', { level: 1, name: OWNED_TITLE })).toBeVisible();
    await expect(page.getByRole('main').getByText(NEW_PRICE_TEXT).first()).toBeVisible({ timeout: 1_000 });
  }).toPass({ intervals: [1_000, 2_000], timeout: PRICE_WINDOW_MS });
  await checkA11y(page);
});
