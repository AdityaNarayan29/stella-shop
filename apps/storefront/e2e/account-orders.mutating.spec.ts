import { expect, type Page, test } from '@playwright/test';
import { routes } from '@stella-shop/contracts';
import { checkA11y, createCustomerViaApi, loginViaApi, placeOrderViaApi, storeRequest } from './helpers';

// PRD F9 overview, order history and order detail with real orders from placeOrderViaApi. Mutating: every order
// reserves one unit of date-pistachio-granola. The mutating project is desktop only, so each test also checks the
// mobile viewport (375×812).

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'desktop', width: 1280, height: 800 },
];

async function eachViewport(page: Page, check: (name: string) => Promise<void>): Promise<void> {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await test.step(viewport.name, () => check(viewport.name));
  }
}

/** Order rows on the overview and history pages: each is one link whose name starts with "Order #". */
function orderRows(page: Page) {
  return page.getByRole('link', { name: /^Order #\d+/ });
}

test('overview, history (10 per page, newest first) and detail for a customer with 11 orders', async ({
  context,
  page,
}) => {
  test.setTimeout(180_000);
  const customer = await createCustomerViaApi({ first_name: 'Layla' });
  const placed: string[] = [];
  for (let i = 0; i < 11; i += 1) placed.push((await placeOrderViaApi({ customer })).orderId);
  const newestFirst = [...placed].reverse();
  const [oldest] = placed;
  const [newest] = newestFirst;
  if (!oldest || !newest) throw new Error('placeOrderViaApi returned no orders.');

  const token = await loginViaApi(context, customer);
  const { orders } = await storeRequest<{ orders: Array<{ id: string; display_id: number }> }>(
    `/store/orders?limit=20&order=-created_at&fields=id,display_id`,
    { token },
  );
  const displayId = new Map(orders.map((order) => [order.id, order.display_id]));

  await eachViewport(page, async () => {
    // Overview: greeting, email, the 3 most recent orders and a link to all orders.
    await page.goto(routes.account());
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Layla' })).toBeVisible();
    await expect(page.getByText(customer.email)).toBeVisible();
    await expect(orderRows(page)).toHaveCount(3);
    for (const [index, id] of newestFirst.slice(0, 3).entries()) {
      await expect(orderRows(page).nth(index)).toHaveAccessibleName(
        new RegExp(`^Order #${displayId.get(id)}\\b`),
      );
    }
    await checkA11y(page);

    // History page 1: 10 orders newest first, each with date, status, item count and total.
    await page.getByRole('link', { name: 'View all orders' }).click();
    await expect(page).toHaveURL((url) => url.pathname === routes.orders());
    await expect(orderRows(page)).toHaveCount(10);
    for (const [index, id] of newestFirst.slice(0, 10).entries()) {
      await expect(orderRows(page).nth(index)).toHaveAttribute('href', routes.order(id));
    }
    const first = orderRows(page).first();
    await expect(first.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
    await expect(first).toContainText('1 item');
    await expect(first).toContainText('AED');
    await checkA11y(page);

    // History page 2: the oldest order.
    await page.goto(routes.orders(2));
    await expect(orderRows(page)).toHaveCount(1);
    await expect(orderRows(page).first()).toHaveAttribute('href', routes.order(oldest));

    // Past the last page: an explanation and a way back, not an error.
    await page.goto(routes.orders(99));
    await expect(page.getByText('There are no orders on this page.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute('href', routes.orders());

    // Detail: the order's heading, noindex, and a link back.
    await page.goto(routes.orders());
    await orderRows(page).first().click();
    await expect(page).toHaveURL((url) => url.pathname === routes.order(newest));
    await expect(
      page.getByRole('heading', { level: 1, name: `Order #${displayId.get(newest)}` }),
    ).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`Order #${displayId.get(newest)}`));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('link', { name: 'All orders' })).toHaveAttribute('href', routes.orders());
    await checkA11y(page);
  });
});

test("another customer's order and a guest order are 404 on /account/orders/[id]", async ({
  context,
  page,
}) => {
  const owner = await createCustomerViaApi();
  const { orderId: ownersOrder } = await placeOrderViaApi({ customer: owner });
  const { orderId: guestOrder } = await placeOrderViaApi();

  const other = await createCustomerViaApi();
  await loginViaApi(context, other);

  for (const id of [ownersOrder, guestOrder]) {
    const response = await page.goto(routes.order(id));
    expect(response?.status(), id).toBe(404);
  }

  // The other customer's lists never show the owner's order either.
  await page.goto(routes.orders());
  await expect(page.getByText('You have no orders yet.')).toBeVisible();
});
