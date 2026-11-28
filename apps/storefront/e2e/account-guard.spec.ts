import { expect, test } from '@playwright/test';
import { COOKIES, routes } from '@stella-shop/contracts';
import { checkA11y, contractCookie, createCustomerViaApi, loginViaApi } from './helpers';

// PRD F9 and E6 acceptance: the /account guard (proxy.ts + page guards), the signed-in empty states and noindex.

/** A structurally valid, unsigned JWT with the given claims. Decodes fine; the backend rejects its signature. */
function unsignedJwt(claims: Record<string, unknown>): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.signature`;
}

const PROTECTED = [routes.account(), routes.orders(), routes.orders(2), routes.order('order_does_not_exist')];

for (const path of PROTECTED) {
  test(`a signed-out visitor opening ${path} is sent to sign in with next=${path}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(routes.login(path));
  });
}

test('the guard leaves the guest-only pages alone', async ({ request }) => {
  for (const path of [routes.login(), routes.register()]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).not.toBe(307);
  }
});

for (const [label, token] of [
  ['an expired', unsignedJwt({ actor_id: 'cus_expired', exp: 1_000 })],
  ['a malformed', 'not-a-jwt'],
] as const) {
  test(`${label} token is treated as signed out and its cookie is cleared`, async ({ request }) => {
    const response = await request.get(routes.orders(), {
      maxRedirects: 0,
      headers: { cookie: `${COOKIES.jwt.name}=${token}` },
    });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(routes.login(routes.orders()));
    const setCookie = response.headersArray().find((header) => header.name.toLowerCase() === 'set-cookie');
    expect(setCookie?.value).toMatch(new RegExp(`^${COOKIES.jwt.name}=;.*Expires=Thu, 01 Jan 1970`, 'i'));
  });
}

test('a well-formed token the backend rejects still ends on sign in, not on an account page', async ({
  context,
  page,
}) => {
  await context.addCookies([
    contractCookie('jwt', unsignedJwt({ actor_id: 'cus_forged', exp: 9_999_999_999 })),
  ]);
  await page.goto(routes.account());
  await expect(page).toHaveURL(
    (url) => url.pathname === routes.login() && url.searchParams.get('next') === '/account',
  );
});

test('a new customer sees the greeting, email, empty orders and noindex on /account', async ({
  context,
  page,
}) => {
  const customer = await createCustomerViaApi({ first_name: 'Noor' });
  await loginViaApi(context, customer);

  await page.goto(routes.account());
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Noor' })).toBeVisible();
  await expect(page.getByText(customer.email)).toBeVisible();
  await expect(page.getByText('You have no orders yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Browse categories' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View all orders' })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await checkA11y(page);
});

test('a new customer sees the empty state and noindex on /account/orders', async ({ context, page }) => {
  const customer = await createCustomerViaApi();
  await loginViaApi(context, customer);

  await page.goto(routes.orders());
  await expect(page.getByRole('heading', { level: 1, name: 'Your orders' })).toBeVisible();
  await expect(page.getByText('You have no orders yet.')).toBeVisible();
  await page.getByRole('link', { name: 'Browse categories' }).click();
  await expect(page).toHaveURL((url) => url.pathname === routes.home());

  await page.goto(routes.orders());
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await checkA11y(page);
});

test('an unknown order id is a 404 for a signed-in customer', async ({ context, page }) => {
  const customer = await createCustomerViaApi();
  await loginViaApi(context, customer);

  const response = await page.goto(routes.order('order_01DOESNOTEXIST0000000000'));
  expect(response?.status()).toBe(404);
});
