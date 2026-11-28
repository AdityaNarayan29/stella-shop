import { expect, test } from '@playwright/test';
import { checkA11y } from './helpers/a11y';

// E1 storefront shell: footer columns and the root not-found page, checked in the running app.

test('the footer has Shop and Account columns and no Help column', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toBeVisible();

  await expect(footer.getByText('Shop', { exact: true })).toBeVisible();
  await expect(footer.getByText('Account', { exact: true })).toBeVisible();
  await expect(footer.getByText('Help', { exact: true })).toHaveCount(0);

  await expect(footer.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/account/login');
  await expect(footer.getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/account/orders');
  await expect(footer.getByRole('link', { name: 'Fashion' })).toHaveAttribute('href', '/c/fashion');
});

test('an unknown path answers 404 with the not-found page', async ({ page, request }) => {
  const response = await request.get('/qa-this-page-does-not-exist');
  expect(response.status()).toBe(404);

  await page.goto('/qa-this-page-does-not-exist');
  await expect(page).toHaveTitle('Page not found | Stella Shop');
  await expect(page.getByText("We can't find that page")).toBeVisible();
  await checkA11y(page);

  await page.getByRole('link', { name: 'Go to the home page' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('banner')).toBeVisible();
});

test('an unknown category handle answers 404', async ({ request }) => {
  const response = await request.get('/c/qa-no-such-category');
  expect(response.status()).toBe(404);
});
