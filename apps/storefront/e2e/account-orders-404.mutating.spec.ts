import { expect, test } from '@playwright/test';
import { routes } from '@stella-shop/contracts';
import { createCustomerViaApi, loginViaApi, placeOrderViaApi } from './helpers';

/**
 * #47: /account/orders/[id] answered HTTP 200 (a soft 404) for another customer's, a guest's or an unknown order,
 * because a loading boundary streamed the shell before notFound() ran. Checks the real status code, not only the UI.
 *
 * Mutating (placeOrderViaApi reserves stock), so it runs in the mutating project.
 */
const UNKNOWN_ORDER_ID = 'order_01DOESNOTEXIST0000000000';

test('order detail is a real 404 for a foreign, a guest and an unknown order, and 200 for its owner (#47)', async ({
  page,
  context,
}) => {
  const owner = await createCustomerViaApi();
  const other = await createCustomerViaApi();
  const { orderId: ownersOrder } = await placeOrderViaApi({ customer: owner });
  const { orderId: guestOrder } = await placeOrderViaApi();

  await loginViaApi(context, other);
  const notFoundCases = [
    ["another customer's order", ownersOrder],
    ['a guest order', guestOrder],
    ['an unknown order id', UNKNOWN_ORDER_ID],
  ] as const;
  for (const [label, orderId] of notFoundCases) {
    await test.step(label, async () => {
      const response = await page.goto(routes.order(orderId));
      expect(response?.status()).toBe(404);
      await expect(page).toHaveTitle(/Page not found/);
      await expect(page.getByText("We can't find that page")).toBeVisible();
      await expect(page.getByText(/Order #/)).toHaveCount(0);
    });
  }

  await context.clearCookies();
  await loginViaApi(context, owner);
  await test.step('the owner sees their order', async () => {
    const response = await page.goto(routes.order(ownersOrder));
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Order #');
  });
});
