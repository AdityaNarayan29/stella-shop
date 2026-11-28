import { expect, type Page, test } from '@playwright/test';
import { routes } from '@stella-shop/contracts';
import {
  adminApi,
  checkA11y,
  createCustomerViaApi,
  loginViaApi,
  placeOrderViaApi,
  storeRequest,
  TEST_ADDRESS,
  type TestCustomer,
  uniqueEmail,
} from './helpers';

/**
 * PRD F9, orders half: overview, order history (10 per page), order detail, the ownership 404 and registering with
 * an email that was only used for a guest order. Mutating project: every placeOrderViaApi call reserves one unit of
 * date-pistachio-granola, so afterAll cancels each order this spec placed to release the reservations.
 *
 * The mutating project is desktop-only, so every page check runs at both PRD viewports via setViewportSize.
 *
 * The last two tests come from the E6-QA guard (#50): overview with 11 orders, past-the-last-page and guest-order
 * ownership. Their orders are cancelled in afterAll too.
 */

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

/** Seeded single-variant fixture used by DEFAULT_ORDER_ITEMS (contracts/seed.md): AED 32, VAT included. */
const GRANOLA_TITLE = 'Date & Pistachio Granola 500 g';
const GRANOLA_PRICE = 32;
/** Standard delivery flat price (contracts/seed.md → Commerce setup). */
const STANDARD_DELIVERY_PRICE = 20;

/** Accessible name of an order row link starts with "Order #<display_id>" (OrderSummaryList). */
const ORDER_ROW = /^Order #\d+/;

const placedOrderIds: string[] = [];

interface PlacedOrder {
  id: string;
  display_id: number;
  email: string;
  created_at: string;
  /** Major units, AED. */
  total: number;
}

/** Places an order through the Store API, remembers it for cleanup and reads back what the pages should show. */
async function placeOrder(customer?: TestCustomer): Promise<PlacedOrder> {
  const { orderId } = await placeOrderViaApi(customer ? { customer } : {});
  placedOrderIds.push(orderId);
  const { order } = await storeRequest<{ order: PlacedOrder }>(
    `/store/orders/${orderId}?fields=id,display_id,email,created_at,total`,
  );
  return order;
}

/** "AED 52.00" with any whitespace between code and number (the app uses a no-break space). */
function aed(amount: number): RegExp {
  const number = amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return new RegExp(`AED\\s${number.replace(/[.,]/g, '\\$&')}`);
}

async function expectNoindex(page: Page): Promise<void> {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
}

function orderRows(page: Page) {
  return page.getByRole('main').getByRole('link', { name: ORDER_ROW });
}

test.afterAll(async () => {
  if (placedOrderIds.length === 0) return;
  const admin = await adminApi();
  const failures: string[] = [];
  for (const id of placedOrderIds) {
    try {
      await admin.post(`/admin/orders/${id}/cancel`, {});
    } catch (error) {
      failures.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  placedOrderIds.length = 0;
  expect(failures, 'cancelling the orders this spec placed').toEqual([]);
});

test('an email used only for a guest order registers a new account with no orders', async ({ page }) => {
  const guest = await placeOrderViaApi();
  placedOrderIds.push(guest.orderId);

  await page.setViewportSize(VIEWPORTS[0]);
  await page.goto('/account/register');
  await page.getByLabel('First name').fill('Layla');
  await page.getByLabel('Last name').fill('Haddad');
  await page.getByLabel('Email').fill(guest.email);
  await page.getByLabel('Password', { exact: true }).fill('Stella-e2e-pass-1');
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Layla' })).toBeVisible();
  await expect(page.getByText(guest.email)).toBeVisible();
  // Guest orders are not linked to the new account (PRD Non-goals).
  await expect(page.getByText('You have no orders yet.')).toBeVisible();
  await expect(orderRows(page)).toHaveCount(0);
});

test('order history lists the customer’s orders newest first with number, date, status, items and total', async ({
  page,
  context,
}) => {
  const customer = await createCustomerViaApi();
  const older = await placeOrder(customer);
  const newer = await placeOrder(customer);
  expect(newer.display_id).toBeGreaterThan(older.display_id);
  await loginViaApi(context, customer);

  for (const viewport of VIEWPORTS) {
    await test.step(`/account at ${viewport.name}`, async () => {
      await page.setViewportSize(viewport);
      await page.goto('/account');
      await expect(
        page.getByRole('heading', { level: 1, name: `Hello, ${customer.first_name}` }),
      ).toBeVisible();
      const rows = orderRows(page);
      await expect(rows).toHaveCount(2);
      await expect(rows.nth(0)).toContainText(`Order #${newer.display_id}`);
      await expect(rows.nth(1)).toContainText(`Order #${older.display_id}`);
      const viewAll = page.getByRole('link', { name: 'View all orders' });
      await expect(viewAll).toBeVisible();
      await expect(viewAll).toHaveAttribute('href', '/account/orders');
    });

    await test.step(`/account/orders at ${viewport.name}`, async () => {
      await page.goto('/account/orders');
      await expect(page.getByRole('heading', { level: 1, name: 'Your orders' })).toBeVisible();
      const rows = orderRows(page);
      await expect(rows).toHaveCount(2);
      for (const [index, order] of [newer, older].entries()) {
        const row = rows.nth(index);
        await expect(row).toContainText(`Order #${order.display_id}`);
        await expect(row).toHaveAttribute('href', `/account/orders/${order.id}`);
        const date = row.locator('time');
        await expect(date).toHaveAttribute('datetime', order.created_at);
        await expect(date).toHaveText(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
        await expect(row).toContainText('Placed');
        await expect(row).toContainText('1 item');
        await expect(row).toContainText(aed(order.total));
      }
    });
  }
});

test('clicking an order row opens its detail page with contact, address, delivery, payment, line and totals', async ({
  page,
  context,
}) => {
  const customer = await createCustomerViaApi();
  const order = await placeOrder(customer);
  await loginViaApi(context, customer);

  for (const viewport of VIEWPORTS) {
    await test.step(`detail at ${viewport.name}`, async () => {
      await page.setViewportSize(viewport);
      await page.goto('/account/orders');
      await orderRows(page)
        .filter({ hasText: `Order #${order.display_id}` })
        .click();

      await expect(page).toHaveURL(new RegExp(`/account/orders/${order.id}$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Order #${order.display_id}`);
      const main = page.getByRole('main');
      await expect(main).toContainText(order.email);
      const address = main.locator('address');
      for (const line of [
        `${TEST_ADDRESS.first_name} ${TEST_ADDRESS.last_name}`,
        TEST_ADDRESS.address_1,
        TEST_ADDRESS.city,
        TEST_ADDRESS.province,
        TEST_ADDRESS.phone,
      ]) {
        await expect(address).toContainText(line);
      }
      await expect(main).toContainText('Standard delivery');
      await expect(main).toContainText('Pay on delivery (test)');
      await expect(main.getByRole('link', { name: GRANOLA_TITLE })).toHaveAttribute(
        'href',
        '/p/date-pistachio-granola',
      );
      await expect(main).toContainText('Quantity: 1');

      const totals = main.getByRole('region', { name: 'Totals' });
      await expect(totals).toContainText(new RegExp(`Items${aed(GRANOLA_PRICE).source}`));
      await expect(totals).toContainText(new RegExp(`Delivery${aed(STANDARD_DELIVERY_PRICE).source}`));
      await expect(totals).toContainText(new RegExp(`Total${aed(order.total).source}`));
      expect(order.total).toBe(GRANOLA_PRICE + STANDARD_DELIVERY_PRICE);
    });
  }
});

test('another customer opening someone else’s order gets the 404 page', async ({ page, browser }) => {
  const owner = await createCustomerViaApi();
  const order = await placeOrder(owner);

  // The owner can open it, so the 404 below is about ownership, not a broken page.
  const ownerContext = await browser.newContext();
  try {
    await loginViaApi(ownerContext, owner);
    const ownerPage = await ownerContext.newPage();
    const ownerResponse = await ownerPage.goto(`/account/orders/${order.id}`);
    expect(ownerResponse?.status()).toBe(200);
  } finally {
    await ownerContext.close();
  }

  const other = await createCustomerViaApi();
  await loginViaApi(page.context(), other);

  for (const viewport of VIEWPORTS) {
    await test.step(`404 at ${viewport.name}`, async () => {
      await page.setViewportSize(viewport);
      const response = await page.goto(`/account/orders/${order.id}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByText("We can't find that page")).toBeVisible();
      await expect(page.getByRole('main')).not.toContainText(`Order #${order.display_id}`);
      await expect(page.getByRole('main')).not.toContainText(owner.email);
    });
  }
});

test('order history shows 10 orders per page with a real link to page 2', async ({ page, context }) => {
  const customer = await createCustomerViaApi();
  const orders: PlacedOrder[] = [];
  for (let index = 0; index < 11; index++) orders.push(await placeOrder(customer));
  const oldest = orders[0];
  if (!oldest) throw new Error('No order placed.');
  await loginViaApi(context, customer);

  for (const viewport of VIEWPORTS) {
    await test.step(`pagination at ${viewport.name}`, async () => {
      await page.setViewportSize(viewport);
      await page.goto('/account/orders');
      await expect(orderRows(page)).toHaveCount(10);
      await expect(orderRows(page).filter({ hasText: `Order #${oldest.display_id}` })).toHaveCount(0);

      const pagination = page.getByRole('navigation', { name: 'Pagination' });
      const pageTwo = pagination.getByRole('link', { name: 'Page 2' });
      await expect(pageTwo).toHaveAttribute('href', '/account/orders?page=2');
      expect(await pageTwo.evaluate((element) => element.tagName)).toBe('A');

      await pageTwo.click();
      await expect(page).toHaveURL(/\/account\/orders\?page=2$/);
      await expect(orderRows(page)).toHaveCount(1);
      await expect(orderRows(page).first()).toContainText(`Order #${oldest.display_id}`);
      await expect(pagination.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    });
  }
});

test('a new customer sees the empty order history with a link to browse', async ({ page, context }) => {
  const customer = await createCustomerViaApi({ email: uniqueEmail() });
  await loginViaApi(context, customer);

  for (const viewport of VIEWPORTS) {
    await test.step(`empty state at ${viewport.name}`, async () => {
      await page.setViewportSize(viewport);
      await page.goto('/account/orders');
      await expect(page.getByText('You have no orders yet.')).toBeVisible();
      const browse = page.getByRole('main').getByRole('link', { name: 'Browse categories' });
      await expect(browse).toBeVisible();
      await expect(browse).toHaveAttribute('href', '/');
      await expect(orderRows(page)).toHaveCount(0);
      await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0);
    });
  }
});

test('account pages pass axe and are noindex at both viewports', async ({ page, context }) => {
  const customer = await createCustomerViaApi();
  const order = await placeOrder(customer);
  await loginViaApi(context, customer);

  const pages = [
    { path: '/account', heading: `Hello, ${customer.first_name}` },
    { path: '/account/orders', heading: 'Your orders' },
    { path: `/account/orders/${order.id}`, heading: `Order #${order.display_id}` },
  ];

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    for (const target of pages) {
      await test.step(`${target.path} at ${viewport.name}`, async () => {
        const response = await page.goto(target.path);
        expect(response?.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1, name: target.heading })).toBeVisible();
        await expectNoindex(page);
        await checkA11y(page);
      });
    }
  }
});

async function eachViewport(page: Page, check: (name: string) => Promise<void>): Promise<void> {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await test.step(viewport.name, () => check(viewport.name));
  }
}

/** placeOrderViaApi that also remembers the order for the afterAll cleanup. */
async function placeOrderId(customer?: TestCustomer): Promise<string> {
  const { orderId } = await placeOrderViaApi(customer ? { customer } : {});
  placedOrderIds.push(orderId);
  return orderId;
}

test('overview, history (10 per page, newest first) and detail for a customer with 11 orders', async ({
  context,
  page,
}) => {
  test.setTimeout(180_000);
  const customer = await createCustomerViaApi({ first_name: 'Layla' });
  const placed: string[] = [];
  for (let i = 0; i < 11; i += 1) placed.push(await placeOrderId(customer));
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
    await expectNoindex(page);
    await expect(page.getByRole('link', { name: 'All orders' })).toHaveAttribute('href', routes.orders());
    await checkA11y(page);
  });
});

test("another customer's order and a guest order are 404 on /account/orders/[id]", async ({
  context,
  page,
}) => {
  const owner = await createCustomerViaApi();
  const ownersOrder = await placeOrderId(owner);
  const guestOrder = await placeOrderId();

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
