import { expect, test } from '@playwright/test';
import { COOKIES, routes, type Theme } from '@stella-shop/contracts';
import { checkA11y, createCustomerViaApi, E2E_BASE_URL, loginViaApi, placeOrderViaApi } from './helpers';

/**
 * #48: the "Placed" StatusTag, the DescriptionList labels and the footer legal line use --hs-text-subtle, which
 * failed WCAG AA contrast in both themes. Axe must pass on every account page that shows an order, at 375 px and
 * 1280 px, in light and dark, with no excludes.
 *
 * Mutating (placeOrderViaApi reserves one unit of date-pistachio-granola), so the mutating project runs it at
 * 1280 px; the spec resizes to 375 px itself.
 */
const THEMES: Theme[] = ['light', 'dark'];
const WIDTHS = [375, 1280];

test('account pages with an order pass axe in light and dark, mobile and desktop (#48)', async ({
  page,
  context,
}) => {
  const customer = await createCustomerViaApi();
  const { orderId } = await placeOrderViaApi({ customer });
  await loginViaApi(context, customer);

  const pages = [routes.account(), routes.orders(), routes.order(orderId)];

  for (const theme of THEMES) {
    await context.addCookies([
      { name: COOKIES.theme.name, value: theme, url: E2E_BASE_URL, sameSite: 'Lax' as const },
    ]);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 812 });
      for (const pathname of pages) {
        await test.step(`${theme} ${width}px ${pathname}`, async () => {
          await page.goto(pathname);
          await expect(page.locator('[data-hs-theme]').first()).toHaveAttribute('data-hs-theme', theme);
          await expect(page.getByText('Placed', { exact: true }).first()).toBeVisible();
          await checkA11y(page);
        });
      }
    }
  }
});
