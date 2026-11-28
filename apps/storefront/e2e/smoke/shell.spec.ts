import { expect, test } from '@playwright/test';

const TOP_LEVEL_CATEGORIES = [
  'Mobiles & Tablets',
  'Electronics & Audio',
  'Home & Kitchen',
  'Beauty & Fragrance',
  'Fashion',
  'Kids & Toys',
  'Sports & Fitness',
  'Grocery & Pantry',
];

test('/api/health reports the storefront and the backend up', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ ok: true, backend: true });
});

test('/ renders the header with the 8 top-level categories', async ({ page }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Stella Shop' })).toBeVisible();

  // Desktop: <details> dropdown; mobile: a Drawer. Only one trigger is visible per viewport.
  await header.getByText('Categories', { exact: true }).filter({ visible: true }).click();
  const menu = page.getByRole('navigation', { name: 'Categories' }).filter({ visible: true });
  await expect(menu).toBeVisible();

  await expect(menu.locator(':scope > ul > li > a')).toHaveText(TOP_LEVEL_CATEGORIES);
});
